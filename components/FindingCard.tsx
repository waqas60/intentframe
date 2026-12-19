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
    dot: "bg-[#DC2626]",
    label: "High",
    text: "text-[#991B1B]",
  },
  medium: {
    dot: "bg-[#D97706]",
    label: "Medium",
    text: "text-[#92400E]",
  },
  low: {
    dot: "bg-[#64748B]",
    label: "Low",
    text: "text-[#475569]",
  },
};

const COMPARISON_META: Record<
  ComparisonOutcome,
  { label: string; className: string }
> = {
  still_detected: {
    label: "Still detected",
    className: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  },
  newly_detected: {
    label: "Newly detected",
    className: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
  },
  no_longer_detected: {
    label: "No longer detected in this audit",
    className: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
  },
};

function ViewportLabel({ viewport }: { viewport: FindingViewport }) {
  if (viewport === "mobile") {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B]">
        <Smartphone className="h-3 w-3" />
        Mobile
      </span>
    );
  }
  if (viewport === "desktop") {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B]">
        <Monitor className="h-3 w-3" />
        Desktop
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B]">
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
      className={`rounded-xl border p-5 transition-all duration-150 ${
        onSelect ? "cursor-pointer" : ""
      } ${
        selected
          ? "border-[#2563EB]/55 bg-[#EFF6FF]/40 ring-1 ring-[#2563EB]/20"
          : muted
            ? "border-[#ECEEF2] bg-[#FAFAFB]"
            : "border-[#ECEEF2] bg-white hover:border-[#CBD5E1]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
          <span className="font-mono text-[#94A3B8]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${severity.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${severity.dot}`} />
            {severity.label}
          </span>
          <span className="text-[#64748B]">
            {CATEGORY_LABELS[finding.category]}
          </span>
          <ViewportLabel viewport={finding.viewport} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {comparison && (
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${comparison.className}`}
            >
              {comparison.label}
            </span>
          )}
          {isConfirmedFixed && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-medium text-[#166534]">
              <Check className="h-3 w-3" />
              Confirmed fixed
            </span>
          )}
        </div>
      </div>

      <h3 className="text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-[#0F172A]">
        {finding.title}
      </h3>

      <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">
        {finding.description}
      </p>

      <dl className="mt-4 grid gap-4 border-t border-[#F1F5F9] pt-4 text-[12.5px] sm:grid-cols-2">
        <div>
          <dt className="font-medium text-[#0F172A]">Goal impact</dt>
          <dd className="mt-1 leading-relaxed text-[#64748B]">
            {finding.goalImpact}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-[#0F172A]">Suggested improvement</dt>
          <dd className="mt-1 leading-relaxed text-[#64748B]">
            {finding.recommendation}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3.5 text-[12px]">
        <p className="min-w-0 flex-1 text-[#64748B]">
          <span className="font-medium text-[#374151]">Evidence: </span>
          {finding.evidenceDescription}{" "}
          <span className="font-mono text-[11px] text-[#94A3B8]">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F5F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <Eye className="h-3.5 w-3.5 text-[#525866]" />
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#525866] transition-colors hover:bg-[#F4F5F7] hover:text-[#0F172A] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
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
