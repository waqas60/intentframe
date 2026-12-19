import { randomBytes } from "node:crypto";
import { after, NextResponse } from "next/server";
import { runAuditPipeline } from "@/lib/audit-runner";
import { ConvexBackendError, createAuditInConvex } from "@/lib/convex-internal";
import { hasVisionModelCredentials } from "@/lib/mastra-audit";
import {
  getScreenshotProvider,
  hasScreenshotProviderCredentials,
} from "@/lib/screenshot-provider";
import { startAuditRequestSchema } from "@/lib/schemas";
import {
  parseAndValidateUrlSyntax,
  UnsafeUrlError,
  validateRedirectSafety,
} from "@/lib/url-security";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = startAuditRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid audit request." },
      { status: 400 },
    );
  }

  const { url, goal, siteId, siteToken, previousAuditId } = parsed.data;

  // Reject clearly unsafe URLs immediately even before checking credentials.
  try {
    parseAndValidateUrlSyntax(url);
  } catch (error) {
    if (error instanceof UnsafeUrlError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Invalid website URL." },
      { status: 400 },
    );
  }

  // Fail fast with clear setup feedback when required server credentials are missing.
  const provider = getScreenshotProvider();
  const providerCreds = hasScreenshotProviderCredentials(provider);
  const missing: string[] = [];
  if (!providerCreds.ok) {
    missing.push(providerCreds.missingEnvVar);
  }
  if (!hasVisionModelCredentials()) {
    missing.push("GOOGLE_GENERATIVE_AI_API_KEY");
  }
  if (!process.env.INTENTFRAME_INTERNAL_SECRET?.trim()) {
    missing.push("INTENTFRAME_INTERNAL_SECRET");
  }
  if (missing.length > 0) {
    return NextResponse.json(
      {
        error: `Live audits require server environment variables that are not configured yet: ${missing.join(", ")}.`,
        code: "MISSING_CREDENTIALS",
        missing,
      },
      { status: 503 },
    );
  }

  // Server-side SSRF validation + redirect preflight before creating an audit session.
  let safeUrl: string;
  try {
    const result = await validateRedirectSafety(url);
    safeUrl = result.finalUrl;
  } catch (error) {
    if (error instanceof UnsafeUrlError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Could not verify website safety." },
      { status: 400 },
    );
  }

  const accessToken =
    siteId && siteToken ? siteToken : randomBytes(24).toString("hex");

  let created: {
    siteId: string;
    auditId: string;
    accessToken: string;
    previousAuditId: string | null;
  };
  try {
    created = await createAuditInConvex({
      url: safeUrl,
      goal,
      accessToken,
      siteId,
      previousAuditId,
    });
  } catch (error) {
    if (error instanceof ConvexBackendError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Could not create audit record in Convex." },
      { status: 500 },
    );
  }

  // Run the remote browser capture + Mastra vision workflow asynchronously after responding.
  after(async () => {
    await runAuditPipeline({
      auditId: created.auditId,
      url: safeUrl,
      goal,
    });
  });

  return NextResponse.json(
    {
      siteId: created.siteId,
      auditId: created.auditId,
      accessToken: created.accessToken,
      previousAuditId: created.previousAuditId,
      normalizedUrl: safeUrl,
    },
    { status: 202 },
  );
}
