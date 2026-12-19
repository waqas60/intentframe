export const AUDIT_STATUSES = [
  "preparing",
  "opening_browser",
  "capturing_desktop",
  "capturing_mobile",
  "analyzing",
  "generating_findings",
  "completed",
  "failed",
] as const;

export type AuditStatus = (typeof AUDIT_STATUSES)[number];

export type ScreenshotProvider = "firecrawl" | "anchor";

export const ACTIVE_AUDIT_STEPS: ReadonlyArray<{
  status: Exclude<AuditStatus, "failed">;
  label: string;
  description: string;
}> = [
  {
    status: "preparing",
    label: "Preparing website",
    description: "Validating the public URL, DNS records, and audit record.",
  },
  {
    status: "opening_browser",
    label: "Starting screenshot capture",
    description: "Preparing a fresh remote browser capture request.",
  },
  {
    status: "capturing_desktop",
    label: "Capturing desktop screenshot",
    description: "Rendering the page at 1440 × 900 PNG and storing it in Convex.",
  },
  {
    status: "capturing_mobile",
    label: "Capturing mobile screenshot",
    description: "Rendering the page at 390 × 844 PNG and storing it in Convex.",
  },
  {
    status: "analyzing",
    label: "Analysing screenshots",
    description: "Inspecting both captures with Mastra and the vision model.",
  },
  {
    status: "generating_findings",
    label: "Generating findings",
    description: "Validating structured usability findings and comparing against prior audits.",
  },
  {
    status: "completed",
    label: "Audit completed",
    description: "Screenshots and findings are saved and ready to inspect.",
  },
];

export const FINDING_CATEGORIES = [
  "clarity",
  "call_to_action",
  "visual_hierarchy",
  "navigation",
  "mobile_layout",
  "trust_signals",
  "readability",
  "content_density",
] as const;

export type FindingCategory = (typeof FINDING_CATEGORIES)[number];

export const FINDING_SEVERITIES = ["high", "medium", "low"] as const;
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

export const FINDING_VIEWPORTS = ["desktop", "mobile", "both"] as const;
export type FindingViewport = (typeof FINDING_VIEWPORTS)[number];

export const FINDING_CONFIDENCES = ["high", "medium", "low"] as const;
export type FindingConfidence = (typeof FINDING_CONFIDENCES)[number];

export const CATEGORY_LABELS: Record<FindingCategory, string> = {
  clarity: "Clarity",
  call_to_action: "Call to action",
  visual_hierarchy: "Visual hierarchy",
  navigation: "Navigation",
  mobile_layout: "Mobile layout",
  trust_signals: "Trust signals",
  readability: "Readability",
  content_density: "Content density",
};

export const VIEWPORT_DIMENSIONS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
} as const;

export const MAX_FINDINGS_PER_AUDIT = 5;
export const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024; // 10 MiB

export type ComparisonOutcome =
  | "still_detected"
  | "no_longer_detected"
  | "newly_detected";

export interface CaptureMeta {
  width: number;
  height: number;
  byteSize: number;
  contentType: string;
}

export interface ComparisonSummary {
  stillDetected: number;
  noLongerDetected: number;
  newlyDetected: number;
  confirmedFixed: number;
}
