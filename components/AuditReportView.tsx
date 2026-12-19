"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useMutation } from "convex/react";
import { ArrowRight, ExternalLink, History, RefreshCw } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type {
  CaptureMeta,
  ComparisonOutcome,
  ComparisonSummary,
  FindingCategory,
  FindingConfidence,
  FindingSeverity,
  FindingViewport,
} from "@/lib/audit-types";
import { AuditForm } from "./AuditForm";
import { FindingCard } from "./FindingCard";
import { ScreenshotTabs, type ActiveViewportTab } from "./ScreenshotTabs";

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
    modelUsed: string | null;
    captureProvider: "firecrawl" | "anchor" | null;
    anchorSessionCleanedUp: boolean;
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

function formatAuditDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AuditReportView({
  site,
  audit,
  previousAudit,
  findings,
  noLongerDetectedFindings,
  accessToken,
}: AuditReportViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveViewportTab>("desktop");
  const [highlighted, setHighlighted] = useState(false);
  const [showReauditForm, setShowReauditForm] = useState(false);
  const [updatingFindingId, setUpdatingFindingId] = useState<string | null>(
    null,
  );
  const screenshotsRef = useRef<HTMLDivElement>(null);

  const confirmFixed = useMutation(api.audits.confirmFindingFixed);
  const revokeFixed = useMutation(api.audits.revokeFindingFixed);

  function handleViewScreenshot(viewport: FindingViewport) {
    setActiveTab(viewport === "mobile" ? "mobile" : "desktop");
    setHighlighted(true);
    screenshotsRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    window.setTimeout(() => setHighlighted(false), 1200);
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

  const confirmedCount = [...findings, ...noLongerDetectedFindings].filter(
    (f) => f.confirmedFixedAt !== null,
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-10"
    >
      <header className="space-y-5 border-b border-[#ECEEF2] pb-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#64748B]">
              <span className="font-medium text-[#2563EB]">Audit report</span>
              <span>·</span>
              <time
                dateTime={new Date(
                  audit.completedAt ?? audit.startedAt,
                ).toISOString()}
              >
                {formatAuditDate(audit.completedAt ?? audit.startedAt)}
              </time>
              {audit.modelUsed && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[11px]">
                    {audit.modelUsed}
                  </span>
                </>
              )}
            </div>

            <h1 className="flex flex-wrap items-center gap-2 break-all text-[24px] font-semibold tracking-[-0.03em] text-[#0F172A] sm:text-[28px]">
              {audit.url}
              <a
                href={audit.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${audit.url} in a new tab`}
                className="text-[#94A3B8] transition-colors hover:text-[#0F172A]"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </h1>

            <p className="max-w-2xl text-[14.5px] leading-relaxed text-[#475569]">
              <span className="font-medium text-[#0F172A]">Goal: </span>
              {audit.goal}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/history?siteId=${encodeURIComponent(site._id)}&token=${encodeURIComponent(accessToken)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-[13px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F5F7]"
            >
              <History className="h-3.5 w-3.5 text-[#525866]" />
              History
            </Link>
            <button
              type="button"
              onClick={() => setShowReauditForm((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 text-[13px] font-medium text-white transition-all hover:bg-[#1E293B] active:scale-[0.98]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {showReauditForm ? "Close" : "Run another audit"}
            </button>
          </div>
        </div>

        {showReauditForm && (
          <div className="rounded-xl border border-[#ECEEF2] bg-[#FAFAFB] p-5">
            <p className="mb-3.5 text-[12.5px] text-[#64748B]">
              Run a fresh capture after making improvements. New findings will
              be compared deterministically against this audit.
            </p>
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

      {audit.comparisonSummary && previousAudit && (
        <section
          aria-labelledby="comparison-summary-heading"
          className="rounded-xl border border-[#ECEEF2] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h2
                id="comparison-summary-heading"
                className="text-[14.5px] font-semibold text-[#0F172A]"
              >
                Compared with previous audit
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                Baseline from{" "}
                {formatAuditDate(
                  previousAudit.completedAt ?? previousAudit.startedAt,
                )}
                . Unmatched prior issues are marked as not detected in this
                audit rather than assumed fixed.
              </p>
            </div>
            <Link
              href={`/audits/${encodeURIComponent(previousAudit._id)}?token=${encodeURIComponent(accessToken)}`}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#2563EB] hover:opacity-80"
            >
              Open baseline
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFB] p-3.5">
              <p className="text-[11.5px] text-[#64748B]">Still detected</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-[#0F172A]">
                {audit.comparisonSummary.stillDetected}
              </p>
            </div>
            <div className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFB] p-3.5">
              <p className="text-[11.5px] text-[#64748B]">No longer detected</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-[#2563EB]">
                {audit.comparisonSummary.noLongerDetected}
              </p>
            </div>
            <div className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFB] p-3.5">
              <p className="text-[11.5px] text-[#64748B]">Newly detected</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-[#0F172A]">
                {audit.comparisonSummary.newlyDetected}
              </p>
            </div>
            <div className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFB] p-3.5">
              <p className="text-[11.5px] text-[#64748B]">Confirmed fixed</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-[#166534]">
                {confirmedCount}
              </p>
            </div>
          </div>
        </section>
      )}

      <section ref={screenshotsRef} aria-label="Captured screenshots">
        <ScreenshotTabs
          url={audit.url}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          desktopUrl={audit.desktopUrl}
          mobileUrl={audit.mobileUrl}
          desktopMeta={audit.desktopMeta}
          mobileMeta={audit.mobileMeta}
          highlighted={highlighted}
          label={
            audit.captureProvider === "firecrawl"
              ? "Firecrawl PNG"
              : audit.captureProvider === "anchor" &&
                  audit.anchorSessionCleanedUp
                ? "Session closed"
                : undefined
          }
        />
      </section>

      <section aria-labelledby="findings-heading" className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2
              id="findings-heading"
              className="text-[19px] font-semibold tracking-[-0.02em] text-[#0F172A]"
            >
              Findings ({findings.length})
            </h2>
            <span className="text-[12px] text-[#64748B]">
              Up to 5 screenshot-backed findings per audit
            </span>
          </div>
          {audit.analysisSummary && (
            <p className="max-w-3xl text-[14px] leading-relaxed text-[#64748B]">
              {audit.analysisSummary}
            </p>
          )}
        </div>

        {findings.length === 0 ? (
          <div className="rounded-xl border border-[#ECEEF2] bg-[#FAFAFB] p-6 text-[14px] text-[#64748B]">
            No major visual usability barriers were flagged against this goal in
            the captured desktop and mobile viewports. This does not guarantee
            zero issues across other pages, states, or user contexts.
          </div>
        ) : (
          <div className="space-y-3">
            {findings.map((finding, index) => (
              <FindingCard
                key={finding._id}
                finding={{
                  id: finding._id,
                  category: finding.category,
                  severity: finding.severity,
                  title: finding.title,
                  description: finding.description,
                  goalImpact: finding.goalImpact,
                  recommendation: finding.recommendation,
                  viewport: finding.viewport,
                  evidenceDescription: finding.evidenceDescription,
                  confidence: finding.confidence,
                  comparisonOutcome: finding.comparisonOutcome ?? null,
                  confirmedFixedAt: finding.confirmedFixedAt,
                }}
                index={index}
                onViewScreenshot={handleViewScreenshot}
                onToggleConfirmFixed={handleToggleConfirmFixed}
                isUpdatingFixed={updatingFindingId === finding._id}
              />
            ))}
          </div>
        )}
      </section>

      {noLongerDetectedFindings.length > 0 && (
        <section
          aria-labelledby="no-longer-detected-heading"
          className="space-y-3 border-t border-[#ECEEF2] pt-8"
        >
          <div>
            <h2
              id="no-longer-detected-heading"
              className="text-[16px] font-semibold tracking-[-0.015em] text-[#0F172A]"
            >
              No longer detected in this audit (
              {noLongerDetectedFindings.length})
            </h2>
            <p className="mt-1 text-[12.5px] text-[#64748B]">
              These issues appeared in the baseline audit but were not matched
              in this capture. Confirm manually once you have verified the fix.
            </p>
          </div>
          <div className="space-y-3">
            {noLongerDetectedFindings.map((finding, index) => (
              <FindingCard
                key={finding._id}
                finding={{
                  id: finding._id,
                  category: finding.category,
                  severity: finding.severity,
                  title: finding.title,
                  description: finding.description,
                  goalImpact: finding.goalImpact,
                  recommendation: finding.recommendation,
                  viewport: finding.viewport,
                  evidenceDescription: finding.evidenceDescription,
                  confidence: finding.confidence,
                  comparisonOutcome: "no_longer_detected",
                  confirmedFixedAt: finding.confirmedFixedAt,
                }}
                index={index}
                onToggleConfirmFixed={handleToggleConfirmFixed}
                isUpdatingFixed={updatingFindingId === finding._id}
                muted
              />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
