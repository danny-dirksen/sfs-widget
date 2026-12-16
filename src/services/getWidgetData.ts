import { Content } from "@/models/content";
import { PartnerInfo } from "@/models/partners";

/**
 * Dependencies required to fetch the widget data.
 */
interface WidgetDependencies {
  getContent: (pic: string | null) => Promise<Content | Error>;
  getPartnerInfo: (pic: string) => Promise<PartnerInfo | null | Error>;
}

/**
 * Data required to render the widget.
 */
export interface WidgetData {
  content: Content;
  partner: PartnerInfo | null;
}

/**
 * Service that fetches the data required to render the widget.
 */
export async function getWidgetData(
  pic: string | null,
  deps: WidgetDependencies,
): Promise<WidgetData | Error> {
  const content = await deps.getContent(pic);
  if (content instanceof Error) return content;

  const partner = pic ? await deps.getPartnerInfo(pic) : null;
  if (partner instanceof Error) return partner;

  return { content, partner };
}