import {
  fileCache,
  runtimeCache,
  sheetCache,
} from "@/repositories/getPersistentData";
import { publishSheets as publishSheetsService } from "@/services/publishSheets";

export function publishSheets() {
  return publishSheetsService({
    sheetCache,
    fileCache,
    runtimeCache,
  });
}
