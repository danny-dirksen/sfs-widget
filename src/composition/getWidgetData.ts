import { getWidgetData as getWidgetDataService } from "@/services/getWidgetData";
import { getContent, getPartnerInfo } from "./cachedData";

export function getWidgetData(pic: string | null) {
  return getWidgetDataService(pic, {
    getContent,
    getPartnerInfo,
  });
}
