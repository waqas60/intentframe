import type {
  FindingCategory,
  FindingConfidence,
  FindingSeverity,
  FindingViewport,
} from "./audit-types";

export interface PreviewFinding {
  id: string;
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  goalImpact: string;
  recommendation: string;
  viewport: FindingViewport;
  evidenceDescription: string;
  confidence: FindingConfidence;
}

/**
 * Clearly labelled illustrative example used ONLY in the landing-page product preview.
 * Real audit pages always load live captures and findings from Convex.
 */
export const SAMPLE_PREVIEW_URL = "https://example-studio.demo";
export const SAMPLE_PREVIEW_GOAL =
  "Understand the product and request a 15-minute walkthrough demo.";

export const SAMPLE_PREVIEW_FINDINGS: readonly PreviewFinding[] = [
  {
    id: "preview-1",
    category: "call_to_action",
    severity: "high",
    title: "Primary demo CTA blends into the hero navigation bar",
    description:
      "In the desktop capture, the 'Book demo' button uses the same outline style and neutral ink as secondary links in the header, while the hero block below contains no primary action button.",
    goalImpact:
      "First-time visitors deciding to request a walkthrough have to scan back to the top bar to find where to click.",
    recommendation:
      "Place one solid primary 'Request a demo' button directly beneath the hero lead sentence and demote 'Documentation' to a quiet text link.",
    viewport: "desktop",
    evidenceDescription:
      "Desktop 1440×900 top-right navigation row and empty space below the hero subheading.",
    confidence: "high",
  },
  {
    id: "preview-2",
    category: "mobile_layout",
    severity: "medium",
    title: "Product headline pushes the core action below the mobile fold",
    description:
      "At 390×844, an announcement banner plus generous top padding push the value statement and call-to-action button close to the bottom edge of the first screen.",
    goalImpact:
      "Visitors arriving on a phone may not immediately recognize the primary step without scrolling first.",
    recommendation:
      "Tighten vertical hero padding on small viewports and collapse or remove the non-essential top banner above the main headline.",
    viewport: "mobile",
    evidenceDescription:
      "Mobile 390×844 upper hero region showing the announcement strip and clipped action area.",
    confidence: "high",
  },
  {
    id: "preview-3",
    category: "clarity",
    severity: "low",
    title: "Hero headline uses abstract positioning without naming the category",
    description:
      "The visible headline focuses on speed and simplicity without stating what kind of software is being offered or who it serves.",
    goalImpact:
      "A visitor cannot quickly judge whether booking a demo is relevant to their team.",
    recommendation:
      "Add a concrete noun phrase directly in the headline or opening sentence so the product category is unmistakable on first glance.",
    viewport: "both",
    evidenceDescription:
      "Opening hero headline and supporting paragraph visible in both desktop and mobile captures.",
    confidence: "medium",
  },
];
