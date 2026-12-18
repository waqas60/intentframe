import { z } from "zod";
import {
  FINDING_CATEGORIES,
  FINDING_CONFIDENCES,
  FINDING_SEVERITIES,
  FINDING_VIEWPORTS,
  MAX_FINDINGS_PER_AUDIT,
} from "./audit-types";

export const startAuditRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Please enter a website URL.")
    .max(2048, "URL is too long."),
  goal: z
    .string()
    .trim()
    .min(8, "Describe the visitor goal in at least 8 characters.")
    .max(500, "Keep the visitor goal under 500 characters."),
  siteId: z.string().optional(),
  siteToken: z.string().optional(),
  previousAuditId: z.string().optional(),
});

export type StartAuditRequest = z.infer<typeof startAuditRequestSchema>;

export const findingOutputSchema = z.object({
  category: z.enum(FINDING_CATEGORIES),
  severity: z.enum(FINDING_SEVERITIES),
  title: z
    .string()
    .trim()
    .min(5)
    .max(120)
    .describe("Short, concrete usability problem visible in the screenshot."),
  description: z
    .string()
    .trim()
    .min(15)
    .max(600)
    .describe(
      "What is visibly wrong on the page. Separate observed visual evidence from assumptions.",
    ),
  goalImpact: z
    .string()
    .trim()
    .min(10)
    .max(400)
    .describe(
      "Why this visible issue makes it harder for a first-time visitor to complete the stated goal.",
    ),
  recommendation: z
    .string()
    .trim()
    .min(10)
    .max(500)
    .describe("A practical, specific visual or copy improvement to try."),
  viewport: z.enum(FINDING_VIEWPORTS),
  evidenceDescription: z
    .string()
    .trim()
    .min(10)
    .max(350)
    .describe(
      "Exact visual region or element visible in the desktop or mobile screenshot supporting this finding.",
    ),
  confidence: z.enum(FINDING_CONFIDENCES),
});

export type StructuredFinding = z.infer<typeof findingOutputSchema>;

export const auditAnalysisOutputSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(15)
    .max(500)
    .describe(
      "Brief factual summary of what a first-time visitor visibly sees relative to the stated goal. Do not claim conversion rates or accessibility compliance.",
    ),
  findings: z
    .array(findingOutputSchema)
    .max(MAX_FINDINGS_PER_AUDIT)
    .describe(
      "Up to five meaningful, screenshot-backed visual usability issues. Return fewer than five (or zero) if fewer real issues are clearly visible.",
    ),
});

export type AuditAnalysisOutput = z.infer<typeof auditAnalysisOutputSchema>;
