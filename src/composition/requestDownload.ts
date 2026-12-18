import { sendDownloadLink } from "@/infrastructure/email/sendDownloadLink";
import type { DownloadRequestBody } from "@/models/api";
import { requestDownload as requestDownloadService } from "@/services/requestDownload";
import { getContent } from "./cachedData";

export function requestDownload(input: DownloadRequestBody) {
  return requestDownloadService(input, {
    getContent,
    sendDownloadLink,
  });
}
