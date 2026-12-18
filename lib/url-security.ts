import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export interface ResolvedAddress {
  address: string;
  family: 4 | 6;
}

export type DnsResolver = (hostname: string) => Promise<ResolvedAddress[]>;

export class UnsafeUrlError extends Error {
  readonly code: string;

  constructor(message: string, code = "UNSAFE_URL") {
    super(message);
    this.name = "UnsafeUrlError";
    this.code = code;
  }
}

const BLOCKED_EXACT_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
  "host.docker.internal",
  "gateway.docker.internal",
]);

const BLOCKED_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".localdomain",
  ".internal",
  ".home.arpa",
  ".arpa",
];

/**
 * Normalizes a raw user-provided URL string and rejects non-HTTP(S) schemes,
 * embedded credentials, invalid ports, and obviously internal hostnames.
 * Does NOT perform DNS resolution; pair with `assertSafePublicUrl` on the server.
 */
export function parseAndValidateUrlSyntax(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new UnsafeUrlError("Please enter a website URL.", "EMPTY_URL");
  }

  if (trimmed.length > 2048) {
    throw new UnsafeUrlError("URL is too long.", "URL_TOO_LONG");
  }

  // Reject bare control characters or whitespace inside the URL
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) {
    throw new UnsafeUrlError("URL contains invalid characters.", "INVALID_CHARS");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new UnsafeUrlError(
      "Enter a complete public URL starting with https:// or http://.",
      "MALFORMED_URL",
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new UnsafeUrlError(
      "Only http:// and https:// URLs are allowed.",
      "DISALLOWED_SCHEME",
    );
  }

  if (parsed.username !== "" || parsed.password !== "") {
    throw new UnsafeUrlError(
      "URLs containing embedded credentials are not allowed.",
      "EMBEDDED_CREDENTIALS",
    );
  }

  const normalizedHost = normalizeHostname(parsed.hostname);
  if (!normalizedHost) {
    throw new UnsafeUrlError("URL must include a valid hostname.", "MISSING_HOST");
  }

  if (isBlockedHostname(normalizedHost)) {
    throw new UnsafeUrlError(
      "Local and internal hostnames cannot be audited.",
      "BLOCKED_HOST",
    );
  }

  // Reject numeric shorthand IPv4 notations (e.g. 2130706433, 0x7f000001, 0177.0.0.1)
  if (isObscuredIpv4Literal(normalizedHost)) {
    const expanded = parseObscuredIpv4(normalizedHost);
    if (expanded === null || isPrivateOrReservedIpv4(expanded)) {
      throw new UnsafeUrlError(
        "Private, loopback, or obfuscated IP addresses are not allowed.",
        "BLOCKED_IP",
      );
    }
  }

  const ipVersion = isIP(normalizedHost);
  if (ipVersion === 4) {
    if (isPrivateOrReservedIpv4(normalizedHost)) {
      throw new UnsafeUrlError(
        "Private, loopback, link-local, or reserved IPv4 addresses are not allowed.",
        "BLOCKED_IPV4",
      );
    }
  } else if (ipVersion === 6) {
    if (isPrivateOrReservedIpv6(normalizedHost)) {
      throw new UnsafeUrlError(
        "Private, loopback, link-local, or reserved IPv6 addresses are not allowed.",
        "BLOCKED_IPV6",
      );
    }
  } else {
    // Public domain names must contain at least one dot (blocks single-label internal names like http://intranet/)
    if (!normalizedHost.includes(".")) {
      throw new UnsafeUrlError(
        "Enter a public domain name (e.g., https://example.com).",
        "INTERNAL_HOSTNAME",
      );
    }
  }

  parsed.hash = "";
  return parsed;
}

export function normalizeHostname(hostname: string): string {
  let clean = hostname.trim().toLowerCase();
  if (clean.startsWith("[") && clean.endsWith("]")) {
    clean = clean.slice(1, -1);
  }
  // Strip trailing DNS root dot(s)
  clean = clean.replace(/\.+$/, "");
  return clean;
}

function isBlockedHostname(hostname: string): boolean {
  if (BLOCKED_EXACT_HOSTNAMES.has(hostname)) {
    return true;
  }
  return BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix));
}

function isObscuredIpv4Literal(hostname: string): boolean {
  // Single integer (decimal or hex)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(hostname)) {
    return true;
  }
  // Dotted numeric with fewer than 4 parts or leading zeros / hex octets
  const parts = hostname.split(".");
  if (parts.length >= 2 && parts.length <= 4) {
    const allNumericParts = parts.every((p) =>
      /^(0x[0-9a-f]+|0[0-7]*|\d+)$/i.test(p),
    );
    if (allNumericParts) {
      const isCanonical =
        parts.length === 4 &&
        parts.every((p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255);
      return !isCanonical;
    }
  }
  return false;
}

function parseObscuredIpv4(hostname: string): string | null {
  const parts = hostname.split(".");
  const parsed: number[] = [];
  for (const part of parts) {
    let val: number;
    if (/^0x[0-9a-f]+$/i.test(part)) {
      val = parseInt(part, 16);
    } else if (/^0[0-7]+$/.test(part)) {
      val = parseInt(part, 8);
    } else if (/^\d+$/.test(part)) {
      val = parseInt(part, 10);
    } else {
      return null;
    }
    if (!Number.isFinite(val) || val < 0) {
      return null;
    }
    parsed.push(val);
  }

  let addr32: number;
  if (parsed.length === 1) {
    addr32 = parsed[0]!;
  } else if (parsed.length === 2) {
    if (parsed[0]! > 0xff || parsed[1]! > 0xffffff) return null;
    addr32 = (parsed[0]! << 24) | parsed[1]!;
  } else if (parsed.length === 3) {
    if (parsed[0]! > 0xff || parsed[1]! > 0xff || parsed[2]! > 0xffff) {
      return null;
    }
    addr32 = (parsed[0]! << 24) | (parsed[1]! << 16) | parsed[2]!;
  } else if (parsed.length === 4) {
    if (parsed.some((n) => n > 0xff)) return null;
    addr32 =
      (parsed[0]! << 24) |
      (parsed[1]! << 16) |
      (parsed[2]! << 8) |
      parsed[3]!;
  } else {
    return null;
  }

  const unsigned = addr32 >>> 0;
  return [
    (unsigned >>> 24) & 0xff,
    (unsigned >>> 16) & 0xff,
    (unsigned >>> 8) & 0xff,
    unsigned & 0xff,
  ].join(".");
}

export function isPrivateOrReservedIpv4(ip: string): boolean {
  const octets = ip.split(".").map((part) => Number(part));
  if (
    octets.length !== 4 ||
    octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  ) {
    return true; // fail closed
  }

  const [a, b, c] = octets as [number, number, number, number];

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 TEST-NET-3
  if (a >= 224) return true; // multicast + reserved + broadcast

  return false;
}

function expandIpv6ToWords(ip: string): number[] | null {
  // Strip IPv6 zone ID (e.g. fe80::1%eth0) — always rejected anyway
  const noZone = ip.split("%")[0] ?? ip;
  let working = noZone.toLowerCase();

  // Handle trailing dotted IPv4 embedded address (e.g. ::ffff:127.0.0.1)
  const lastColon = working.lastIndexOf(":");
  if (lastColon !== -1 && working.slice(lastColon + 1).includes(".")) {
    const ipv4Part = working.slice(lastColon + 1);
    const octets = ipv4Part.split(".").map((s) => Number(s));
    if (
      octets.length !== 4 ||
      octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
    ) {
      return null;
    }
    const w1 = ((octets[0]! << 8) | octets[1]!).toString(16);
    const w2 = ((octets[2]! << 8) | octets[3]!).toString(16);
    working = `${working.slice(0, lastColon + 1)}${w1}:${w2}`;
  }

  const sides = working.split("::");
  if (sides.length > 2) return null;

  const parseGroups = (segment: string): number[] | null => {
    if (segment === "") return [];
    const groups = segment.split(":");
    const nums: number[] = [];
    for (const g of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
      nums.push(parseInt(g, 16));
    }
    return nums;
  };

  const left = parseGroups(sides[0]!);
  if (left === null) return null;

  if (sides.length === 1) {
    return left.length === 8 ? left : null;
  }

  const right = parseGroups(sides[1]!);
  if (right === null) return null;

  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;

  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function wordsToIpv4(high: number, low: number): string {
  return [
    (high >>> 8) & 0xff,
    high & 0xff,
    (low >>> 8) & 0xff,
    low & 0xff,
  ].join(".");
}

export function isPrivateOrReservedIpv6(ip: string): boolean {
  if (ip.includes("%")) return true; // zone-scoped link-local

  const words = expandIpv6ToWords(ip);
  if (words === null || words.length !== 8) {
    return true; // fail closed
  }

  const [w0, w1, w2, w3, w4, w5, w6, w7] = words as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];

  // Unspecified ::
  if (words.every((w) => w === 0)) return true;

  // Loopback ::1
  if (
    w0 === 0 &&
    w1 === 0 &&
    w2 === 0 &&
    w3 === 0 &&
    w4 === 0 &&
    w5 === 0 &&
    w6 === 0 &&
    w7 === 1
  ) {
    return true;
  }

  // IPv4-mapped ::ffff:0:0/96 or IPv4-compatible ::/96
  if (w0 === 0 && w1 === 0 && w2 === 0 && w3 === 0 && w4 === 0 && (w5 === 0xffff || w5 === 0)) {
    return isPrivateOrReservedIpv4(wordsToIpv4(w6, w7));
  }

  // NAT64 well-known prefix 64:ff9b::/96
  if (w0 === 0x0064 && w1 === 0xff9b && w2 === 0 && w3 === 0 && w4 === 0 && w5 === 0) {
    return isPrivateOrReservedIpv4(wordsToIpv4(w6, w7));
  }

  // Discard prefix 100::/64
  if (w0 === 0x0100 && w1 === 0 && w2 === 0 && w3 === 0) return true;

  // Documentation 2001:db8::/32
  if (w0 === 0x2001 && w1 === 0x0db8) return true;

  // 6to4 2002::/16 — check embedded IPv4 in w1:w2
  if (w0 === 0x2002) {
    return isPrivateOrReservedIpv4(wordsToIpv4(w1, w2));
  }

  // Unique local addresses fc00::/7
  if ((w0 & 0xfe00) === 0xfc00) return true;

  // Link-local fe80::/10
  if ((w0 & 0xffc0) === 0xfe80) return true;

  // Deprecated site-local fec0::/10
  if ((w0 & 0xffc0) === 0xfec0) return true;

  // Multicast ff00::/8
  if ((w0 & 0xff00) === 0xff00) return true;

  return false;
}

export async function defaultDnsResolver(
  hostname: string,
): Promise<ResolvedAddress[]> {
  const results = await lookup(hostname, { all: true, verbatim: true });
  return results.map((entry) => ({
    address: entry.address,
    family: entry.family === 6 ? 6 : 4,
  }));
}

/**
 * Full server-side SSRF validation: syntax check + DNS resolution + IP safety check.
 * Fails closed when DNS lookup fails or returns no addresses.
 */
export async function assertSafePublicUrl(
  rawUrl: string,
  resolver: DnsResolver = defaultDnsResolver,
): Promise<{ url: URL; normalizedUrl: string; resolvedAddresses: ResolvedAddress[] }> {
  const url = parseAndValidateUrlSyntax(rawUrl);
  const hostname = normalizeHostname(url.hostname);

  const ipVersion = isIP(hostname);
  if (ipVersion === 4) {
    return {
      url,
      normalizedUrl: normalizeAuditUrl(url),
      resolvedAddresses: [{ address: hostname, family: 4 }],
    };
  }
  if (ipVersion === 6) {
    return {
      url,
      normalizedUrl: normalizeAuditUrl(url),
      resolvedAddresses: [{ address: hostname, family: 6 }],
    };
  }

  let addresses: ResolvedAddress[];
  try {
    addresses = await resolver(hostname);
  } catch {
    throw new UnsafeUrlError(
      "Could not resolve website hostname. Destination safety could not be verified.",
      "DNS_LOOKUP_FAILED",
    );
  }

  if (!addresses || addresses.length === 0) {
    throw new UnsafeUrlError(
      "Website hostname did not resolve to any IP address.",
      "NO_DNS_RECORDS",
    );
  }

  for (const record of addresses) {
    const blocked =
      record.family === 6 || isIP(record.address) === 6
        ? isPrivateOrReservedIpv6(record.address)
        : isPrivateOrReservedIpv4(record.address);
    if (blocked) {
      throw new UnsafeUrlError(
        "Website resolves to a private, loopback, or restricted IP address.",
        "RESOLVED_PRIVATE_IP",
      );
    }
  }

  return {
    url,
    normalizedUrl: normalizeAuditUrl(url),
    resolvedAddresses: addresses,
  };
}

export function normalizeAuditUrl(url: URL): string {
  const copy = new URL(url.toString());
  copy.hostname = copy.hostname.toLowerCase();
  copy.hash = "";
  if (
    (copy.protocol === "https:" && copy.port === "443") ||
    (copy.protocol === "http:" && copy.port === "80")
  ) {
    copy.port = "";
  }
  return copy.toString();
}

export interface RedirectValidationOptions {
  maxRedirects?: number;
  resolver?: DnsResolver;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Performs a server-side HEAD/GET redirect preflight using `redirect: "manual"`
 * so every intermediate hop is validated against SSRF rules before navigation.
 * Fails closed only if a redirect points to an unsafe destination; tolerates
 * servers that block HEAD/bots (returning 403/405/timeout) since the cloud browser
 * still enforces `assertSafePublicUrl` on every request via CDP interception.
 */
export async function validateRedirectSafety(
  initialUrl: string,
  options: RedirectValidationOptions = {},
): Promise<{ finalUrl: string; hops: string[] }> {
  const maxRedirects = options.maxRedirects ?? 5;
  const resolver = options.resolver ?? defaultDnsResolver;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 6000;

  let current = (await assertSafePublicUrl(initialUrl, resolver)).normalizedUrl;
  const hops: string[] = [current];

  for (let i = 0; i < maxRedirects; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await fetchImpl(current, {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "IntentFrame-SafetyCheck/1.0",
        },
      });
    } catch {
      // Network/HEAD failures may occur on bot-protected sites; the remote browser
      // enforces per-request interception for all actual navigations and redirects.
      return { finalUrl: current, hops };
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        return { finalUrl: current, hops };
      }
      let nextUrl: string;
      try {
        nextUrl = new URL(location, current).toString();
      } catch {
        throw new UnsafeUrlError(
          "Website returned an invalid redirect location.",
          "INVALID_REDIRECT",
        );
      }

      const checked = await assertSafePublicUrl(nextUrl, resolver);
      current = checked.normalizedUrl;
      if (hops.includes(current)) {
        throw new UnsafeUrlError(
          "Website contains a redirect loop.",
          "REDIRECT_LOOP",
        );
      }
      hops.push(current);
      continue;
    }

    return { finalUrl: current, hops };
  }

  throw new UnsafeUrlError(
    `Website exceeded the maximum of ${maxRedirects} redirects.`,
    "TOO_MANY_REDIRECTS",
  );
}
