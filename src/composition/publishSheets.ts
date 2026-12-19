import { fileCache, readSheetData } from "@/repositories/getPersistentData";
import { publishSheets as publishSheetsService } from "@/services/publishSheets";
import { revalidatePersistentData } from "./cachedData";

export async function publishSheets() {
  const result = await publishSheetsService({ readSheetData, fileCache });
  if (result.status === "published") revalidatePersistentData();
  return result;
}
