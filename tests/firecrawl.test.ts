import { deflateSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import {
  captureScreenshotsWithFirecrawl,
  FirecrawlCaptureError,
  readPngDimensions,
  type FirecrawlAdapter,
} from "@/lib/firecrawl";
import { getScreenshotProvider } from "@/lib/screenshot-provider";

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function makeMinimalPng(width: number, height: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const row = Buffer.alloc(1 + width * 3);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(row)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("Firecrawl screenshot provider", () => {
  it("defaults SCREENSHOT_PROVIDER to firecrawl", () => {
    const prev = process.env.SCREENSHOT_PROVIDER;
    delete process.env.SCREENSHOT_PROVIDER;
    try {
      expect(getScreenshotProvider()).toBe("firecrawl");
    } finally {
      if (prev !== undefined) process.env.SCREENSHOT_PROVIDER = prev;
    }
  });

  it("reads real PNG dimensions from IHDR", () => {
    const png = makeMinimalPng(1440, 900);
    expect(readPngDimensions(png)).toEqual({ width: 1440, height: 900 });
    expect(readPngDimensions(Buffer.from("<html>not a png</html>"))).toBeNull();
  });

  it("captures desktop (1440x900) and mobile (390x844) PNGs and downloads bytes immediately", async () => {
    const desktopPng = makeMinimalPng(1440, 900);
    const mobilePng = makeMinimalPng(390, 844);
    const scrapeScreenshot = vi.fn(
      async (input: {
        url: string;
        width: number;
        height: number;
        mobile: boolean;
      }) => ({
        screenshot: input.mobile
          ? "https://storage.example.com/mobile.png"
          : "https://storage.example.com/desktop.png",
        metadata: {
          statusCode: 200,
          sourceURL: input.url,
          url: input.url,
        },
      }),
    );
    const downloadImage = vi.fn(async (url: string) =>
      url.includes("mobile") ? mobilePng : desktopPng,
    );

    const adapter: FirecrawlAdapter = { scrapeScreenshot, downloadImage };
    const result = await captureScreenshotsWithFirecrawl(
      "https://example.com",
      {},
      adapter,
    );

    expect(result.provider).toBe("firecrawl");
    expect(result.desktopMeta.width).toBe(1440);
    expect(result.desktopMeta.height).toBe(900);
    expect(result.mobileMeta.width).toBe(390);
    expect(result.mobileMeta.height).toBe(844);
    expect(scrapeScreenshot).toHaveBeenCalledTimes(2);
    expect(scrapeScreenshot.mock.calls[0]![0]).toMatchObject({
      width: 1440,
      height: 900,
      mobile: false,
    });
    expect(scrapeScreenshot.mock.calls[1]![0]).toMatchObject({
      width: 390,
      height: 844,
      mobile: true,
    });
    expect(downloadImage).toHaveBeenCalledTimes(2);
  });

  it("checks target page HTTP status separately from Firecrawl success", async () => {
    const adapter: FirecrawlAdapter = {
      scrapeScreenshot: async () => ({
        screenshot: "https://storage.example.com/error.png",
        metadata: { statusCode: 404, error: "Page not found" },
      }),
      downloadImage: async () => makeMinimalPng(1440, 900),
    };

    await expect(
      captureScreenshotsWithFirecrawl("https://example.com", {}, adapter),
    ).rejects.toThrow(/HTTP 404/);
  });

  it("rejects non-PNG downloaded payloads and missing screenshot URLs", async () => {
    const nonPngAdapter: FirecrawlAdapter = {
      scrapeScreenshot: async () => ({
        screenshot: "https://storage.example.com/bad.png",
        metadata: { statusCode: 200 },
      }),
      downloadImage: async () => Buffer.from("not-a-valid-png"),
    };
    await expect(
      captureScreenshotsWithFirecrawl("https://example.com", {}, nonPngAdapter),
    ).rejects.toThrow(FirecrawlCaptureError);

    const missingUrlAdapter: FirecrawlAdapter = {
      scrapeScreenshot: async () => ({
        metadata: { statusCode: 200 },
      }),
      downloadImage: async () => makeMinimalPng(1440, 900),
    };
    await expect(
      captureScreenshotsWithFirecrawl(
        "https://example.com",
        {},
        missingUrlAdapter,
      ),
    ).rejects.toThrow(/did not return/i);
  });

  it("rejects unsafe redirect URLs reported in Firecrawl metadata", async () => {
    const adapter: FirecrawlAdapter = {
      scrapeScreenshot: async () => ({
        screenshot: "https://storage.example.com/desktop.png",
        metadata: {
          statusCode: 200,
          url: "http://169.254.169.254/latest/meta-data/",
        },
      }),
      downloadImage: async () => makeMinimalPng(1440, 900),
    };

    await expect(
      captureScreenshotsWithFirecrawl("https://example.com", {}, adapter),
    ).rejects.toThrow(/redirect/i);
  });
});
