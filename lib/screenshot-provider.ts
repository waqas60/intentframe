import type { CaptureMeta, ScreenshotProvider } from "./audit-types";
import { captureScreenshotsWithFirecrawl } from "./firecrawl";

export interface UnifiedCaptureResult {
  desktopBuffer: Buffer;
  mobileBuffer: Buffer;
  desktopMeta: CaptureMeta;
  mobileMeta: CaptureMeta;
  finalUrl: string;
  provider: ScreenshotProvider;
  anchorSessionId?: string;
  anchorSessionCleanedUp?: boolean;
}

export interface UnifiedCaptureCallbacks {
  onSessionCreated?: (sessionId: string) => Promise<void>;
  onDesktopStarting?: () => Promise<void>;
  onDesktopCaptured?: (buffer: Buffer, meta: CaptureMeta) => Promise<void>;
  onMobileStarting?: () => Promise<void>;
  onMobileCaptured?: (buffer: Buffer, meta: CaptureMeta) => Promise<void>;
}

/**
 * Selects the screenshot provider. Defaults to `firecrawl` and never falls back
 * to Anchor Browser automatically unless explicitly opted in via
 * `SCREENSHOT_PROVIDER=anchor`.
 */
export function getScreenshotProvider(): ScreenshotProvider {
  const raw = process.env.SCREENSHOT_PROVIDER?.trim().toLowerCase();
  if (raw === "anchor") return "anchor";
  return "firecrawl";
}

export function hasScreenshotProviderCredentials(
  provider: ScreenshotProvider = getScreenshotProvider(),
): { ok: boolean; missingEnvVar: string } {
  if (provider === "anchor") {
    return {
      ok: Boolean(process.env.ANCHORBROWSER_API_KEY?.trim()),
      missingEnvVar: "ANCHORBROWSER_API_KEY",
    };
  }
  return {
    ok: Boolean(process.env.FIRECRAWL_API_KEY?.trim()),
    missingEnvVar: "FIRECRAWL_API_KEY",
  };
}

export async function captureWebsiteWithProvider(
  url: string,
  callbacks: UnifiedCaptureCallbacks = {},
  provider: ScreenshotProvider = getScreenshotProvider(),
): Promise<UnifiedCaptureResult> {
  if (provider === "anchor") {
    const { captureWebsiteScreenshots } = await import("./anchor-browser");
    const capture = await captureWebsiteScreenshots(url, {
      onSessionCreated: callbacks.onSessionCreated,
      onDesktopStarting: callbacks.onDesktopStarting,
      onDesktopCaptured: callbacks.onDesktopCaptured,
      onMobileStarting: callbacks.onMobileStarting,
      onMobileCaptured: callbacks.onMobileCaptured,
    });
    return {
      desktopBuffer: capture.desktopBuffer,
      mobileBuffer: capture.mobileBuffer,
      desktopMeta: capture.desktopMeta,
      mobileMeta: capture.mobileMeta,
      finalUrl: capture.finalUrl,
      provider: "anchor",
      anchorSessionId: capture.sessionId,
      anchorSessionCleanedUp: capture.sessionCleanedUp,
    };
  }

  const capture = await captureScreenshotsWithFirecrawl(url, {
    onDesktopStarting: callbacks.onDesktopStarting,
    onDesktopCaptured: callbacks.onDesktopCaptured,
    onMobileStarting: callbacks.onMobileStarting,
    onMobileCaptured: callbacks.onMobileCaptured,
  });

  return {
    desktopBuffer: capture.desktopBuffer,
    mobileBuffer: capture.mobileBuffer,
    desktopMeta: capture.desktopMeta,
    mobileMeta: capture.mobileMeta,
    finalUrl: capture.finalUrl,
    provider: "firecrawl",
  };
}
