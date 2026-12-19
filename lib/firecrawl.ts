import { Firecrawl } from "@mendable/firecrawl-js";
import {
  MAX_SCREENSHOT_BYTES,
  VIEWPORT_DIMENSIONS,
  type CaptureMeta,
} from "./audit-types";
import { assertSafePublicUrl, UnsafeUrlError } from "./url-security";

export interface FirecrawlCaptureResult {
  desktopBuffer: Buffer;
  mobileBuffer: Buffer;
  desktopMeta: CaptureMeta;
  mobileMeta: CaptureMeta;
  finalUrl: string;
  provider: "firecrawl";
}

export interface FirecrawlCaptureCallbacks {
  onDesktopStarting?: () => Promise<void>;
  onDesktopCaptured?: (buffer: Buffer, meta: CaptureMeta) => Promise<void>;
  onMobileStarting?: () => Promise<void>;
  onMobileCaptured?: (buffer: Buffer, meta: CaptureMeta) => Promise<void>;
}

export interface FirecrawlScrapeResponse {
  screenshot?: string;
  metadata?: {
    statusCode?: number;
    error?: string;
    sourceURL?: string;
    url?: string;
  };
}

export interface FirecrawlAdapter {
  scrapeScreenshot: (input: {
    url: string;
    width: number;
    height: number;
    mobile: boolean;
    timeoutMs: number;
  }) => Promise<FirecrawlScrapeResponse>;
  downloadImage: (url: string, timeoutMs: number) => Promise<Buffer>;
}

const SCRAPE_TIMEOUT_MS = 45_000;
const DOWNLOAD_TIMEOUT_MS = 20_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export class FirecrawlCaptureError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(message: string, code: string, status?: number) {
    super(message);
    this.name = "FirecrawlCaptureError";
    this.code = code;
    this.status = status;
  }
}

export function isPngBuffer(buffer: Buffer): boolean {
  return (
    buffer.byteLength >= 24 &&
    PNG_SIGNATURE.every((byte, idx) => buffer[idx] === byte)
  );
}

/**
 * Reads PNG IHDR dimensions when the buffer starts with a valid PNG header.
 */
export function readPngDimensions(
  buffer: Buffer,
): { width: number; height: number } | null {
  if (!isPngBuffer(buffer)) return null;
  const chunkType = buffer.subarray(12, 16).toString("ascii");
  if (chunkType !== "IHDR") return null;
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width === 0 || height === 0) return null;
  return { width, height };
}

export function assertValidScreenshotPng(
  buffer: Buffer,
  label: string,
): { width: number; height: number } {
  if (buffer.byteLength === 0) {
    throw new FirecrawlCaptureError(
      `${label} screenshot download was empty.`,
      "EMPTY_SCREENSHOT",
    );
  }
  if (buffer.byteLength > MAX_SCREENSHOT_BYTES) {
    throw new FirecrawlCaptureError(
      `${label} screenshot exceeded the ${Math.round(MAX_SCREENSHOT_BYTES / (1024 * 1024))} MiB limit.`,
      "SCREENSHOT_TOO_LARGE",
    );
  }
  const dims = readPngDimensions(buffer);
  if (!dims) {
    throw new FirecrawlCaptureError(
      `${label} screenshot returned by Firecrawl was not a valid PNG image.`,
      "INVALID_PNG",
    );
  }
  return dims;
}

function getFirecrawlApiKey(): string {
  const key = process.env.FIRECRAWL_API_KEY?.trim();
  if (!key) {
    throw new FirecrawlCaptureError(
      "FIRECRAWL_API_KEY is not configured. Add it to .env.local to capture screenshots with Firecrawl.",
      "MISSING_FIRECRAWL_KEY",
      503,
    );
  }
  return key;
}

function classifySdkError(error: unknown, label: string): FirecrawlCaptureError {
  if (error instanceof FirecrawlCaptureError || error instanceof UnsafeUrlError) {
    return error instanceof FirecrawlCaptureError
      ? error
      : new FirecrawlCaptureError(error.message, error.code, 400);
  }

  const errObj = error as { status?: number; statusCode?: number; message?: string };
  const status =
    typeof errObj?.status === "number"
      ? errObj.status
      : typeof errObj?.statusCode === "number"
        ? errObj.statusCode
        : undefined;
  const rawMessage = errObj?.message ?? String(error);

  if (status === 401) {
    return new FirecrawlCaptureError(
      "Firecrawl rejected the API key (401 Unauthorized). Verify FIRECRAWL_API_KEY.",
      "FIRECRAWL_UNAUTHORIZED",
      401,
    );
  }
  if (status === 402) {
    return new FirecrawlCaptureError(
      "Firecrawl rejected the request (402: insufficient credits). Check your Firecrawl account balance.",
      "FIRECRAWL_INSUFFICIENT_CREDITS",
      402,
    );
  }
  if (status === 429) {
    return new FirecrawlCaptureError(
      "Firecrawl rate limit reached (429). Wait a moment and retry the audit.",
      "FIRECRAWL_RATE_LIMITED",
      429,
    );
  }
  if (status === 403 || /unsupported|not supported|blocked/i.test(rawMessage)) {
    return new FirecrawlCaptureError(
      `Firecrawl could not capture ${label}: ${rawMessage.slice(0, 240)}`,
      "FIRECRAWL_UNSUPPORTED_TARGET",
      status,
    );
  }
  if (/timeout|timed out|abort/i.test(rawMessage)) {
    return new FirecrawlCaptureError(
      `Firecrawl timed out while capturing the ${label} view.`,
      "FIRECRAWL_TIMEOUT",
      408,
    );
  }

  const sanitized = rawMessage
    .replace(/fc-[a-zA-Z0-9_-]+/g, "[redacted]")
    .replace(/Bearer\s+[^\s]+/gi, "Bearer [redacted]")
    .slice(0, 300);

  return new FirecrawlCaptureError(
    `Firecrawl ${label} scrape failed: ${sanitized}`,
    "FIRECRAWL_SCRAPE_FAILED",
    status,
  );
}

const defaultAdapter: FirecrawlAdapter = {
  async scrapeScreenshot({ url, width, height, mobile, timeoutMs }) {
    const client = new Firecrawl({ apiKey: getFirecrawlApiKey() });
    const doc = await client.scrape(url, {
      formats: [
        {
          type: "screenshot",
          fullPage: false,
          format: "png",
          viewport: { width, height },
          settleAnimations: true,
        },
      ],
      viewport: { width, height },
      mobile,
      // Always capture fresh screenshots so re-audits never compare stale cached images.
      maxAge: 0,
      storeInCache: false,
      timeout: timeoutMs,
    });

    return {
      screenshot: doc.screenshot,
      metadata: doc.metadata
        ? {
            statusCode: doc.metadata.statusCode,
            error: doc.metadata.error,
            sourceURL: doc.metadata.sourceURL,
            url: doc.metadata.url,
          }
        : undefined,
    };
  },

  async downloadImage(imageUrl, timeoutMs) {
    let parsed: URL;
    try {
      parsed = new URL(imageUrl);
    } catch {
      throw new FirecrawlCaptureError(
        "Firecrawl returned an invalid screenshot URL.",
        "INVALID_SCREENSHOT_URL",
      );
    }

    if (parsed.protocol !== "https:") {
      throw new FirecrawlCaptureError(
        "Refusing to download screenshot over a non-HTTPS URL.",
        "INSECURE_SCREENSHOT_URL",
      );
    }

    // Validate download target host against SSRF rules as well.
    await assertSafePublicUrl(parsed.toString());

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(parsed.toString(), {
        method: "GET",
        redirect: "error",
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new FirecrawlCaptureError(
          `Failed to download Firecrawl screenshot (HTTP ${response.status}).`,
          "SCREENSHOT_DOWNLOAD_FAILED",
          response.status,
        );
      }

      const contentLength = Number(response.headers.get("content-length") ?? "0");
      if (contentLength > MAX_SCREENSHOT_BYTES) {
        throw new FirecrawlCaptureError(
          "Downloaded screenshot exceeds the 10 MiB limit.",
          "SCREENSHOT_TOO_LARGE",
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } finally {
      clearTimeout(timer);
    }
  },
};

function verifyTargetPageStatus(
  result: FirecrawlScrapeResponse,
  label: string,
): void {
  const statusCode = result.metadata?.statusCode;
  if (statusCode === undefined) {
    return;
  }
  const isCleanLoad =
    (statusCode >= 200 && statusCode < 300) || statusCode === 304;
  if (!isCleanLoad) {
    const detail = result.metadata?.error
      ? ` (${result.metadata.error.slice(0, 180)})`
      : "";
    throw new FirecrawlCaptureError(
      `Target website returned HTTP ${statusCode} during ${label} capture${detail}.`,
      "TARGET_HTTP_ERROR",
      statusCode,
    );
  }
}

async function captureSingleViewport(
  adapter: FirecrawlAdapter,
  url: string,
  options: { width: number; height: number; mobile: boolean; label: string },
): Promise<{ buffer: Buffer; meta: CaptureMeta; resolvedUrl: string }> {
  let response: FirecrawlScrapeResponse;
  try {
    response = await adapter.scrapeScreenshot({
      url,
      width: options.width,
      height: options.height,
      mobile: options.mobile,
      timeoutMs: SCRAPE_TIMEOUT_MS,
    });
  } catch (error) {
    throw classifySdkError(error, options.label);
  }

  // Check target website HTTP status separately from the Firecrawl API status.
  verifyTargetPageStatus(response, options.label);

  const reportedFinalUrl = response.metadata?.url ?? response.metadata?.sourceURL;
  let resolvedUrl = url;
  if (reportedFinalUrl) {
    try {
      const checkedFinal = await assertSafePublicUrl(reportedFinalUrl);
      resolvedUrl = checkedFinal.normalizedUrl;
    } catch (error) {
      throw new UnsafeUrlError(
        error instanceof Error
          ? `Unsafe redirect destination detected: ${error.message}`
          : "Website redirected to an unsafe destination.",
        "UNSAFE_REDIRECT",
      );
    }
  }

  if (!response.screenshot) {
    throw new FirecrawlCaptureError(
      `Firecrawl succeeded but did not return a ${options.label} screenshot URL.`,
      "MISSING_SCREENSHOT_URL",
    );
  }

  // Download immediately because Firecrawl screenshot URLs expire after 24 hours.
  let buffer: Buffer;
  try {
    buffer = await adapter.downloadImage(
      response.screenshot,
      DOWNLOAD_TIMEOUT_MS,
    );
  } catch (error) {
    if (
      error instanceof FirecrawlCaptureError ||
      error instanceof UnsafeUrlError
    ) {
      throw error;
    }
    throw classifySdkError(error, `${options.label} download`);
  }

  const dims = assertValidScreenshotPng(buffer, options.label);

  return {
    buffer,
    resolvedUrl,
    meta: {
      width: dims.width,
      height: dims.height,
      byteSize: buffer.byteLength,
      contentType: "image/png",
    },
  };
}

/**
 * Captures fresh desktop (1440×900) and mobile (390×844) PNG screenshots via
 * Firecrawl `/v2/scrape`, validates both PNGs immediately after download, and
 * enforces SSRF validation on the target URL and any reported redirect URL.
 */
export async function captureScreenshotsWithFirecrawl(
  targetUrl: string,
  callbacks: FirecrawlCaptureCallbacks = {},
  adapter: FirecrawlAdapter = defaultAdapter,
): Promise<FirecrawlCaptureResult> {
  const checked = await assertSafePublicUrl(targetUrl);

  if (callbacks.onDesktopStarting) {
    await callbacks.onDesktopStarting();
  }
  const desktop = await captureSingleViewport(adapter, checked.normalizedUrl, {
    width: VIEWPORT_DIMENSIONS.desktop.width,
    height: VIEWPORT_DIMENSIONS.desktop.height,
    mobile: false,
    label: "desktop",
  });
  if (callbacks.onDesktopCaptured) {
    await callbacks.onDesktopCaptured(desktop.buffer, desktop.meta);
  }

  if (callbacks.onMobileStarting) {
    await callbacks.onMobileStarting();
  }
  const mobile = await captureSingleViewport(adapter, desktop.resolvedUrl, {
    width: VIEWPORT_DIMENSIONS.mobile.width,
    height: VIEWPORT_DIMENSIONS.mobile.height,
    mobile: true,
    label: "mobile",
  });
  if (callbacks.onMobileCaptured) {
    await callbacks.onMobileCaptured(mobile.buffer, mobile.meta);
  }

  return {
    desktopBuffer: desktop.buffer,
    mobileBuffer: mobile.buffer,
    desktopMeta: desktop.meta,
    mobileMeta: mobile.meta,
    finalUrl: mobile.resolvedUrl || desktop.resolvedUrl,
    provider: "firecrawl",
  };
}
