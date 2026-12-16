import { NextRequest, NextResponse } from "next/server";
import { DownloadRequestBodySchema } from "@/models/api";
import { requestDownload } from "@/composition/requestDownload";
import { logger } from "@/utils/varUtils";

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Parse and validate request body
  const body = await req.json();
  const parsed = DownloadRequestBodySchema.safeParse(body);
  if (!parsed.success) {
    logger.error("Invalid download request body: " + parsed.error);
    return new NextResponse("Malformed request.", { status: 400 });
  }
  const result = await requestDownload(parsed.data);
  switch (result) {
    case "sent":
      return new NextResponse(undefined, { status: 200 });
    case "content-error":
      return new NextResponse("Failed to get content.", { status: 500 });
    case "resource-not-found":
      return new NextResponse("Could not find that resource.", { status: 404 });
    case "link-not-found":
      return new NextResponse("Could not find that link.", { status: 404 });
    case "email-error":
      return new NextResponse("There was an error sending this email.", {
        status: 500,
      });
  }
}
