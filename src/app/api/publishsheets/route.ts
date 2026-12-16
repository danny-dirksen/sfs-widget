import { NextResponse } from "next/server";
import { publishSheets } from "@/composition/publishSheets";

export async function GET(): Promise<NextResponse> {
  const result = await publishSheets();
  if (result.status === "throttled") {
    return new NextResponse(
      `Daily upload cap of ${result.dailyLimit} reloads exceeded`,
      { status: 400 },
    );
  }

  return result.status === "reload-error"
    ? new NextResponse("Failed to reload sheet.", { status: 500 })
    : new NextResponse("Sheet reloaded successfully.", { status: 200 });
}