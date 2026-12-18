import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import type { Content } from "@/models/content";
import type { PartnerInfo } from "@/models/partners";
import {
  getContent as readContent,
  getPartnerInfo as readPartnerInfo,
  getPartnerInfoList as readPartnerInfoList,
} from "@/repositories/getPersistentData";

/*
 * Next.js-cached reads of the persistent data. Repositories stay framework-agnostic;
 * entries are dropped on publish by revalidatePersistentData() and otherwise follow
 * the "default" cache profile (revalidated every 15 minutes).
 */

/** Next.js cache tag for content data. */
const CONTENT_CACHE_TAG = "content-cache";
/** Next.js cache tag for partner data. */
const PARTNERS_CACHE_TAG = "partners-cache";

export async function getContent(
  pic: string | null = null,
): Promise<Content | Error> {
  "use cache";
  cacheLife("default");
  // Content for a partner is filtered by that partner's content profile.
  cacheTag(CONTENT_CACHE_TAG, PARTNERS_CACHE_TAG);
  return readContent(pic);
}

export async function getPartnerInfo(
  pic: string,
): Promise<PartnerInfo | null | Error> {
  "use cache";
  cacheLife("default");
  cacheTag(PARTNERS_CACHE_TAG);
  return readPartnerInfo(pic);
}

export async function getPartnerInfoList(): Promise<PartnerInfo[] | Error> {
  "use cache";
  cacheLife("default");
  cacheTag(PARTNERS_CACHE_TAG);
  return readPartnerInfoList();
}

/** Invalidates the cached reads above so the next request sees reloaded sheet data. */
export function revalidatePersistentData(): void {
  revalidateTag(CONTENT_CACHE_TAG, { expire: 0 });
  revalidateTag(PARTNERS_CACHE_TAG, { expire: 0 });
}
