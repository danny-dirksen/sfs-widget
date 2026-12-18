import {
  ContentProfile,
  PartnerInfo,
} from "@/models/partners";
import { Content } from "@/models/content";
import { removeUnlinkedContent } from "./removeUnlinkedContent";
import { varReadJSON, varWriteJSON } from "@/utils/fileUtils";
import { PersistentData, PersistentDataSchema } from "./persistentData";
import { parseSheet } from "./parseSheet";
import { SimpleDataStore, multiLevelCache } from "@/utils/multiLevelCache";
import { createGoogleSpreadsheet, GoogleSpreadsheetRepo } from "./spreadsheet/GoogleSheetsRepo";
import { cacheTag, revalidatePath, revalidateTag } from "next/cache";

/** Next.js cache tag for content data. */
const CONTENT_CACHE_TAG = "content-cache";
/** Next.js cache tag for partner data. */
const PARTNERS_CACHE_TAG = "partners-cache";

const doc = createGoogleSpreadsheet();
const spreadsheetRepo = new GoogleSpreadsheetRepo(doc);

export const sheetCache: SimpleDataStore<PersistentData> = {
  read: async () => {
    const doc = await createGoogleSpreadsheet();
    const spreadsheetRepo = new GoogleSpreadsheetRepo(doc);
    return await parseSheet(spreadsheetRepo);
  },
};

export const fileCache: SimpleDataStore<PersistentData> = {
  read: async () => {
    return await varReadJSON("persistentData.json", PersistentDataSchema) ?? new Error("File not found.");
  },
  write: async (data: PersistentData) => {
    return await varWriteJSON("persistentData.json", data);
  },
};

/**
 * Simple caching for persistent data retrieval.
 * 1. (checked 1st): Local file system cache with zod validation.
 * 2. (If the L1 misses): it parses from the provided Google Sheets function.
 */
export const getPersistentData = multiLevelCache<PersistentData>([
  fileCache,
  sheetCache,
]);

/**
 * Invalidates Next.js caches derived from persistent data so the next request sees reloaded sheet data.
 */
export function revalidatePersistentData(): void {
  revalidatePath("/"); // Revalidate the homepage to update the cache there as well.
  revalidateTag(CONTENT_CACHE_TAG, { expire: 0 });
  revalidateTag(PARTNERS_CACHE_TAG, { expire: 0 });
}

export async function getContentProfiles(): Promise<ContentProfile[] | Error> {
  "use cache";
  cacheTag(PARTNERS_CACHE_TAG);
  const data = await getPersistentData();
  return data instanceof Error
    ? data
    : data.partners;
}

export async function getContentProfile(
  pic: string,
): Promise<ContentProfile | null | Error> {
  "use cache";
  cacheTag(PARTNERS_CACHE_TAG);
  const data = await getPersistentData();
  return data instanceof Error
    ? data
    : data.partners.find((partner) => partner.pic === pic) ?? null;
}

export async function getPartnerInfoList(): Promise<PartnerInfo[] | Error> {
  "use cache";
  cacheTag(PARTNERS_CACHE_TAG);
  const data = await getPersistentData();
  return data instanceof Error
    ? data
    : data.partners.map(({ pic, name, url }) => ({ pic, name, url }));
}

export async function getPartnerInfo(
  pic: string,
): Promise<PartnerInfo | Error | null> {
  "use cache";
  cacheTag(PARTNERS_CACHE_TAG);
  const data = await getPersistentData();
  if (data instanceof Error) return data;
  const partner = data.partners.find((p) => p.pic === pic);
  return partner
    ? { pic: partner.pic, name: partner.name, url: partner.url }
    : null;
}

export async function getContent(
  pic: string | null = null,
): Promise<Content | Error> {
  "use cache";
  cacheTag(CONTENT_CACHE_TAG);
  const data = await getPersistentData();
  if (data instanceof Error) return data;
  const { content } = data;

  const contentProfile = pic ? await getContentProfile(pic) : null;
  if (contentProfile instanceof Error) return contentProfile;
  // If no pic is provided or if the partner does not have language restrictions, return all content.
  if (!contentProfile || contentProfile.languages.length === 0) return content;

  // If partner found, send only the links in the partner's enabled languages.
  const enabledLanguageIds = contentProfile.languages;
  const enabledLinks = content.links.filter((link) => (
    enabledLanguageIds.includes(link.languageId)
  ));
  return removeUnlinkedContent(content, enabledLinks);
}

// If not in test mode, make sure we have the persistent data loaded for faster access.
if (process.env.NODE_ENV !== "test") {
  getPersistentData();
}