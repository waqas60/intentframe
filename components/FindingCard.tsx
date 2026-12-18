"use client";

import {
  Check,
  Eye,
  Monitor,
  Smartphone,
  Undo2,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type ComparisonOutcome,
  type FindingCategory,
  type FindingConfidence,
  type FindingSeverity,
  type FindingViewport,
} from "@/lib/audit-types";

export interface FindingCardData {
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
  comparisonOutcome?: ComparisonOutcome | null;
  confirmedFixedAt?: number | null;
}

interface FindingCardProps {
  finding: FindingCardData;
  index: number;
  onViewScreenshot?: (viewport: FindingViewport) => void;
  onToggleConfirmFixed?: (findingId: string, currentlyConfirmed: boolean) => void;
  isUpdatingFixed?: boolean;
  muted?: boolean;
}

const SEVERITY_STYLES: Record<
  FindingSeverity,
  { dot: string; label: string; text: string }
> = {
  high: {
    dot: "bg-[#B42318]",
    label: "High",
    text: "text-[#912018]",
  },
  medium: {
    dot: "bg-[#B54708]",
    label: "Medium",
    text: "text-[#93370D]",
  },
  low: {
    dot: "bg-[#667085]",
    label: "Low",
    text: "text-[#475467]",
  },
};

const COMPARISON_META: Record<
  ComparisonOutcome,
  { label: string; className: string }
> = {
  still_detected: {
    label: "Still detected",
    className: "border-[#E4D5C7] bg-[#FBF6F1] text-[#8A4B16]",
  },
  newly_detected: {
    label: "Newly detected",
    className: "border-[#D6DFE6] bg-[#F2F6F9] text-[#1E4560]",
  },
  no_longer_detected: {
    label: "No longer detected in this audit",
    className: "border-[#CFE0DB] bg-[#F1F7F5] text-[#0F5156]",
  },
};

function ViewportLabel({ viewport }: { viewport: FindingViewport }) {
  if (viewport === "mobile") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Smartphone className="h-3 w-3" />
        Mobile
      </span>
    );
  }
  if (viewport === "desktop") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Monitor className="h-3 w-3" />
        Desktop
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Monitor className="h-3 w-3" />
      <Smartphone className="h-3 w-3" />
      Desktop &amp; mobile
    </span>
  );
}

export function FindingCard({
  finding,
  index,
  onViewScreenshot,
  onToggleConfirmFixed,
  isUpdatingFixed = false,
  muted = false,
}: FindingCardProps) {
  const severity = SEVERITY_STYLES[finding.severity];
  const isConfirmedFixed = Boolean(finding.confirmedFixedAt);
  const comparison = finding.comparisonOutcome
    ? COMPARISON_META[finding.comparisonOutcome]
    : null;

  return (
    <article
      className={`rounded-lg border border-border bg-card p-5 transition-colors ${
        muted ? "bg-secondary/20" : "hover:border-border/80"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          <span className="font-mono text-muted-foreground">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${severity.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${severity.dot}`} />
            {severity.label}
          </span>
          <span className="text-muted-foreground">
            {CATEGORY_LABELS[finding.category]}
          </span>
          <ViewportLabel viewport={finding.viewport} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {comparison && (
            <span
              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${comparison.className}`}
            >
              {comparison.label}
            </span>
          )}
          {isConfirmedFixed && (
            <span className="inline-flex items-center gap-1 rounded border border-[#CFE0DB] bg-[#F1F7F5] px-2 py-0.5 text-[11px] font-medium text-[#0F5156]">
              <Check className="h-3 w-3" />
              Confirmed fixed
            </span>
          )}
        </div>
      </div>

      <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
        {finding.title}
      </h3>

      <p className="mt-2 text-sm leading-relaxed text-foreground/85">
        {finding.description}
      </p>

      <dl className="mt-4 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2">
        <div>
          <dt className="font-medium text-foreground">
            Why it matters for the goal
          </dt>
          <dd className="mt-1 leading-relaxed text-muted-foreground">
            {finding.goalImpact}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Suggested fix</dt>
          <dd className="mt-1 leading-relaxed text-muted-foreground">
            {finding.recommendation}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
        <p className="min-w-0 flex-1 text-muted-foreground">
          <span className="font-medium text-foreground/80">Evidence: </span>
          {finding.evidenceDescription}{" "}
          <span className="font-mono text-[11px]">
            ({finding.confidence} confidence)
          </span>
        </p>

        <div className="flex shrink-0 items-center gap-2">
          {onViewScreenshot && (
            <button
              type="button"
              onClick={() => onViewScreenshot(finding.viewport)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <Eye className="h-3.5 w-3.5" />
              View screenshot
            </button>
          )}
          {onToggleConfirmFixed && (
            <button
              type="button"
              disabled={isUpdatingFixed}
              onClick={() =>
                onToggleConfirmFixed(finding.id, isConfirmedFixed)
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
            >
              {isConfirmedFixed ? (
                <>
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo fixed
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Confirm fixed
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
