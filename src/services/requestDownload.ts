import type { ContactInfo, DownloadRequestBody } from "@/models/api";
import type { Content } from "@/models/content";
import { logger } from "@/utils/varUtils";

export interface DownloadEmailData extends ContactInfo {
  resourceName: string;
  downloadUrl: string;
}

interface DownloadDependencies {
  getContent: () => Promise<Content | Error>;
  sendDownloadLink: (data: DownloadEmailData) => Promise<boolean>;
}

export type DownloadResult =
  | "sent"
  | "content-error"
  | "resource-not-found"
  | "link-not-found"
  | "email-error";

/**
 * Requests a download link by email. May fail to send for several reasons.
 *
 * @returns "sent" on success, or a result indicating why the request failed.
 */
export async function requestDownload(
  input: DownloadRequestBody,
  deps: DownloadDependencies,
): Promise<DownloadResult> {
  const { email, firstName, lastName, languageId, resourceId } = input;

  const content = await deps.getContent();
  if (content instanceof Error) return "content-error";

  const resourceTranslation = content.resourceTranslations.find(
    (translation) =>
      translation.languageId === languageId &&
      translation.resourceId === resourceId,
  );
  if (!resourceTranslation) return "resource-not-found";

  const downloadLink = content.links.find(
    (link) =>
      link.languageId === languageId &&
      link.resourceId === resourceId &&
      link.channelId === "download",
  );
  if (!downloadLink) return "link-not-found";

  const resourceName =
    `${resourceTranslation.line1 || "Songs for Saplings"} - ${resourceTranslation.line2}`;

  try {
    const sent = await deps.sendDownloadLink({
      firstName,
      lastName,
      downloadUrl: downloadLink.url,
      email,
      resourceName,
    });
    return sent ? "sent" : "email-error";
  } catch (err) {
    logger.error("Error sending mail:", err);
    return "email-error";
  }
}
