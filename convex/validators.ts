import { v } from "convex/values";

export const auditStatusValidator = v.union(
  v.literal("preparing"),
  v.literal("opening_browser"),
  v.literal("capturing_desktop"),
  v.literal("capturing_mobile"),
  v.literal("analyzing"),
  v.literal("generating_findings"),
  v.literal("completed"),
  v.literal("failed"),
);

export const screenshotProviderValidator = v.union(
  v.literal("firecrawl"),
  v.literal("anchor"),
);

export const findingCategoryValidator = v.union(
  v.literal("clarity"),
  v.literal("call_to_action"),
  v.literal("visual_hierarchy"),
  v.literal("navigation"),
  v.literal("mobile_layout"),
  v.literal("trust_signals"),
  v.literal("readability"),
  v.literal("content_density"),
);

export const findingSeverityValidator = v.union(
  v.literal("high"),
  v.literal("medium"),
  v.literal("low"),
);

export const findingViewportValidator = v.union(
  v.literal("desktop"),
  v.literal("mobile"),
  v.literal("both"),
);

export const findingConfidenceValidator = v.union(
  v.literal("high"),
  v.literal("medium"),
  v.literal("low"),
);

export const comparisonOutcomeValidator = v.union(
  v.literal("still_detected"),
  v.literal("no_longer_detected"),
  v.literal("newly_detected"),
);

export const captureMetaValidator = v.object({
  width: v.number(),
  height: v.number(),
  byteSize: v.number(),
  contentType: v.string(),
});

export const comparisonSummaryValidator = v.object({
  stillDetected: v.number(),
  noLongerDetected: v.number(),
  newlyDetected: v.number(),
});

export const findingInputValidator = v.object({
  category: findingCategoryValidator,
  severity: findingSeverityValidator,
  title: v.string(),
  description: v.string(),
  goalImpact: v.string(),
  recommendation: v.string(),
  viewport: findingViewportValidator,
  evidenceDescription: v.string(),
  confidence: findingConfidenceValidator,
  fingerprint: v.string(),
  orderIndex: v.number(),
  screenshotStorageId: v.optional(v.id("_storage")),
});

export const comparisonEntryValidator = v.object({
  outcome: comparisonOutcomeValidator,
  currentFindingIndex: v.optional(v.number()),
  previousFindingId: v.optional(v.id("findings")),
});
