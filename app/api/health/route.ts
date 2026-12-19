import { NextResponse } from "next/server";
import { getConfiguredModelId, hasVisionModelCredentials } from "@/lib/mastra-audit";
import {
  getScreenshotProvider,
  hasScreenshotProviderCredentials,
} from "@/lib/screenshot-provider";

export const runtime = "nodejs";

export async function GET() {
  const convexConfigured = Boolean(
    process.env.NEXT_PUBLIC_CONVEX_URL?.trim(),
  );
  const convexSiteConfigured = Boolean(
    process.env.CONVEX_SITE_URL?.trim() ||
      process.env.NEXT_PUBLIC_CONVEX_URL?.includes(".convex.cloud"),
  );
  const internalSecretConfigured = Boolean(
    (process.env.INTENTFRAME_INTERNAL_SECRET?.trim().length ?? 0) >= 16,
  );
  const screenshotProvider = getScreenshotProvider();
  const screenshotConfigured =
    hasScreenshotProviderCredentials(screenshotProvider).ok;
  const visionConfigured = hasVisionModelCredentials();

  return NextResponse.json({
    ok: true,
    integrations: {
      convex: convexConfigured && convexSiteConfigured && internalSecretConfigured,
      screenshotProvider,
      firecrawl: Boolean(process.env.FIRECRAWL_API_KEY?.trim()),
      screenshotReady: screenshotConfigured,
      mastraVision: visionConfigured,
      model: getConfiguredModelId(),
    },
  });
}
