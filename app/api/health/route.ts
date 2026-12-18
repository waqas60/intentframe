import { NextResponse } from "next/server";
import { getConfiguredModelId, hasVisionModelCredentials } from "@/lib/mastra-audit";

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
  const anchorConfigured = Boolean(process.env.ANCHORBROWSER_API_KEY?.trim());
  const visionConfigured = hasVisionModelCredentials();

  return NextResponse.json({
    ok: true,
    integrations: {
      convex: convexConfigured && convexSiteConfigured && internalSecretConfigured,
      anchorBrowser: anchorConfigured,
      mastraVision: visionConfigured,
      model: getConfiguredModelId(),
    },
  });
}
