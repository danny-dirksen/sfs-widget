import type { PersistentData } from "@/repositories/persistentData";
import type { SimpleDataStore } from "@/utils/multiLevelCache";
import { logger } from "@/utils/logger";

export interface PublishSheetsDependencies {
  sheetCache: SimpleDataStore<PersistentData>;
  fileCache: SimpleDataStore<PersistentData>;
  /** Invalidates any framework caches derived from the persistent data. */
  revalidate: () => void | Promise<void>;
}

export type PublishSheetsResult =
  | { status: "published" }
  | { status: "throttled"; dailyLimit: number }
  | { status: "reload-error" };

export async function publishSheets(
  deps: PublishSheetsDependencies,
): Promise<PublishSheetsResult> {
  const result = await rateLimit({
    onAllow: async () => {
      const data = await deps.sheetCache.read();
      if (data instanceof Error) {
        logger.error("Failed to reload sheet data: " + data.message);
        return data;
      }

      // No result-checking, because cache writers log their own failures rather than throwing; publishing succeeds once the sheet is read.
      await deps.fileCache.write?.(data);
      await deps.revalidate();
      logger.info("Sheet data reloaded successfully.");
      return null;
    },
    onBlock: async (dailyLimit) => dailyLimit,
  });
  if (!result.allowed) {
    return { status: "throttled", dailyLimit: result.data };
  }

  return result.data instanceof Error
    ? { status: "reload-error" }
    : { status: "published" };
}

/**
 * Rate limit function wraps around a workflow to limit the number of requests.
 * Requests are allowed based on a daily cap.
 * If the cap is exceeded, it calls the onBlock function.
 * @returns The result of the onAllow or onBlock function, along with whether the request was allowed.
 */
async function rateLimit<T, U>({ onAllow: allow, onBlock: block }: {
  /** Function to call when request is allowed */
  onAllow: () => Promise<T>,
  /** Function to call when request is blocked */
  onBlock: (maxRequestsPerDay: number) => Promise<U>,
}): Promise<ThrottleResult<T, U>> {
  const thisReq = Date.now(); // ms
  const elapsedMs = Math.max(0, thisReq - lastReq);
  // Allowance regenerates linearly until it hits cap.
  reqsRemaining = Math.min(
    reqsRemaining + (REQS_PER_DAY * elapsedMs) / DAY_MS,
    REQS_PER_DAY,
  );
  lastReq = Math.max(lastReq, thisReq);

  if (reqsRemaining >= 1) {
    reqsRemaining -= 1;
    return { allowed: true, data: await allow() };
  } else {
    return { allowed: false, data: await block(REQS_PER_DAY) };
  }
}

// Parameters for throttling.
const REQS_PER_DAY: number = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

// Throttle state.
let reqsRemaining: number = REQS_PER_DAY;
let lastReq: number = Date.now(); // ms

type ThrottleResult<T, U> =
  | { allowed: true; data: T }
  | { allowed: false; data: U };
