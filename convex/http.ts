import { httpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { httpAction } from "./_generated/server";
import type { FunctionArgs } from "convex/server";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function authorizeInternalRequest(request: Request): Response | null {
  const configuredSecret = process.env.INTENTFRAME_INTERNAL_SECRET;
  if (!configuredSecret || configuredSecret.length < 16) {
    return jsonResponse(
      { error: "INTENTFRAME_INTERNAL_SECRET is not configured on Convex." },
      503,
    );
  }
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${configuredSecret}`;
  if (!timingSafeEqualString(authHeader, expected)) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  return null;
}

const http = httpRouter();

http.route({
  path: "/internal/audits/create",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = authorizeInternalRequest(request);
    if (authError) return authError;

    let body: {
      url?: string;
      goal?: string;
      accessToken?: string;
      siteId?: string;
      previousAuditId?: string;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400);
    }

    if (!body.url || !body.goal || !body.accessToken) {
      return jsonResponse(
        { error: "url, goal, and accessToken are required." },
        400,
      );
    }

    try {
      const result = await ctx.runMutation(internal.internal.createAuditRun, {
        url: body.url,
        goal: body.goal,
        accessToken: body.accessToken,
        siteId: body.siteId as Id<"sites"> | undefined,
        previousAuditId: body.previousAuditId as Id<"audits"> | undefined,
      });
      return jsonResponse(result, 201);
    } catch (error) {
      if (error instanceof ConvexError) {
        const message = String(error.data);
        if (message === "AUDIT_IN_PROGRESS") {
          return jsonResponse(
            {
              error: "An audit for this site is already running.",
              code: "AUDIT_IN_PROGRESS",
            },
            409,
          );
        }
        return jsonResponse({ error: message }, 400);
      }
      return jsonResponse({ error: "Could not create audit record." }, 500);
    }
  }),
});

http.route({
  path: "/internal/audits/status",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = authorizeInternalRequest(request);
    if (authError) return authError;

    const body = (await request.json()) as FunctionArgs<
      typeof internal.internal.updateAuditStatus
    >;
    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Invalid payload." }, 400);
    }

    await ctx.runMutation(internal.internal.updateAuditStatus, body);
    return jsonResponse({ ok: true });
  }),
});

http.route({
  path: "/internal/audits/previous-findings",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = authorizeInternalRequest(request);
    if (authError) return authError;

    const body = (await request.json()) as { auditId?: string };
    if (!body.auditId) {
      return jsonResponse({ error: "auditId is required." }, 400);
    }

    const result = await ctx.runQuery(
      internal.internal.getPreviousFindingsForComparison,
      { auditId: body.auditId as Id<"audits"> },
    );
    return jsonResponse(result);
  }),
});

http.route({
  path: "/internal/audits/finalize",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = authorizeInternalRequest(request);
    if (authError) return authError;

    const body = (await request.json()) as FunctionArgs<
      typeof internal.internal.finalizeAuditResults
    >;
    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Invalid payload." }, 400);
    }

    const result = await ctx.runMutation(
      internal.internal.finalizeAuditResults,
      body,
    );
    return jsonResponse(result);
  }),
});

http.route({
  path: "/internal/storage/upload",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = authorizeInternalRequest(request);
    if (authError) return authError;

    const contentType = request.headers.get("content-type") ?? "image/png";
    if (!contentType.startsWith("image/png")) {
      return jsonResponse({ error: "Only PNG screenshots are accepted." }, 415);
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (declaredLength > MAX_UPLOAD_BYTES) {
      return jsonResponse({ error: "Screenshot exceeds 10 MiB limit." }, 413);
    }

    const arrayBuffer = await request.arrayBuffer();
    if (
      arrayBuffer.byteLength === 0 ||
      arrayBuffer.byteLength > MAX_UPLOAD_BYTES
    ) {
      return jsonResponse(
        { error: "Screenshot size is invalid or exceeds 10 MiB." },
        400,
      );
    }

    const blob = new Blob([arrayBuffer], { type: "image/png" });
    const storageId = await ctx.storage.store(blob);
    return jsonResponse({ storageId, byteSize: arrayBuffer.byteLength }, 201);
  }),
});

export default http;
