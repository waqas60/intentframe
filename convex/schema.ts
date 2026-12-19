import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  auditStatusValidator,
  captureMetaValidator,
  comparisonOutcomeValidator,
  comparisonSummaryValidator,
  findingCategoryValidator,
  findingConfidenceValidator,
  findingSeverityValidator,
  findingViewportValidator,
  screenshotProviderValidator,
} from "./validators";

export default defineSchema({
  sites: defineTable({
    url: v.string(),
    goal: v.string(),
    accessToken: v.string(),
    createdAt: v.number(),
    latestAuditId: v.optional(v.id("audits")),
  })
    .index("by_access_token", ["accessToken"])
    .index("by_url", ["url"]),

  audits: defineTable({
    siteId: v.id("sites"),
    accessToken: v.string(),
    url: v.string(),
    goal: v.string(),
    status: auditStatusValidator,
    startedAt: v.number(),
    updatedAt: v.number(),
    completedAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
    errorCode: v.optional(v.string()),
    previousAuditId: v.optional(v.id("audits")),
    desktopStorageId: v.optional(v.id("_storage")),
    mobileStorageId: v.optional(v.id("_storage")),
    desktopMeta: v.optional(captureMetaValidator),
    mobileMeta: v.optional(captureMetaValidator),
    analysisSummary: v.optional(v.string()),
    modelUsed: v.optional(v.string()),
    captureProvider: v.optional(screenshotProviderValidator),
    anchorSessionId: v.optional(v.string()),
    anchorSessionCleanedUp: v.optional(v.boolean()),
    findingCount: v.optional(v.number()),
    comparisonSummary: v.optional(comparisonSummaryValidator),
  })
    .index("by_site_started", ["siteId", "startedAt"])
    .index("by_status", ["status"]),

  // Findings are intentionally immutable after insert for historical comparison.
  findings: defineTable({
    auditId: v.id("audits"),
    siteId: v.id("sites"),
    category: findingCategoryValidator,
    severity: findingSeverityValidator,
    title: v.string(),
    description: v.string(),
    goalImpact: v.string(),
    recommendation: v.string(),
    viewport: findingViewportValidator,
    evidenceDescription: v.string(),
    confidence: findingConfidenceValidator,
    screenshotStorageId: v.optional(v.id("_storage")),
    fingerprint: v.string(),
    orderIndex: v.number(),
    createdAt: v.number(),
  })
    .index("by_audit_order", ["auditId", "orderIndex"])
    .index("by_site_created", ["siteId", "createdAt"]),

  // Stores deterministic matches between a new audit's findings and the previous audit.
  findingComparisons: defineTable({
    auditId: v.id("audits"),
    previousAuditId: v.id("audits"),
    outcome: comparisonOutcomeValidator,
    currentFindingId: v.optional(v.id("findings")),
    previousFindingId: v.optional(v.id("findings")),
    createdAt: v.number(),
  })
    .index("by_audit", ["auditId"])
    .index("by_previous_audit", ["previousAuditId"]),

  // Stores manual user confirmations so original findings stay immutable.
  findingResolutions: defineTable({
    siteId: v.id("sites"),
    findingId: v.id("findings"),
    fingerprint: v.string(),
    confirmedAt: v.number(),
    note: v.optional(v.string()),
  })
    .index("by_finding", ["findingId"])
    .index("by_site", ["siteId"]),
});
