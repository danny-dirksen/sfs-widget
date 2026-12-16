import { sendDownloadLink } from "@/infrastructure/email/sendDownloadLink";
import type { DownloadRequestBody } from "@/models/api";
import { getContent } from "@/repositories/getPersistentData";
import { requestDownload as requestDownloadService } from "@/services/requestDownload";

export function requestDownload(input: DownloadRequestBody) {
  return requestDownloadService(input, {
    getContent,
    sendDownloadLink,
  });
}
