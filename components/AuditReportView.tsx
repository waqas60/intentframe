"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  History,
  RefreshCw,
} from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  CATEGORY_LABELS,
  type CaptureMeta,
  type ComparisonOutcome,
  type ComparisonSummary,
  type FindingCategory,
  type FindingConfidence,
  type FindingSeverity,
  type FindingViewport,
} from "@/lib/audit-types";
import { AuditForm } from "./AuditForm";
import type { ActiveViewportTab } from "./ScreenshotTabs";

export interface ReportFinding {
  _id: string;
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  goalImpact: string;
  recommendation: string;
  viewport: FindingViewport;
  evidenceDescription: string;
  confidence: FindingConfidence;
  screenshotUrl: string | null;
  confirmedFixedAt: number | null;
  comparisonOutcome?: ComparisonOutcome | null;
}

interface AuditReportViewProps {
  site: {
    _id: string;
    url: string;
    goal: string;
  };
  audit: {
    _id: string;
    url: string;
    goal: string;
    startedAt: number;
    completedAt: number | null;
    desktopUrl: string | null;
    mobileUrl: string | null;
    desktopMeta: CaptureMeta | null;
    mobileMeta: CaptureMeta | null;
    analysisSummary: string | null;
    previousAuditId: string | null;
    comparisonSummary: Omit<ComparisonSummary, "confirmedFixed"> | null;
  };
  previousAudit: {
    _id: string;
    startedAt: number;
    completedAt: number | null;
    findingCount: number;
  } | null;
  findings: ReportFinding[];
  noLongerDetectedFindings: ReportFinding[];
  accessToken: string;
}

const CALM_EASE = [0.16, 1, 0.3, 1] as const;

const SEVERITY_META: Record<
  FindingSeverity,
  { dot: string; label: string; text: string }
> = {
  high: { dot: "bg-[#B42318]", label: "High", text: "text-[#8F2020]" },
  medium: { dot: "bg-[#C99038]", label: "Medium", text: "text-[#7B5212]" },
  low: { dot: "bg-[#7D776C]", label: "Low", text: "text-[#5E5A52]" },
};

const COMPARISON_LABELS: Record<ComparisonOutcome, string> = {
  still_detected: "Still detected",
  newly_detected: "New",
  no_longer_detected: "Cleared",
};

function formatDisplayUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    return `${parsed.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return rawUrl;
  }
}

function formatAuditDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function viewportText(viewport: FindingViewport): string {
  if (viewport === "mobile") return "Mobile";
  if (viewport === "desktop") return "Desktop";
  return "Both views";
}

function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.*?[.!?](?:\s|$)/);
  return match ? match[0].trim() : trimmed;
}

export function AuditReportView({
  site,
  audit,
  previousAudit,
  findings,
  noLongerDetectedFindings,
  accessToken,
}: AuditReportViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveViewportTab>(
    findings[0]?.viewport === "mobile" ? "mobile" : "desktop",
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    findings[0]?._id ?? null,
  );
  const [expandedDetailId, setExpandedDetailId] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState(false);
  const [showReauditForm, setShowReauditForm] = useState(false);
  const [updatingFindingId, setUpdatingFindingId] = useState<string | null>(
    null,
  );

  const confirmFixed = useMutation(api.audits.confirmFindingFixed);
  const revokeFixed = useMutation(api.audits.revokeFindingFixed);

  function selectFinding(finding: ReportFinding) {
    setSelectedId(finding._id);
    setExpandedDetailId(null);
    const targetTab: ActiveViewportTab =
      finding.viewport === "mobile" ? "mobile" : "desktop";
    if (targetTab !== activeTab) {
      setActiveTab(targetTab);
    }
    setHighlighted(true);
    window.setTimeout(() => setHighlighted(false), 750);
  }

  function handleNextFinding() {
    if (findings.length === 0) return;
    const currentIndex = findings.findIndex((f) => f._id === selectedId);
    const nextFinding = findings[(currentIndex + 1) % findings.length]!;
    selectFinding(nextFinding);
  }

  async function handleToggleConfirmFixed(
    findingId: string,
    currentlyConfirmed: boolean,
  ) {
    setUpdatingFindingId(findingId);
    try {
      if (currentlyConfirmed) {
        await revokeFixed({
          findingId: findingId as Id<"findings">,
          accessToken,
        });
      } else {
        await confirmFixed({
          findingId: findingId as Id<"findings">,
          accessToken,
        });
      }
    } finally {
      setUpdatingFindingId(null);
    }
  }

  const fixedInCurrent = findings.filter((f) => f.confirmedFixedAt !== null).length;
  const totalFixed = [...findings, ...noLongerDetectedFindings].filter(
    (f) => f.confirmedFixedAt !== null,
  ).length;

  const activeImageUrl =
    activeTab === "desktop" ? audit.desktopUrl : audit.mobileUrl;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: CALM_EASE }}
      className="space-y-8"
    >
      {/* Clean compact report header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-[28px] font-medium leading-[1.1] tracking-[-0.025em] text-[#0D1D2C] sm:text-[34px]">
                {formatDisplayUrl(audit.url)}
              </h1>
              <a
                href={audit.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${audit.url} in a new tab`}
                className="text-[#7D776C] transition-colors hover:text-[#0D1D2C]"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
            <p className="max-w-2xl text-[14.5px] leading-relaxed text-[#5E5A52]">
              {audit.goal}
            </p>
            <p className="text-[12px] text-[#7D776C]">
              {formatAuditDate(audit.completedAt ?? audit.startedAt)} ·{" "}
              {findings.length} {findings.length === 1 ? "issue" : "issues"}
              {fixedInCurrent > 0 && ` · ${fixedInCurrent} fixed`}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/history?siteId=${encodeURIComponent(site._id)}&token=${encodeURIComponent(accessToken)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E8DFD1] bg-white px-4 text-[13px] font-medium text-[#0D1D2C] transition-colors hover:bg-[#F3EADA]"
            >
              <History className="h-3.5 w-3.5 text-[#5E5A52]" />
              History
            </Link>
            <button
              type="button"
              onClick={() => setShowReauditForm((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0D1D2C] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#172B3F]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {showReauditForm ? "Close" : "Run again"}
            </button>
          </div>
        </div>

        {showReauditForm && (
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-5">
            <AuditForm
              initialUrl={audit.url}
              initialGoal={audit.goal}
              siteId={site._id}
              siteToken={accessToken}
              previousAuditId={audit._id}
              ctaLabel="Start comparison audit"
              compact
            />
          </div>
        )}
      </header>

      {/* Comparison strip on re-audits only */}
      {audit.comparisonSummary && previousAudit && (
        <section
          aria-label="Comparison with previous audit"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8DFD1] bg-white px-5 py-4"
        >
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-[11px] text-[#7D776C]">Still detected</p>
              <p className="font-mono text-lg font-semibold text-[#0D1D2C] tabular-nums">
                {audit.comparisonSummary.stillDetected}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#7B5212]">Cleared</p>
              <p className="font-mono text-lg font-semibold text-[#7B5212] tabular-nums">
                {audit.comparisonSummary.noLongerDetected}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#1A4266]">New</p>
              <p className="font-mono text-lg font-semibold text-[#1A4266] tabular-nums">
                {audit.comparisonSummary.newlyDetected}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#1E4A29]">Fixed</p>
              <p className="font-mono text-lg font-semibold text-[#1E4A29] tabular-nums">
                {totalFixed}
              </p>
            </div>
          </div>

          <Link
            href={`/audits/${encodeURIComponent(previousAudit._id)}?token=${encodeURIComponent(accessToken)}`}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#9A6B21] hover:text-[#0D1D2C]"
          >
            Previous run
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* Side-by-side interactive workspace */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Left: sticky live screenshot viewer */}
        <section
          aria-label="Captured website screenshot"
          className="lg:sticky lg:top-24 lg:col-span-7"
        >
          <div className="bg-sunset-stage rounded-[24px] p-4 sm:p-6">
            {/* Minimal underline Desktop / Mobile switcher */}
            <div className="mb-4 flex items-center justify-between gap-3 px-1">
              <div
                role="tablist"
                aria-label="Viewport capture"
                className="inline-flex items-center gap-5"
              >
                {(["desktop", "mobile"] as const).map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab)}
                      className={`relative pb-1 text-[13px] font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038] ${
                        isActive
                          ? "text-[#0D1D2C]"
                          : "text-[#5E4A36]/75 hover:text-[#0D1D2C]"
                      }`}
                    >
                      {tab}
                      {isActive && (
                        <motion.span
                          layoutId="report-viewport-line"
                          transition={{ duration: 0.35, ease: CALM_EASE }}
                          className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#0D1D2C]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-[11px] text-[#5E4A36]/80">
                {activeTab === "desktop" ? "1440×900" : "390×844"}
              </span>
            </div>

            <div
              className={`overflow-hidden rounded-[16px] bg-white shadow-[0_20px_50px_-28px_rgba(13,29,44,0.3)] transition-all duration-300 ${
                highlighted ? "ring-2 ring-[#C99038]" : ""
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: CALM_EASE }}
                  className={
                    activeTab === "mobile"
                      ? "mx-auto max-w-[300px] bg-white py-3"
                      : "bg-white"
                  }
                >
                  {activeImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeImageUrl}
                      alt={`${activeTab} capture of ${formatDisplayUrl(audit.url)}`}
                      className={
                        activeTab === "mobile"
                          ? "block h-auto w-full rounded-xl border border-[#EFE8DC] object-cover object-top"
                          : "block h-auto w-full object-cover object-top"
                      }
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center bg-[#F7F2E8] text-[13px] text-[#5E5A52]">
                      Capture unavailable
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Right: interactive scannable findings list */}
        <section
          aria-labelledby="findings-heading"
          className="space-y-4 lg:col-span-5"
        >
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2
              id="findings-heading"
              className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#0D1D2C]"
            >
              What to improve
            </h2>
            {findings.length > 0 && (
              <span className="font-mono text-[11.5px] text-[#7D776C] tabular-nums">
                {fixedInCurrent}/{findings.length} done
              </span>
            )}
          </div>

          {findings.length === 0 ? (
            <div className="rounded-2xl border border-[#E8DFD1] bg-white p-6 text-[14px] leading-relaxed text-[#5E5A52]">
              No major blockers stood out against your goal on desktop or
              mobile.
            </div>
          ) : (
            <div className="space-y-2.5">
              {findings.map((finding, index) => {
                const isSelected = selectedId === finding._id;
                const isFixed = Boolean(finding.confirmedFixedAt);
                const isDetailsOpen = expandedDetailId === finding._id;
                const sev = SEVERITY_META[finding.severity];
                const comparisonLabel = finding.comparisonOutcome
                  ? COMPARISON_LABELS[finding.comparisonOutcome]
                  : null;

                return (
                  <article
                    key={finding._id}
                    className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
                      isSelected
                        ? "border-[#C99038] shadow-[0_14px_34px_-22px_rgba(13,29,44,0.22)]"
                        : "border-[#E8DFD1] hover:border-[#D8CCB8]"
                    }`}
                  >
                    {/* Compact clickable header row */}
                    <button
                      type="button"
                      onClick={() => selectFinding(finding)}
                      aria-expanded={isSelected}
                      className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C99038]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
                          <span className="font-mono text-[#7D776C] tabular-nums">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              isFixed ? "text-[#1E4A29]" : sev.text
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isFixed ? "bg-[#2F6E3E]" : sev.dot
                              }`}
                            />
                            {isFixed ? "Fixed" : sev.label}
                          </span>
                          <span className="text-[#7D776C]">
                            {viewportText(finding.viewport)}
                          </span>
                          {comparisonLabel && (
                            <span className="text-[#9A6B21]">
                              {comparisonLabel}
                            </span>
                          )}
                        </div>
                        <h3
                          className={`text-[14.5px] font-medium leading-snug tracking-[-0.01em] ${
                            isFixed
                              ? "text-[#5E5A52] line-through decoration-[#B7D8C0]"
                              : "text-[#0D1D2C]"
                          }`}
                        >
                          {finding.title}
                        </h3>
                      </div>

                      <ChevronDown
                        className={`mt-1 h-4 w-4 shrink-0 text-[#7D776C] transition-transform duration-300 ${
                          isSelected ? "rotate-180 text-[#0D1D2C]" : ""
                        }`}
                      />
                    </button>

                    {/* Smooth expandable focused content */}
                    <AnimatePresence initial={false}>
                      {isSelected && (
                        <motion.div
                          key="body"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.32, ease: CALM_EASE }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-3.5 border-t border-[#EFE8DC] px-4 pb-4 pt-3.5">
                            {/* Short scannable takeaway */}
                            <p className="text-[13.5px] leading-relaxed text-[#4A453D]">
                              {firstSentence(finding.description)}
                            </p>

                            {/* Highlighted actionable fix */}
                            <div className="rounded-xl bg-[#EEF7F0] px-3.5 py-3">
                              <p className="text-[11px] font-semibold text-[#1E4A29]">
                                Fix
                              </p>
                              <p className="mt-1 text-[13px] leading-relaxed text-[#22442B]">
                                {finding.recommendation}
                              </p>
                            </div>

                            {/* Optional expandable full detail */}
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedDetailId(
                                    isDetailsOpen ? null : finding._id,
                                  )
                                }
                                className="text-[12px] font-medium text-[#7D776C] transition-colors hover:text-[#0D1D2C]"
                              >
                                {isDetailsOpen ? "Hide details" : "More details"}
                              </button>

                              <AnimatePresence initial={false}>
                                {isDetailsOpen && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{
                                      duration: 0.25,
                                      ease: CALM_EASE,
                                    }}
                                    className="overflow-hidden"
                                  >
                                    <dl className="mt-2.5 space-y-2.5 rounded-xl bg-[#FBF6EC] p-3 text-[12.5px] leading-relaxed text-[#5E5A52]">
                                      <div>
                                        <dt className="font-medium text-[#0D1D2C]">
                                          Category
                                        </dt>
                                        <dd>
                                          {CATEGORY_LABELS[finding.category]}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="font-medium text-[#0D1D2C]">
                                          Why it matters
                                        </dt>
                                        <dd>{finding.goalImpact}</dd>
                                      </div>
                                      <div>
                                        <dt className="font-medium text-[#0D1D2C]">
                                          Where we saw it
                                        </dt>
                                        <dd>{finding.evidenceDescription}</dd>
                                      </div>
                                    </dl>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            {/* Crisp bottom actions */}
                            <div className="flex items-center justify-between gap-2 border-t border-[#EFE8DC] pt-3">
                              <button
                                type="button"
                                disabled={updatingFindingId === finding._id}
                                onClick={() =>
                                  handleToggleConfirmFixed(
                                    finding._id,
                                    isFixed,
                                  )
                                }
                                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-colors disabled:opacity-50 ${
                                  isFixed
                                    ? "bg-[#EEF7F0] text-[#1E4A29] hover:bg-[#E1EFE4]"
                                    : "bg-[#0D1D2C] text-white hover:bg-[#172B3F]"
                                }`}
                              >
                                <Check className="h-3.5 w-3.5" />
                                {isFixed ? "Marked fixed" : "Mark fixed"}
                              </button>

                              {findings.length > 1 && (
                                <button
                                  type="button"
                                  onClick={handleNextFinding}
                                  className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-[#5E5A52] transition-colors hover:bg-[#F3EADA] hover:text-[#0D1D2C]"
                                >
                                  Next issue
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })}
            </div>
          )}

          {/* Cleared findings from previous run */}
          {noLongerDetectedFindings.length > 0 && (
            <div className="space-y-2.5 border-t border-[#E8DFD1] pt-6">
              <h3 className="text-[13px] font-semibold text-[#5E5A52]">
                No longer detected ({noLongerDetectedFindings.length})
              </h3>
              {noLongerDetectedFindings.map((finding) => {
                const isFixed = Boolean(finding.confirmedFixedAt);
                return (
                  <div
                    key={finding._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E8DFD1] bg-[#F7F1E6] px-4 py-3 text-[13px]"
                  >
                    <span className="min-w-0 truncate text-[#4A453D]">
                      {finding.title}
                    </span>
                    <button
                      type="button"
                      disabled={updatingFindingId === finding._id}
                      onClick={() =>
                        handleToggleConfirmFixed(finding._id, isFixed)
                      }
                      className="shrink-0 text-[12px] font-medium text-[#1E4A29] hover:underline disabled:opacity-50"
                    >
                      {isFixed ? "Undo" : "Confirm fixed"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
