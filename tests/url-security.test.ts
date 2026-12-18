import { describe, expect, it } from "vitest";
import {
  assertSafePublicUrl,
  isPrivateOrReservedIpv4,
  isPrivateOrReservedIpv6,
  parseAndValidateUrlSyntax,
  UnsafeUrlError,
  validateRedirectSafety,
  type DnsResolver,
} from "@/lib/url-security";

const publicResolver: DnsResolver = async () => [
  { address: "93.184.216.34", family: 4 },
];

describe("URL SSRF validation — syntax", () => {
  it("accepts clean public http and https URLs", () => {
    expect(parseAndValidateUrlSyntax("https://example.com").toString()).toBe(
      "https://example.com/",
    );
    expect(
      parseAndValidateUrlSyntax("http://example.org/pricing#top").toString(),
    ).toBe("http://example.org/pricing");
  });

  it("rejects non-HTTP(S) schemes", () => {
    for (const url of [
      "javascript:alert(1)",
      "file:///etc/passwd",
      "ftp://example.com/file",
      "data:text/html,<h1>hi</h1>",
    ]) {
      expect(() => parseAndValidateUrlSyntax(url)).toThrow(UnsafeUrlError);
    }
  });

  it("rejects embedded credentials", () => {
    expect(() =>
      parseAndValidateUrlSyntax("https://user:pass@example.com"),
    ).toThrow(/credentials/i);
    expect(() => parseAndValidateUrlSyntax("https://admin@example.com")).toThrow(
      /credentials/i,
    );
  });

  it("rejects localhost and internal hostnames", () => {
    for (const url of [
      "http://localhost",
      "http://localhost:3000",
      "http://app.localhost",
      "http://printer.local",
      "http://db.internal",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://host.docker.internal",
      "http://intranet/admin",
    ]) {
      expect(() => parseAndValidateUrlSyntax(url)).toThrow(UnsafeUrlError);
    }
  });

  it("rejects private, loopback, link-local, metadata, and obfuscated IPv4", () => {
    for (const ip of [
      "0.0.0.0",
      "10.0.0.1",
      "100.64.0.5",
      "127.0.0.1",
      "169.254.169.254",
      "172.16.0.1",
      "172.31.255.254",
      "192.168.1.10",
      "224.0.0.1",
      "255.255.255.255",
    ]) {
      expect(isPrivateOrReservedIpv4(ip)).toBe(true);
      expect(() => parseAndValidateUrlSyntax(`http://${ip}`)).toThrow(
        UnsafeUrlError,
      );
    }

    // Obfuscated loopback / metadata encodings
    for (const url of [
      "http://2130706433",
      "http://0x7f000001",
      "http://0177.0.0.1",
      "http://127.1",
    ]) {
      expect(() => parseAndValidateUrlSyntax(url)).toThrow(UnsafeUrlError);
    }

    expect(isPrivateOrReservedIpv4("93.184.216.34")).toBe(false);
    expect(isPrivateOrReservedIpv4("1.1.1.1")).toBe(false);
  });

  it("rejects private, loopback, link-local, and IPv4-mapped IPv6", () => {
    for (const ip of [
      "::",
      "::1",
      "fc00::1",
      "fd12:3456:789a::1",
      "fe80::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "::ffff:10.0.0.8",
      "64:ff9b::192.168.1.1",
      "2001:db8::1",
      "ff02::1",
    ]) {
      expect(isPrivateOrReservedIpv6(ip)).toBe(true);
      expect(() => parseAndValidateUrlSyntax(`http://[${ip}]/`)).toThrow(
        UnsafeUrlError,
      );
    }

    expect(isPrivateOrReservedIpv6("2606:2800:220:1:248:1893:25c8:1946")).toBe(
      false,
    );
  });
});

describe("URL SSRF validation — DNS and redirects", () => {
  it("blocks domains that resolve to private IP addresses", async () => {
    const privateResolver: DnsResolver = async () => [
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.4", family: 4 },
    ];
    await expect(
      assertSafePublicUrl("https://rebind.example.com", privateResolver),
    ).rejects.toThrow(/private/i);
  });

  it("fails closed when DNS resolution fails or returns empty", async () => {
    const failingResolver: DnsResolver = async () => {
      throw new Error("ENOTFOUND");
    };
    await expect(
      assertSafePublicUrl("https://unknown.example.com", failingResolver),
    ).rejects.toThrow(/could not resolve/i);

    const emptyResolver: DnsResolver = async () => [];
    await expect(
      assertSafePublicUrl("https://empty.example.com", emptyResolver),
    ).rejects.toThrow(/did not resolve/i);
  });

  it("blocks unsafe redirects targeting internal or metadata endpoints", async () => {
    const fakeFetch: typeof fetch = async () =>
      new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/latest/meta-data/" },
      });

    await expect(
      validateRedirectSafety("https://public.example.com", {
        resolver: publicResolver,
        fetchImpl: fakeFetch,
      }),
    ).rejects.toThrow(UnsafeUrlError);
  });

  it("follows safe public redirects and returns normalized final URL", async () => {
    const fakeFetch: typeof fetch = async (input) => {
      if (String(input) === "https://start.example.com/") {
        return new Response(null, {
          status: 301,
          headers: { location: "https://www.start.example.com/landing" },
        });
      }
      return new Response(null, { status: 200 });
    };

    const result = await validateRedirectSafety("https://start.example.com", {
      resolver: publicResolver,
      fetchImpl: fakeFetch,
    });
    expect(result.finalUrl).toBe("https://www.start.example.com/landing");
    expect(result.hops).toEqual([
      "https://start.example.com/",
      "https://www.start.example.com/landing",
    ]);
  });

  it("rejects redirect loops", async () => {
    const loopFetch: typeof fetch = async (input) => {
      const target =
        String(input) === "https://a.example.com/"
          ? "https://b.example.com/"
          : "https://a.example.com/";
      return new Response(null, { status: 302, headers: { location: target } });
    };

    await expect(
      validateRedirectSafety("https://a.example.com", {
        resolver: publicResolver,
        fetchImpl: loopFetch,
      }),
    ).rejects.toThrow(/redirect loop/i);
  });
});
