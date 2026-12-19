"use client";

import { Check, Eye, Monitor, Smartphone, Undo2 } from "lucide-react";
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
  selected?: boolean;
  onSelect?: (findingId: string, viewport: FindingViewport) => void;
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
    text: "text-[#8F2020]",
  },
  medium: {
    dot: "bg-[#C99038]",
    label: "Medium",
    text: "text-[#7B5212]",
  },
  low: {
    dot: "bg-[#7D776C]",
    label: "Low",
    text: "text-[#5E5A52]",
  },
};

const COMPARISON_META: Record<
  ComparisonOutcome,
  { label: string; className: string }
> = {
  still_detected: {
    label: "Still detected",
    className: "border-[#EAD3A1] bg-[#FBF1DC] text-[#7B5212]",
  },
  newly_detected: {
    label: "Newly detected",
    className: "border-[#C4DAEE] bg-[#EEF5FC] text-[#1A4266]",
  },
  no_longer_detected: {
    label: "No longer detected",
    className: "border-[#E3D8C5] bg-[#F3EADA] text-[#5E5A52]",
  },
};

function ViewportLabel({ viewport }: { viewport: FindingViewport }) {
  if (viewport === "mobile") {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] text-[#5E5A52]">
        <Smartphone className="h-3 w-3" />
        Mobile
      </span>
    );
  }
  if (viewport === "desktop") {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] text-[#5E5A52]">
        <Monitor className="h-3 w-3" />
        Desktop
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-[#5E5A52]">
      <Monitor className="h-3 w-3" />
      Desktop &amp; mobile
    </span>
  );
}

export function FindingCard({
  finding,
  index,
  selected = false,
  onSelect,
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
      onClick={
        onSelect ? () => onSelect(finding.id, finding.viewport) : undefined
      }
      className={`rounded-2xl border p-5 transition-colors duration-150 ${
        onSelect ? "cursor-pointer" : ""
      } ${
        selected
          ? "border-[#C99038] bg-[#FCF7EA]"
          : muted
            ? "border-[#E8DFD1] bg-[#F7F1E6]"
            : "border-[#E8DFD1] bg-white hover:border-[#D8CCB8]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
          <span className="font-mono text-[#7D776C] tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${severity.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${severity.dot}`} />
            {severity.label}
          </span>
          <span className="text-[#5E5A52]">
            {CATEGORY_LABELS[finding.category]}
          </span>
          <ViewportLabel viewport={finding.viewport} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {comparison && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${comparison.className}`}
            >
              {comparison.label}
            </span>
          )}
          {isConfirmedFixed && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#B7D8C0] bg-[#EEF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#1E4A29]">
              <Check className="h-3 w-3" />
              Confirmed fixed
            </span>
          )}
        </div>
      </div>

      <h3 className="text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-[#0D1D2C]">
        {finding.title}
      </h3>

      <p className="mt-1.5 max-w-[70ch] text-[13.5px] leading-relaxed text-[#5E5A52]">
        {finding.description}
      </p>

      <dl className="mt-4 grid gap-4 border-t border-[#EFE8DC] pt-4 text-[12.5px] sm:grid-cols-2">
        <div>
          <dt className="font-medium text-[#0D1D2C]">Goal impact</dt>
          <dd className="mt-1 leading-relaxed text-[#5E5A52]">
            {finding.goalImpact}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-[#0D1D2C]">Suggested fix</dt>
          <dd className="mt-1 leading-relaxed text-[#5E5A52]">
            {finding.recommendation}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE8DC] pt-3.5 text-[12px]">
        <p className="min-w-0 flex-1 text-[#5E5A52]">
          <span className="font-medium text-[#0D1D2C]">Evidence: </span>
          {finding.evidenceDescription}{" "}
          <span className="font-mono text-[11px] text-[#7D776C]">
            ({finding.confidence})
          </span>
        </p>

        <div
          className="flex shrink-0 items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {onViewScreenshot && (
            <button
              type="button"
              onClick={() => onViewScreenshot(finding.viewport)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFD1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#0D1D2C] transition-colors hover:bg-[#F3EADA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038]"
            >
              <Eye className="h-3.5 w-3.5 text-[#5E5A52]" />
              View capture
            </button>
          )}
          {onToggleConfirmFixed && (
            <button
              type="button"
              disabled={isUpdatingFixed}
              onClick={() =>
                onToggleConfirmFixed(finding.id, isConfirmedFixed)
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFD1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#5E5A52] transition-colors hover:bg-[#F3EADA] hover:text-[#0D1D2C] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038]"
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
