import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery } from "./_generated/server";
import {
  auditStatusValidator,
  captureMetaValidator,
  comparisonEntryValidator,
  comparisonSummaryValidator,
  findingInputValidator,
  screenshotProviderValidator,
} from "./validators";

const IN_PROGRESS_STATUSES = new Set<Doc<"audits">["status"]>([
  "preparing",
  "opening_browser",
  "capturing_desktop",
  "capturing_mobile",
  "analyzing",
  "generating_findings",
]);

const MAX_ACTIVE_AUDIT_AGE_MS = 5 * 60 * 1000;

export const createAuditRun = internalMutation({
  args: {
    url: v.string(),
    goal: v.string(),
    accessToken: v.string(),
    siteId: v.optional(v.id("sites")),
    previousAuditId: v.optional(v.id("audits")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    let site: Doc<"sites"> | null = null;

    if (args.siteId) {
      const existing = await ctx.db.get("sites", args.siteId);
      if (!existing || existing.accessToken !== args.accessToken) {
        throw new ConvexError("Site not found or access token mismatch.");
      }
      site = existing;
    }

    if (site) {
      // Prevent duplicate concurrent audits for the same site unless stale (> 5 min).
      const recentAudits = await ctx.db
        .query("audits")
        .withIndex("by_site_started", (q) => q.eq("siteId", site._id))
        .order("desc")
        .take(5);

      const running = recentAudits.find(
        (audit) =>
          IN_PROGRESS_STATUSES.has(audit.status) &&
          now - audit.updatedAt < MAX_ACTIVE_AUDIT_AGE_MS,
      );
      if (running) {
        throw new ConvexError("AUDIT_IN_PROGRESS");
      }
    }

    let siteId: Id<"sites">;
    let effectiveToken: string;

    if (site) {
      siteId = site._id;
      effectiveToken = site.accessToken;
      if (site.goal !== args.goal || site.url !== args.url) {
        await ctx.db.patch("sites", site._id, {
          url: args.url,
          goal: args.goal,
        });
      }
    } else {
      effectiveToken = args.accessToken;
      siteId = await ctx.db.insert("sites", {
        url: args.url,
        goal: args.goal,
        accessToken: effectiveToken,
        createdAt: now,
      });
    }

    let previousAuditId: Id<"audits"> | undefined = args.previousAuditId;
    if (previousAuditId) {
      const prevAudit = await ctx.db.get("audits", previousAuditId);
      if (
        !prevAudit ||
        prevAudit.siteId !== siteId ||
        prevAudit.status !== "completed"
      ) {
        previousAuditId = undefined;
      }
    } else if (site) {
      // Default to the latest completed audit for this site
      const recent = await ctx.db
        .query("audits")
        .withIndex("by_site_started", (q) => q.eq("siteId", siteId))
        .order("desc")
        .take(10);
      const latestCompleted = recent.find((a) => a.status === "completed");
      if (latestCompleted) {
        previousAuditId = latestCompleted._id;
      }
    }

    const auditId = await ctx.db.insert("audits", {
      siteId,
      accessToken: effectiveToken,
      url: args.url,
      goal: args.goal,
      status: "preparing",
      startedAt: now,
      updatedAt: now,
      previousAuditId,
      anchorSessionCleanedUp: false,
    });

    await ctx.db.patch("sites", siteId, {
      latestAuditId: auditId,
    });

    return {
      siteId,
      auditId,
      accessToken: effectiveToken,
      previousAuditId: previousAuditId ?? null,
    };
  },
});

export const updateAuditStatus = internalMutation({
  args: {
    auditId: v.id("audits"),
    status: auditStatusValidator,
    captureProvider: v.optional(screenshotProviderValidator),
    anchorSessionId: v.optional(v.string()),
    anchorSessionCleanedUp: v.optional(v.boolean()),
    desktopStorageId: v.optional(v.id("_storage")),
    mobileStorageId: v.optional(v.id("_storage")),
    desktopMeta: v.optional(captureMetaValidator),
    mobileMeta: v.optional(captureMetaValidator),
    errorMessage: v.optional(v.string()),
    errorCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const audit = await ctx.db.get("audits", args.auditId);
    if (!audit) {
      throw new ConvexError("Audit not found.");
    }

    const patch: Partial<Doc<"audits">> = {
      status: args.status,
      updatedAt: Date.now(),
    };

    if (args.captureProvider !== undefined) {
      patch.captureProvider = args.captureProvider;
    }
    if (args.anchorSessionId !== undefined) {
      patch.anchorSessionId = args.anchorSessionId;
    }
    if (args.anchorSessionCleanedUp !== undefined) {
      patch.anchorSessionCleanedUp = args.anchorSessionCleanedUp;
    }
    if (args.desktopStorageId !== undefined) {
      patch.desktopStorageId = args.desktopStorageId;
    }
    if (args.mobileStorageId !== undefined) {
      patch.mobileStorageId = args.mobileStorageId;
    }
    if (args.desktopMeta !== undefined) {
      patch.desktopMeta = args.desktopMeta;
    }
    if (args.mobileMeta !== undefined) {
      patch.mobileMeta = args.mobileMeta;
    }
    if (args.errorMessage !== undefined) {
      patch.errorMessage = args.errorMessage;
    }
    if (args.errorCode !== undefined) {
      patch.errorCode = args.errorCode;
    }
    if (args.status === "failed" || args.status === "completed") {
      patch.completedAt = Date.now();
    }

    await ctx.db.patch("audits", args.auditId, patch);
  },
});

export const getPreviousFindingsForComparison = internalQuery({
  args: {
    auditId: v.id("audits"),
  },
  handler: async (ctx, args) => {
    const audit = await ctx.db.get("audits", args.auditId);
    if (!audit || !audit.previousAuditId) {
      return { previousAuditId: null, findings: [] };
    }

    const findings = await ctx.db
      .query("findings")
      .withIndex("by_audit_order", (q) =>
        q.eq("auditId", audit.previousAuditId!),
      )
      .take(10);

    return {
      previousAuditId: audit.previousAuditId,
      findings: findings.map((f) => ({
        id: f._id,
        category: f.category,
        viewport: f.viewport,
        title: f.title,
        fingerprint: f.fingerprint,
      })),
    };
  },
});

export const finalizeAuditResults = internalMutation({
  args: {
    auditId: v.id("audits"),
    analysisSummary: v.string(),
    modelUsed: v.string(),
    findings: v.array(findingInputValidator),
    comparisons: v.array(comparisonEntryValidator),
    comparisonSummary: v.optional(comparisonSummaryValidator),
    captureProvider: v.optional(screenshotProviderValidator),
    anchorSessionCleanedUp: v.boolean(),
  },
  handler: async (ctx, args) => {
    const audit = await ctx.db.get("audits", args.auditId);
    if (!audit) {
      throw new ConvexError("Audit not found.");
    }

    const now = Date.now();
    const insertedFindingIds: Id<"findings">[] = [];

    for (const item of args.findings.slice(0, 5)) {
      const storageId =
        item.screenshotStorageId ??
        (item.viewport === "mobile"
          ? audit.mobileStorageId
          : audit.desktopStorageId);

      const findingId = await ctx.db.insert("findings", {
        auditId: audit._id,
        siteId: audit.siteId,
        category: item.category,
        severity: item.severity,
        title: item.title,
        description: item.description,
        goalImpact: item.goalImpact,
        recommendation: item.recommendation,
        viewport: item.viewport,
        evidenceDescription: item.evidenceDescription,
        confidence: item.confidence,
        screenshotStorageId: storageId,
        fingerprint: item.fingerprint,
        orderIndex: item.orderIndex,
        createdAt: now,
      });
      insertedFindingIds.push(findingId);
    }

    if (audit.previousAuditId && args.comparisons.length > 0) {
      for (const comp of args.comparisons) {
        const currentFindingId =
          comp.currentFindingIndex !== undefined
            ? insertedFindingIds[comp.currentFindingIndex]
            : undefined;

        await ctx.db.insert("findingComparisons", {
          auditId: audit._id,
          previousAuditId: audit.previousAuditId,
          outcome: comp.outcome,
          currentFindingId,
          previousFindingId: comp.previousFindingId,
          createdAt: now,
        });
      }
    }

    await ctx.db.patch("audits", audit._id, {
      status: "completed",
      completedAt: now,
      updatedAt: now,
      analysisSummary: args.analysisSummary,
      modelUsed: args.modelUsed,
      findingCount: insertedFindingIds.length,
      comparisonSummary: args.comparisonSummary,
      captureProvider: args.captureProvider,
      anchorSessionCleanedUp: args.anchorSessionCleanedUp,
    });

    await ctx.db.patch("sites", audit.siteId, {
      latestAuditId: audit._id,
    });

    return {
      auditId: audit._id,
      findingCount: insertedFindingIds.length,
    };
  },
});
