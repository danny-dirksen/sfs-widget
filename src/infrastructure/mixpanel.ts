import Mixpanel from "mixpanel";
import type { AnalyticsEvent } from "@/models/api";
import { logger } from "@/utils/varUtils";

const devMode = process.env.NODE_ENV === "development";
if (devMode) logger.info("Running in dev mode.");

const mixpanelToken = devMode
  ? process.env.NEXT_PUBLIC_MIXPANEL_KEY_DEV
  : process.env.NEXT_PUBLIC_MIXPANEL_KEY_PROD;
if (!mixpanelToken) throw new Error("Mixpanel token is not defined.");

const mixpanel = Mixpanel.init(mixpanelToken);

export function trackAnalyticsEvent({
  userId,
  eventName,
  properties,
}: AnalyticsEvent): void {
  mixpanel.track(eventName, {
    ...properties,
    distinct_id: userId,
  });
}
