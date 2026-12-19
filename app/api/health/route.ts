import { NextResponse } from "next/server";
import { hasVisionModelCredentials } from "@/lib/mastra-audit";
import {
  getScreenshotProvider,
  hasScreenshotProviderCredentials,
} from "@/lib/screenshot-provider";

export const runtime = "nodejs";

export async function GET() {
  const dbConfigured = Boolean(
    process.env.NEXT_PUBLIC_CONVEX_URL?.trim() &&
      (process.env.CONVEX_SITE_URL?.trim() ||
        process.env.NEXT_PUBLIC_CONVEX_URL?.includes(".convex.cloud")) &&
      (process.env.INTENTFRAME_INTERNAL_SECRET?.trim().length ?? 0) >= 16,
  );
  const captureReady = hasScreenshotProviderCredentials(
    getScreenshotProvider(),
  ).ok;
  const analysisReady = hasVisionModelCredentials();

  return NextResponse.json({
    ok: true,
    ready: {
      database: dbConfigured,
      capture: captureReady,
      analysis: analysisReady,
    },
  });
}
