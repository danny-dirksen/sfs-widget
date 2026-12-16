import { NextRequest, NextResponse } from "next/server";
import { trackAnalyticsEvent } from "@/infrastructure/mixpanel";
import { AnalyticsEventSchema } from "@/models/api";
import { logger } from "@/utils/varUtils";

export async function POST(req: NextRequest) {
  // Parse and validate the request body.
  const data: unknown = await req.json();
  const parsed = AnalyticsEventSchema.safeParse(data);
  if (!parsed.success) {
    logger.error("Invalid analytics event data:", parsed.error);
    return new NextResponse("Bad request", { status: 400 });
  }
  trackAnalyticsEvent(parsed.data);
  return new NextResponse("Success", { status: 200 });
}
