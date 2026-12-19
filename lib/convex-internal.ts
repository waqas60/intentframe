import type {
  AuditStatus,
  CaptureMeta,
  ComparisonOutcome,
  ComparisonSummary,
  FindingCategory,
  FindingConfidence,
  FindingSeverity,
  FindingViewport,
  ScreenshotProvider,
} from "./audit-types";

export class ConvexBackendError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ConvexBackendError";
    this.status = status;
    this.code = code;
  }
}

export function getConvexSiteBaseUrl(): string {
  const explicit = process.env.CONVEX_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const cloudUrl = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  if (cloudUrl && cloudUrl.includes(".convex.cloud")) {
    return cloudUrl.replace(".convex.cloud", ".convex.site").replace(/\/+$/, "");
  }

  throw new ConvexBackendError(
    "Missing CONVEX_SITE_URL or NEXT_PUBLIC_CONVEX_URL for server-to-Convex requests.",
    503,
    "MISSING_CONVEX_CONFIG",
  );
}

function getInternalSecret(): string {
  const secret = process.env.INTENTFRAME_INTERNAL_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new ConvexBackendError(
      "Missing INTENTFRAME_INTERNAL_SECRET (at least 16 characters) in server environment.",
      503,
      "MISSING_INTERNAL_SECRET",
    );
  }
  return secret;
}

async function postInternalJson<T>(
  path: string,
  payload: unknown,
): Promise<T> {
  const baseUrl = getConvexSiteBaseUrl();
  const secret = getInternalSecret();

  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errObj =
      data && typeof data === "object"
        ? (data as { error?: string; code?: string })
        : {};
    throw new ConvexBackendError(
      errObj.error ?? `Convex HTTP action failed (${response.status}).`,
      response.status,
      errObj.code,
    );
  }

  return data as T;
}

export async function createAuditInConvex(input: {
  url: string;
  goal: string;
  accessToken: string;
  siteId?: string;
  previousAuditId?: string;
}): Promise<{
  siteId: string;
  auditId: string;
  accessToken: string;
  previousAuditId: string | null;
}> {
  return postInternalJson("/internal/audits/create", input);
}

export async function updateAuditStatusInConvex(input: {
  auditId: string;
  status: AuditStatus;
  captureProvider?: ScreenshotProvider;
  anchorSessionId?: string;
  anchorSessionCleanedUp?: boolean;
  desktopStorageId?: string;
  mobileStorageId?: string;
  desktopMeta?: CaptureMeta;
  mobileMeta?: CaptureMeta;
  errorMessage?: string;
  errorCode?: string;
}): Promise<void> {
  await postInternalJson("/internal/audits/status", input);
}

export async function getPreviousFindingsFromConvex(auditId: string): Promise<{
  previousAuditId: string | null;
  findings: Array<{
    id: string;
    category: FindingCategory;
    viewport: FindingViewport;
    title: string;
    fingerprint: string;
  }>;
}> {
  return postInternalJson("/internal/audits/previous-findings", { auditId });
}

export async function uploadScreenshotToConvex(
  pngBuffer: Buffer,
): Promise<{ storageId: string; byteSize: number }> {
  const baseUrl = getConvexSiteBaseUrl();
  const secret = getInternalSecret();

  const bodyBytes = new Uint8Array(pngBuffer);
  const response = await fetch(`${baseUrl}/internal/storage/upload`, {
    method: "POST",
    headers: {
      "content-type": "image/png",
      "content-length": String(bodyBytes.byteLength),
      authorization: `Bearer ${secret}`,
    },
    body: bodyBytes,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Screenshot upload failed (${response.status}).`;
    try {
      const errData = (await response.json()) as { error?: string };
      if (errData.error) message = errData.error;
    } catch {
      // ignore
    }
    throw new ConvexBackendError(message, response.status, "UPLOAD_FAILED");
  }

  return (await response.json()) as { storageId: string; byteSize: number };
}

export interface FinalizeFindingPayload {
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  goalImpact: string;
  recommendation: string;
  viewport: FindingViewport;
  evidenceDescription: string;
  confidence: FindingConfidence;
  fingerprint: string;
  orderIndex: number;
  screenshotStorageId?: string;
}

export async function finalizeAuditInConvex(input: {
  auditId: string;
  analysisSummary: string;
  modelUsed: string;
  findings: FinalizeFindingPayload[];
  comparisons: Array<{
    outcome: ComparisonOutcome;
    currentFindingIndex?: number;
    previousFindingId?: string;
  }>;
  comparisonSummary?: Omit<ComparisonSummary, "confirmedFixed">;
  captureProvider?: ScreenshotProvider;
  anchorSessionCleanedUp: boolean;
}): Promise<{ auditId: string; findingCount: number }> {
  return postInternalJson("/internal/audits/finalize", input);
}
