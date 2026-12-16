import { getContent, getPartnerInfo } from "@/repositories/getPersistentData";
import { getWidgetData as getWidgetDataService } from "@/services/getWidgetData";

export function getWidgetData(pic: string | null) {
  return getWidgetDataService(pic, {
    getContent,
    getPartnerInfo,
  });
}
