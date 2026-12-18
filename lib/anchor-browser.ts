import { Sessions, client as anchorClient } from "anchorbrowser";
import { chromium, type Browser, type Page } from "playwright-core";
import {
  MAX_SCREENSHOT_BYTES,
  VIEWPORT_DIMENSIONS,
  type CaptureMeta,
} from "./audit-types";
import { assertSafePublicUrl, UnsafeUrlError } from "./url-security";

export interface CaptureResult {
  desktopBuffer: Buffer;
  mobileBuffer: Buffer;
  desktopMeta: CaptureMeta;
  mobileMeta: CaptureMeta;
  finalUrl: string;
  sessionId: string;
  sessionCleanedUp: boolean;
}

export interface CaptureCallbacks {
  onSessionCreated?: (sessionId: string) => Promise<void>;
  onDesktopStarting?: () => Promise<void>;
  onDesktopCaptured?: (buffer: Buffer, meta: CaptureMeta) => Promise<void>;
  onMobileStarting?: () => Promise<void>;
  onMobileCaptured?: (buffer: Buffer, meta: CaptureMeta) => Promise<void>;
}

const NAV_TIMEOUT_MS = 25_000;
const SETTLE_DELAY_MS = 1_200;

function configureAnchorClient(): string {
  const apiKey = process.env.ANCHORBROWSER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "ANCHORBROWSER_API_KEY is not configured. Add it to .env.local to capture real cloud browser screenshots.",
    );
  }
  anchorClient.setConfig({
    auth: () => apiKey,
  });
  return apiKey;
}

function assertValidPngBuffer(buffer: Buffer, label: string): void {
  if (buffer.byteLength === 0) {
    throw new Error(`${label} screenshot was empty.`);
  }
  if (buffer.byteLength > MAX_SCREENSHOT_BYTES) {
    throw new Error(
      `${label} screenshot exceeded the ${Math.round(MAX_SCREENSHOT_BYTES / (1024 * 1024))} MiB limit.`,
    );
  }
  // Verify PNG magic signature (89 50 4E 47 0D 0A 1A 0A)
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng =
    buffer.byteLength >= 8 && pngSig.every((byte, idx) => buffer[idx] === byte);
  if (!isPng) {
    throw new Error(`${label} screenshot did not produce a valid PNG image.`);
  }
}

async function installSsrfRouteGuard(page: Page): Promise<void> {
  const checkedHosts = new Map<string, boolean>();

  await page.route("**/*", async (route) => {
    const request = route.request();
    const rawUrl = request.url();
    const resourceType = request.resourceType();

    // Allow safe non-network inline media for images/fonts/styles
    if (
      rawUrl.startsWith("data:") ||
      rawUrl.startsWith("blob:") ||
      rawUrl === "about:blank"
    ) {
      if (resourceType === "document") {
        await route.abort("blockedbyclient");
        return;
      }
      await route.continue();
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      await route.abort("blockedbyclient");
      return;
    }

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      await route.abort("blockedbyclient");
      return;
    }

    const hostKey = parsed.hostname.toLowerCase();
    // Always re-check top-level document navigations to prevent DNS-rebinding redirects
    if (resourceType !== "document" && checkedHosts.has(hostKey)) {
      if (checkedHosts.get(hostKey)) {
        await route.continue();
      } else {
        await route.abort("blockedbyclient");
      }
      return;
    }

    try {
      await assertSafePublicUrl(rawUrl);
      checkedHosts.set(hostKey, true);
      await route.continue();
    } catch {
      checkedHosts.set(hostKey, false);
      await route.abort("blockedbyclient");
    }
  });
}

async function waitForPageSettled(page: Page): Promise<void> {
  try {
    await page.waitForLoadState("networkidle", { timeout: 6_000 });
  } catch {
    // Pages with long-polling analytics/streams may never reach networkidle
  }
  await page.waitForTimeout(SETTLE_DELAY_MS);
}

/**
 * Dependency-injectable Anchor Browser session wrapper to simplify unit testing
 * guaranteed session cleanup (`try/finally`).
 */
export interface AnchorSessionAdapter {
  createSession: () => Promise<{ id: string; cdpUrl: string }>;
  deleteSession: (sessionId: string) => Promise<void>;
  connectOverCDP: (cdpUrl: string) => Promise<Browser>;
}

const defaultAdapter: AnchorSessionAdapter = {
  async createSession() {
    configureAnchorClient();
    // Free-plan-safe session payload with explicit viewport and short timeouts.
    const response = await Sessions.createSession({
      body: {
        session: {
          timeout: {
            max_duration: 3,
            idle_timeout: 2,
          },
        },
        browser: {
          viewport: {
            width: VIEWPORT_DIMENSIONS.desktop.width,
            height: VIEWPORT_DIMENSIONS.desktop.height,
          },
        },
      },
    });

    const id = response.data?.id;
    const cdpUrl = response.data?.cdp_url;
    if (!id || !cdpUrl) {
      throw new Error(
        "Anchor Browser created a session without returning id and cdp_url.",
      );
    }
    return { id, cdpUrl };
  },

  async deleteSession(sessionId: string) {
    configureAnchorClient();
    await Sessions.deleteSession({
      path: { session_id: sessionId },
    });
  },

  async connectOverCDP(cdpUrl: string) {
    return chromium.connectOverCDP(cdpUrl, { timeout: 20_000 });
  },
};

/**
 * Opens a public URL in Anchor Browser via Playwright over CDP,
 * captures desktop (1440×900) and mobile (390×844) above-the-fold PNG screenshots,
 * enforces SSRF guards on navigation/redirects, and ALWAYS terminates the remote
 * Anchor session in `finally` (closing Playwright alone does NOT end Anchor billing).
 */
export async function captureWebsiteScreenshots(
  targetUrl: string,
  callbacks: CaptureCallbacks = {},
  adapter: AnchorSessionAdapter = defaultAdapter,
): Promise<CaptureResult> {
  // Re-verify URL safety immediately before opening a remote session
  const checked = await assertSafePublicUrl(targetUrl);

  const session = await adapter.createSession();
  const sessionId = session.id;
  let browser: Browser | null = null;
  let sessionCleanedUp = false;
  let captured: Omit<CaptureResult, "sessionCleanedUp"> | null = null;

  try {
    if (callbacks.onSessionCreated) {
      await callbacks.onSessionCreated(sessionId);
    }

    browser = await adapter.connectOverCDP(session.cdpUrl);
    const context =
      browser.contexts()[0] ??
      (await browser.newContext({
        viewport: VIEWPORT_DIMENSIONS.desktop,
      }));
    const page = context.pages()[0] ?? (await context.newPage());
    page.setDefaultNavigationTimeout(NAV_TIMEOUT_MS);
    page.setDefaultTimeout(NAV_TIMEOUT_MS);

    await installSsrfRouteGuard(page);

    // 1. Desktop capture (1440 × 900)
    if (callbacks.onDesktopStarting) {
      await callbacks.onDesktopStarting();
    }
    await page.setViewportSize(VIEWPORT_DIMENSIONS.desktop);
    await page.goto(checked.normalizedUrl, {
      waitUntil: "domcontentloaded",
      timeout: NAV_TIMEOUT_MS,
    });

    const finalUrl = page.url();
    if (finalUrl && finalUrl !== "about:blank") {
      try {
        await assertSafePublicUrl(finalUrl);
      } catch (err) {
        throw new UnsafeUrlError(
          err instanceof Error
            ? `Redirect blocked: ${err.message}`
            : "Redirect pointed to an unsafe destination.",
          "UNSAFE_REDIRECT",
        );
      }
    }

    await waitForPageSettled(page);
    const desktopRaw = await page.screenshot({
      type: "png",
      fullPage: false,
      animations: "disabled",
      timeout: 20_000,
    });
    const desktopBuffer = Buffer.from(desktopRaw);
    assertValidPngBuffer(desktopBuffer, "Desktop");

    const desktopMeta: CaptureMeta = {
      width: VIEWPORT_DIMENSIONS.desktop.width,
      height: VIEWPORT_DIMENSIONS.desktop.height,
      byteSize: desktopBuffer.byteLength,
      contentType: "image/png",
    };
    if (callbacks.onDesktopCaptured) {
      await callbacks.onDesktopCaptured(desktopBuffer, desktopMeta);
    }

    // 2. Mobile capture (390 × 844) in a fresh mobile-sized viewport context
    if (callbacks.onMobileStarting) {
      await callbacks.onMobileStarting();
    }
    const mobileContext = await browser.newContext({
      viewport: VIEWPORT_DIMENSIONS.mobile,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });

    try {
      const mobilePage = await mobileContext.newPage();
      mobilePage.setDefaultNavigationTimeout(NAV_TIMEOUT_MS);
      mobilePage.setDefaultTimeout(NAV_TIMEOUT_MS);
      await installSsrfRouteGuard(mobilePage);

      await mobilePage.goto(finalUrl || checked.normalizedUrl, {
        waitUntil: "domcontentloaded",
        timeout: NAV_TIMEOUT_MS,
      });
      await waitForPageSettled(mobilePage);

      const mobileRaw = await mobilePage.screenshot({
        type: "png",
        fullPage: false,
        animations: "disabled",
        timeout: 20_000,
      });
      const mobileBuffer = Buffer.from(mobileRaw);
      assertValidPngBuffer(mobileBuffer, "Mobile");

      const mobileMeta: CaptureMeta = {
        width: VIEWPORT_DIMENSIONS.mobile.width,
        height: VIEWPORT_DIMENSIONS.mobile.height,
        byteSize: mobileBuffer.byteLength,
        contentType: "image/png",
      };
      if (callbacks.onMobileCaptured) {
        await callbacks.onMobileCaptured(mobileBuffer, mobileMeta);
      }

      captured = {
        desktopBuffer,
        mobileBuffer,
        desktopMeta,
        mobileMeta,
        finalUrl: finalUrl || checked.normalizedUrl,
        sessionId,
      };
    } finally {
      await mobileContext.close().catch(() => undefined);
    }
  } finally {
    // Always close Playwright connection first, then explicitly terminate Anchor session.
    if (browser) {
      await browser.close().catch(() => undefined);
    }
    try {
      await adapter.deleteSession(sessionId);
      sessionCleanedUp = true;
    } catch {
      sessionCleanedUp = false;
    }
  }

  if (!captured) {
    throw new Error("Screenshot capture did not produce results.");
  }

  return {
    ...captured,
    sessionCleanedUp,
  };
}

/**
 * Helper used in tests and diagnostics to verify cleanup behavior when deletion
 * status must be explicitly inspected by the caller.
 */
export async function withManagedAnchorSession<T>(
  adapter: AnchorSessionAdapter,
  fn: (session: { id: string; cdpUrl: string }) => Promise<T>,
): Promise<{ result: T; sessionId: string; deleted: boolean }> {
  const session = await adapter.createSession();
  let deleted = false;
  let result!: T;
  try {
    result = await fn(session);
  } finally {
    try {
      await adapter.deleteSession(session.id);
      deleted = true;
    } catch {
      deleted = false;
    }
  }
  return { result, sessionId: session.id, deleted };
}
