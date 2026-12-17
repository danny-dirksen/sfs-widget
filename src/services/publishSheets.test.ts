import type { PersistentData } from "@/repositories/persistentData";
import { logger } from "@/utils/logger";
import { publishSheets } from "./publishSheets";

const dayMs = 24 * 60 * 60 * 1000;
const halfRefill = dayMs / 10;
const sheetData: PersistentData = {
  lastUpdated: 0,
  content: {
    channels: [],
    languages: [],
    resources: [],
    resourceTranslations: [],
    links: [],
  },
  partners: [],
};

function createDeps(data: PersistentData | Error = sheetData) {
  const unusedRead = async () => new Error("Not read during publishing");

  return {
    sheetCache: { read: jest.fn(async () => data) },
    fileCache: { read: unusedRead, write: jest.fn(async () => null) },
    revalidate: jest.fn(),
  };
}

describe("publishSheets", () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(() => {
    // Refill the shared rate limiter before each test.
    jest.advanceTimersByTime(dayMs);
    jest.spyOn(logger, "error").mockReturnThis();
    jest.spyOn(logger, "info").mockReturnThis();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("reports reload failures without updating caches", async () => {
    const deps = createDeps(new Error("Reload failed"));

    await expect(publishSheets(deps)).resolves.toEqual({ status: "reload-error" });
    expect(deps.fileCache.write).not.toHaveBeenCalled();
    expect(deps.revalidate).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to reload sheet data: Reload failed",
    );
  });

  it("publishes freshly read sheet data and revalidates derived caches", async () => {
    const deps = createDeps();

    await expect(publishSheets(deps)).resolves.toEqual({ status: "published" });
    expect(deps.fileCache.write).toHaveBeenCalledWith(sheetData);
    expect(deps.revalidate).toHaveBeenCalledTimes(1);
    expect(deps.revalidate.mock.invocationCallOrder[0]).toBeGreaterThan(
      deps.fileCache.write.mock.invocationCallOrder[0],
    );
    expect(logger.info).toHaveBeenCalledWith("Sheet data reloaded successfully.");
  });

  it("limits reloads and only replenishes based on time elapsed", async () => {
    const deps = createDeps();

    for (let i = 0; i < 5; i++) {
      await expect(publishSheets(deps)).resolves.toEqual({
        status: "published",
      });
    }

    jest.advanceTimersByTime(halfRefill);
    await expect(publishSheets(deps)).resolves.toEqual({
      status: "throttled",
      dailyLimit: 5,
    });
    await expect(publishSheets(deps)).resolves.toEqual({
      status: "throttled",
      dailyLimit: 5,
    });
    expect(deps.sheetCache.read).toHaveBeenCalledTimes(5);

    jest.advanceTimersByTime(halfRefill);
    await expect(publishSheets(deps)).resolves.toEqual({
      status: "published",
    });
    expect(deps.sheetCache.read).toHaveBeenCalledTimes(6);
  });
});
