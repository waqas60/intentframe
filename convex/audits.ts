import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";

async function enrichFindingsWithUrls(
  ctx: QueryCtx,
  siteId: Id<"sites">,
  findings: readonly Doc<"findings">[],
) {
  const resolutions = await ctx.db
    .query("findingResolutions")
    .withIndex("by_site", (q) => q.eq("siteId", siteId))
    .take(200);

  const resolutionByFinding = new Map<string, Doc<"findingResolutions">>();
  for (const res of resolutions) {
    const existing = resolutionByFinding.get(res.findingId);
    if (!existing || res.confirmedAt > existing.confirmedAt) {
      resolutionByFinding.set(res.findingId, res);
    }
  }

  return Promise.all(
    findings.map(async (finding) => {
      const screenshotUrl = finding.screenshotStorageId
        ? await ctx.storage.getUrl(finding.screenshotStorageId)
        : null;
      const resolution = resolutionByFinding.get(finding._id);
      return {
        ...finding,
        screenshotUrl,
        confirmedFixedAt: resolution?.confirmedAt ?? null,
        confirmedFixedNote: resolution?.note ?? null,
      };
    }),
  );
}

export const getAuditReport = query({
  args: {
    auditId: v.id("audits"),
    accessToken: v.string(),
  },
  handler: async (ctx, args) => {
    const audit = await ctx.db.get("audits", args.auditId);
    if (!audit || audit.accessToken !== args.accessToken) {
      return null;
    }

    const site = await ctx.db.get("sites", audit.siteId);
    if (!site || site.accessToken !== args.accessToken) {
      return null;
    }

    const [desktopUrl, mobileUrl, rawFindings, rawComparisons, previousAudit] =
      await Promise.all([
        audit.desktopStorageId
          ? ctx.storage.getUrl(audit.desktopStorageId)
          : Promise.resolve(null),
        audit.mobileStorageId
          ? ctx.storage.getUrl(audit.mobileStorageId)
          : Promise.resolve(null),
        ctx.db
          .query("findings")
          .withIndex("by_audit_order", (q) => q.eq("auditId", audit._id))
          .take(10),
        ctx.db
          .query("findingComparisons")
          .withIndex("by_audit", (q) => q.eq("auditId", audit._id))
          .take(50),
        audit.previousAuditId
          ? ctx.db.get("audits", audit.previousAuditId)
          : Promise.resolve(null),
      ]);

    const findings = await enrichFindingsWithUrls(ctx, site._id, rawFindings);

    const outcomeByCurrentFinding = new Map<
      string,
      {
        outcome: "still_detected" | "no_longer_detected" | "newly_detected";
        previousFindingId: Id<"findings"> | null;
      }
    >();

    const noLongerDetectedPrevIds: Id<"findings">[] = [];
    for (const comp of rawComparisons) {
      if (comp.currentFindingId) {
        outcomeByCurrentFinding.set(comp.currentFindingId, {
          outcome: comp.outcome,
          previousFindingId: comp.previousFindingId ?? null,
        });
      } else if (
        comp.outcome === "no_longer_detected" &&
        comp.previousFindingId
      ) {
        noLongerDetectedPrevIds.push(comp.previousFindingId);
      }
    }

    const previousNoLongerDetectedDocs: Doc<"findings">[] = [];
    for (const prevId of noLongerDetectedPrevIds) {
      const doc = await ctx.db.get("findings", prevId);
      if (doc && doc.siteId === site._id) {
        previousNoLongerDetectedDocs.push(doc);
      }
    }

    const noLongerDetectedFindings = await enrichFindingsWithUrls(
      ctx,
      site._id,
      previousNoLongerDetectedDocs,
    );

    const decoratedFindings = findings.map((f) => {
      const comp = outcomeByCurrentFinding.get(f._id);
      return {
        ...f,
        comparisonOutcome: comp?.outcome ?? null,
        matchedPreviousFindingId: comp?.previousFindingId ?? null,
      };
    });

    const recentAudits = await ctx.db
      .query("audits")
      .withIndex("by_site_started", (q) => q.eq("siteId", site._id))
      .order("desc")
      .take(10);

    return {
      site: {
        _id: site._id,
        url: site.url,
        goal: site.goal,
        createdAt: site.createdAt,
        latestAuditId: site.latestAuditId ?? null,
      },
      audit: {
        _id: audit._id,
        siteId: audit.siteId,
        url: audit.url,
        goal: audit.goal,
        status: audit.status,
        startedAt: audit.startedAt,
        updatedAt: audit.updatedAt,
        completedAt: audit.completedAt ?? null,
        errorMessage: audit.errorMessage ?? null,
        errorCode: audit.errorCode ?? null,
        previousAuditId: audit.previousAuditId ?? null,
        desktopUrl,
        mobileUrl,
        desktopMeta: audit.desktopMeta ?? null,
        mobileMeta: audit.mobileMeta ?? null,
        analysisSummary: audit.analysisSummary ?? null,
        modelUsed: audit.modelUsed ?? null,
        captureProvider: audit.captureProvider ?? null,
        anchorSessionCleanedUp: audit.anchorSessionCleanedUp ?? false,
        findingCount: audit.findingCount ?? decoratedFindings.length,
        comparisonSummary: audit.comparisonSummary ?? null,
      },
      previousAudit: previousAudit
        ? {
            _id: previousAudit._id,
            startedAt: previousAudit.startedAt,
            completedAt: previousAudit.completedAt ?? null,
            findingCount: previousAudit.findingCount ?? 0,
          }
        : null,
      findings: decoratedFindings,
      noLongerDetectedFindings,
      siteAuditCount: recentAudits.length,
    };
  },
});

export const getSiteHistory = query({
  args: {
    siteId: v.id("sites"),
    accessToken: v.string(),
  },
  handler: async (ctx, args) => {
    const site = await ctx.db.get("sites", args.siteId);
    if (!site || site.accessToken !== args.accessToken) {
      return null;
    }

    const audits = await ctx.db
      .query("audits")
      .withIndex("by_site_started", (q) => q.eq("siteId", site._id))
      .order("desc")
      .take(25);

    const enrichedAudits = await Promise.all(
      audits.map(async (audit) => {
        const desktopUrl = audit.desktopStorageId
          ? await ctx.storage.getUrl(audit.desktopStorageId)
          : null;
        return {
          _id: audit._id,
          url: audit.url,
          goal: audit.goal,
          status: audit.status,
          startedAt: audit.startedAt,
          completedAt: audit.completedAt ?? null,
          errorMessage: audit.errorMessage ?? null,
          previousAuditId: audit.previousAuditId ?? null,
          findingCount: audit.findingCount ?? 0,
          comparisonSummary: audit.comparisonSummary ?? null,
          modelUsed: audit.modelUsed ?? null,
          desktopUrl,
        };
      }),
    );

    return {
      site: {
        _id: site._id,
        url: site.url,
        goal: site.goal,
        createdAt: site.createdAt,
        latestAuditId: site.latestAuditId ?? null,
      },
      audits: enrichedAudits,
    };
  },
});

export const getSitesByTokens = query({
  args: {
    entries: v.array(
      v.object({
        siteId: v.id("sites"),
        accessToken: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const results = [];
    for (const entry of args.entries.slice(0, 30)) {
      const site = await ctx.db.get("sites", entry.siteId);
      if (!site || site.accessToken !== entry.accessToken) {
        continue;
      }

      const audits = await ctx.db
        .query("audits")
        .withIndex("by_site_started", (q) => q.eq("siteId", site._id))
        .order("desc")
        .take(20);

      results.push({
        siteId: site._id,
        accessToken: site.accessToken,
        url: site.url,
        goal: site.goal,
        createdAt: site.createdAt,
        auditCount: audits.length,
        latestAudit: audits[0]
          ? {
              _id: audits[0]._id,
              status: audits[0].status,
              startedAt: audits[0].startedAt,
              completedAt: audits[0].completedAt ?? null,
              findingCount: audits[0].findingCount ?? 0,
              comparisonSummary: audits[0].comparisonSummary ?? null,
            }
          : null,
        completedAudits: audits
          .filter((a) => a.status === "completed")
          .slice(0, 10)
          .map((a) => ({
            _id: a._id,
            startedAt: a.startedAt,
            completedAt: a.completedAt ?? null,
            findingCount: a.findingCount ?? 0,
          })),
      });
    }
    return results;
  },
});

export const getFindingsForAuditPair = query({
  args: {
    siteId: v.id("sites"),
    accessToken: v.string(),
    baseAuditId: v.id("audits"),
    targetAuditId: v.id("audits"),
  },
  handler: async (ctx, args) => {
    const site = await ctx.db.get("sites", args.siteId);
    if (!site || site.accessToken !== args.accessToken) {
      return null;
    }

    const [baseAudit, targetAudit] = await Promise.all([
      ctx.db.get("audits", args.baseAuditId),
      ctx.db.get("audits", args.targetAuditId),
    ]);

    if (
      !baseAudit ||
      !targetAudit ||
      baseAudit.siteId !== site._id ||
      targetAudit.siteId !== site._id
    ) {
      return null;
    }

    const [baseRaw, targetRaw] = await Promise.all([
      ctx.db
        .query("findings")
        .withIndex("by_audit_order", (q) => q.eq("auditId", baseAudit._id))
        .take(10),
      ctx.db
        .query("findings")
        .withIndex("by_audit_order", (q) => q.eq("auditId", targetAudit._id))
        .take(10),
    ]);

    const [baseFindings, targetFindings] = await Promise.all([
      enrichFindingsWithUrls(ctx, site._id, baseRaw),
      enrichFindingsWithUrls(ctx, site._id, targetRaw),
    ]);

    return {
      baseAudit: {
        _id: baseAudit._id,
        startedAt: baseAudit.startedAt,
        completedAt: baseAudit.completedAt ?? null,
      },
      targetAudit: {
        _id: targetAudit._id,
        startedAt: targetAudit.startedAt,
        completedAt: targetAudit.completedAt ?? null,
      },
      baseFindings,
      targetFindings,
    };
  },
});

export const confirmFindingFixed = mutation({
  args: {
    findingId: v.id("findings"),
    accessToken: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const finding = await ctx.db.get("findings", args.findingId);
    if (!finding) {
      throw new ConvexError("Finding not found.");
    }
    const site = await ctx.db.get("sites", finding.siteId);
    if (!site || site.accessToken !== args.accessToken) {
      throw new ConvexError("Unauthorized.");
    }

    const existing = await ctx.db
      .query("findingResolutions")
      .withIndex("by_finding", (q) => q.eq("findingId", finding._id))
      .first();

    const trimmedNote = args.note?.trim().slice(0, 300);
    if (existing) {
      await ctx.db.patch("findingResolutions", existing._id, {
        confirmedAt: Date.now(),
        note: trimmedNote,
      });
      return existing._id;
    }

    return ctx.db.insert("findingResolutions", {
      siteId: site._id,
      findingId: finding._id,
      fingerprint: finding.fingerprint,
      confirmedAt: Date.now(),
      note: trimmedNote,
    });
  },
});

export const revokeFindingFixed = mutation({
  args: {
    findingId: v.id("findings"),
    accessToken: v.string(),
  },
  handler: async (ctx, args) => {
    const finding = await ctx.db.get("findings", args.findingId);
    if (!finding) {
      throw new ConvexError("Finding not found.");
    }
    const site = await ctx.db.get("sites", finding.siteId);
    if (!site || site.accessToken !== args.accessToken) {
      throw new ConvexError("Unauthorized.");
    }

    const existing = await ctx.db
      .query("findingResolutions")
      .withIndex("by_finding", (q) => q.eq("findingId", finding._id))
      .take(10);

    for (const row of existing) {
      await ctx.db.delete("findingResolutions", row._id);
    }
  },
});
