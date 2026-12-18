import {
  fileCache,
  revalidatePersistentData,
  sheetCache,
} from "@/repositories/getPersistentData";
import { publishSheets as publishSheetsService } from "@/services/publishSheets";

export async function publishSheets() {
  const result = await publishSheetsService({ sheetCache, fileCache });
  if (result.status === "published") revalidatePersistentData();
  return result;
}
