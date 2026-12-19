"use client";

import { useRef, useState } from "react";
import Link from "next/link";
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
import { Button } from "@/components/ui/button";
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
    window.setTimeout(() => setHighlighted(false), 1400);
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
    <div className="space-y-10">
      <header className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>Audit report</span>
              <span>·</span>
              <time dateTime={new Date(audit.completedAt ?? audit.startedAt).toISOString()}>
                {formatAuditDate(audit.completedAt ?? audit.startedAt)}
              </time>
              {audit.modelUsed && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[11px]">{audit.modelUsed}</span>
                </>
              )}
            </div>
            <h1 className="flex flex-wrap items-center gap-2 break-all text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
              {audit.url}
              <a
                href={audit.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${audit.url} in a new tab`}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-foreground/85">
              <span className="font-medium text-foreground">
                Visitor goal:{" "}
              </span>
              {audit.goal}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1.5 text-xs"
            >
              <Link
                href={`/history?siteId=${encodeURIComponent(site._id)}&token=${encodeURIComponent(accessToken)}`}
              >
                <History className="h-3.5 w-3.5" />
                History
              </Link>
            </Button>
            <Button
              size="sm"
              onClick={() => setShowReauditForm((prev) => !prev)}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {showReauditForm ? "Close" : "Run another audit"}
            </Button>
          </div>
        </div>

        {showReauditForm && (
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="mb-3 text-xs text-muted-foreground">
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
          className="rounded-lg border border-border bg-card p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h2
                id="comparison-summary-heading"
                className="text-sm font-semibold text-foreground"
              >
                Compared with previous audit
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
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
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
            >
              Open baseline
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">
                Still detected
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-foreground">
                {audit.comparisonSummary.stillDetected}
              </p>
            </div>
            <div className="rounded-md border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">
                No longer detected
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-primary">
                {audit.comparisonSummary.noLongerDetected}
              </p>
            </div>
            <div className="rounded-md border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">
                Newly detected
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-foreground">
                {audit.comparisonSummary.newlyDetected}
              </p>
            </div>
            <div className="rounded-md border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">
                Confirmed fixed
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-foreground">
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
              : audit.captureProvider === "anchor" && audit.anchorSessionCleanedUp
                ? "Session closed"
                : undefined
          }
        />
      </section>

      <section aria-labelledby="findings-heading" className="space-y-4">
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="findings-heading"
              className="text-lg font-semibold tracking-[-0.015em] text-foreground"
            >
              Findings ({findings.length})
            </h2>
            <span className="text-xs text-muted-foreground">
              Maximum 5 screenshot-backed findings per audit
            </span>
          </div>
          {audit.analysisSummary && (
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {audit.analysisSummary}
            </p>
          )}
        </div>

        {findings.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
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
          className="space-y-3 border-t border-border pt-8"
        >
          <div>
            <h2
              id="no-longer-detected-heading"
              className="text-base font-semibold text-foreground"
            >
              No longer detected in this audit ({noLongerDetectedFindings.length})
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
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
    </div>
  );
}
