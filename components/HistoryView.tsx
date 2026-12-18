"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  GitCompare,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { compareAuditFindings } from "@/lib/comparison";
import { readSavedSites, type SavedSiteEntry } from "@/lib/local-history";
import { Button } from "@/components/ui/button";
import { AuditForm } from "./AuditForm";
import { useConvexConfigured } from "./ConvexClientProvider";
import { FindingCard } from "./FindingCard";
import { SetupNotice } from "./SetupNotice";

interface HistoryViewProps {
  directSiteId?: string;
  directToken?: string;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AuditPairComparison({
  siteId,
  accessToken,
  baseAuditId,
  targetAuditId,
}: {
  siteId: string;
  accessToken: string;
  baseAuditId: string;
  targetAuditId: string;
}) {
  const pair = useQuery(api.audits.getFindingsForAuditPair, {
    siteId: siteId as Id<"sites">,
    accessToken,
    baseAuditId: baseAuditId as Id<"audits">,
    targetAuditId: targetAuditId as Id<"audits">,
  });
  const confirmFixed = useMutation(api.audits.confirmFindingFixed);
  const revokeFixed = useMutation(api.audits.revokeFindingFixed);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const comparison = useMemo(() => {
    if (!pair) return null;
    return compareAuditFindings(
      pair.baseFindings.map((f) => ({
        id: f._id,
        category: f.category,
        viewport: f.viewport,
        title: f.title,
        fingerprint: f.fingerprint,
      })),
      pair.targetFindings.map((f) => ({
        id: f._id,
        category: f.category,
        viewport: f.viewport,
        title: f.title,
        fingerprint: f.fingerprint,
      })),
    );
  }, [pair]);

  if (pair === undefined || !comparison) {
    return (
      <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Comparing audits…
      </div>
    );
  }

  if (pair === null) {
    return (
      <p className="py-4 text-xs text-muted-foreground">
        Could not load both selected audits for comparison.
      </p>
    );
  }

  const stillIds = new Set(comparison.stillDetectedCurrentIds);
  const newIds = new Set(comparison.newlyDetectedCurrentIds);
  const goneIds = new Set(comparison.noLongerDetectedPreviousIds);

  const stillFindings = pair.targetFindings.filter((f) => stillIds.has(f._id));
  const newlyFindings = pair.targetFindings.filter((f) => newIds.has(f._id));
  const noLongerFindings = pair.baseFindings.filter((f) => goneIds.has(f._id));

  async function toggleFixed(findingId: string, confirmed: boolean) {
    setUpdatingId(findingId);
    try {
      if (confirmed) {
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
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6 pt-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-[11px] text-muted-foreground">Still detected</p>
          <p className="mt-1 font-mono text-xl font-semibold">
            {comparison.summary.stillDetected}
          </p>
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-[11px] text-muted-foreground">
            No longer detected
          </p>
          <p className="mt-1 font-mono text-xl font-semibold text-primary">
            {comparison.summary.noLongerDetected}
          </p>
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-[11px] text-muted-foreground">Newly detected</p>
          <p className="mt-1 font-mono text-xl font-semibold">
            {comparison.summary.newlyDetected}
          </p>
        </div>
      </div>

      {stillFindings.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Still detected ({stillFindings.length})
          </h3>
          {stillFindings.map((f, idx) => (
            <FindingCard
              key={f._id}
              index={idx}
              finding={{
                id: f._id,
                category: f.category,
                severity: f.severity,
                title: f.title,
                description: f.description,
                goalImpact: f.goalImpact,
                recommendation: f.recommendation,
                viewport: f.viewport,
                evidenceDescription: f.evidenceDescription,
                confidence: f.confidence,
                comparisonOutcome: "still_detected",
                confirmedFixedAt: f.confirmedFixedAt,
              }}
              onToggleConfirmFixed={toggleFixed}
              isUpdatingFixed={updatingId === f._id}
            />
          ))}
        </div>
      )}

      {noLongerFindings.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            No longer detected in this audit ({noLongerFindings.length})
          </h3>
          {noLongerFindings.map((f, idx) => (
            <FindingCard
              key={f._id}
              index={idx}
              finding={{
                id: f._id,
                category: f.category,
                severity: f.severity,
                title: f.title,
                description: f.description,
                goalImpact: f.goalImpact,
                recommendation: f.recommendation,
                viewport: f.viewport,
                evidenceDescription: f.evidenceDescription,
                confidence: f.confidence,
                comparisonOutcome: "no_longer_detected",
                confirmedFixedAt: f.confirmedFixedAt,
              }}
              onToggleConfirmFixed={toggleFixed}
              isUpdatingFixed={updatingId === f._id}
              muted
            />
          ))}
        </div>
      )}

      {newlyFindings.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Newly detected ({newlyFindings.length})
          </h3>
          {newlyFindings.map((f, idx) => (
            <FindingCard
              key={f._id}
              index={idx}
              finding={{
                id: f._id,
                category: f.category,
                severity: f.severity,
                title: f.title,
                description: f.description,
                goalImpact: f.goalImpact,
                recommendation: f.recommendation,
                viewport: f.viewport,
                evidenceDescription: f.evidenceDescription,
                confidence: f.confidence,
                comparisonOutcome: "newly_detected",
                confirmedFixedAt: f.confirmedFixedAt,
              }}
              onToggleConfirmFixed={toggleFixed}
              isUpdatingFixed={updatingId === f._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SiteHistoryDetail({
  siteId,
  accessToken,
}: {
  siteId: string;
  accessToken: string;
}) {
  const data = useQuery(api.audits.getSiteHistory, {
    siteId: siteId as Id<"sites">,
    accessToken,
  });
  const [showReaudit, setShowReaudit] = useState(false);
  const [selectedBaseAuditId, setSelectedBaseAuditId] = useState<string>("");
  const [selectedTargetAuditId, setSelectedTargetAuditId] = useState<string>("");

  const completedAudits = useMemo(
    () => (data?.audits ?? []).filter((a) => a.status === "completed"),
    [data],
  );

  const baseAuditId =
    selectedBaseAuditId ||
    (completedAudits.length >= 2 ? completedAudits[1]!._id : "");
  const targetAuditId =
    selectedTargetAuditId ||
    (completedAudits.length >= 2 ? completedAudits[0]!._id : "");

  if (data === undefined) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Loading site history…
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        Site not found or the access token does not match.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Site history</p>
          <h2 className="break-all text-xl font-semibold tracking-[-0.02em] text-foreground">
            {data.site.url}
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Goal: {data.site.goal}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setShowReaudit((prev) => !prev)}
          className="gap-1.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {showReaudit ? "Close" : "Run another audit"}
        </Button>
      </div>

      {showReaudit && (
        <div className="rounded-lg border border-border bg-card p-5">
          <AuditForm
            initialUrl={data.site.url}
            initialGoal={data.site.goal}
            siteId={data.site._id}
            siteToken={accessToken}
            previousAuditId={completedAudits[0]?._id}
            ctaLabel="Start new audit"
            compact
          />
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">
          Audits ({data.audits.length})
        </h3>
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {data.audits.map((audit) => (
            <div
              key={audit._id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-medium capitalize text-foreground">
                    {audit.status.replaceAll("_", " ")}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">
                    {formatDate(audit.completedAt ?? audit.startedAt)}
                  </span>
                  {audit.status === "completed" && (
                    <>
                      <span className="text-muted-foreground">·</span>
                      <span className="font-mono text-muted-foreground">
                        {audit.findingCount} finding
                        {audit.findingCount === 1 ? "" : "s"}
                      </span>
                    </>
                  )}
                </div>
                {audit.comparisonSummary && (
                  <p className="text-xs text-muted-foreground">
                    {audit.comparisonSummary.stillDetected} still detected ·{" "}
                    {audit.comparisonSummary.noLongerDetected} no longer
                    detected · {audit.comparisonSummary.newlyDetected} newly
                    detected
                  </p>
                )}
                {audit.errorMessage && (
                  <p className="text-xs text-destructive">
                    {audit.errorMessage}
                  </p>
                )}
              </div>

              <Link
                href={`/audits/${encodeURIComponent(audit._id)}?token=${encodeURIComponent(accessToken)}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
              >
                Open report
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {completedAudits.length >= 2 && (
        <section className="rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">
                Compare any two audits
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="text-muted-foreground">
                Baseline
                <select
                  value={baseAuditId}
                  onChange={(e) => setSelectedBaseAuditId(e.target.value)}
                  className="ml-2 rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground"
                >
                  {completedAudits.map((a) => (
                    <option key={a._id} value={a._id}>
                      {formatDate(a.completedAt ?? a.startedAt)} ({a.findingCount})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-muted-foreground">
                Newer
                <select
                  value={targetAuditId}
                  onChange={(e) => setSelectedTargetAuditId(e.target.value)}
                  className="ml-2 rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground"
                >
                  {completedAudits.map((a) => (
                    <option key={a._id} value={a._id}>
                      {formatDate(a.completedAt ?? a.startedAt)} ({a.findingCount})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {baseAuditId && targetAuditId && baseAuditId !== targetAuditId ? (
            <AuditPairComparison
              siteId={data.site._id}
              accessToken={accessToken}
              baseAuditId={baseAuditId}
              targetAuditId={targetAuditId}
            />
          ) : (
            <p className="pt-4 text-xs text-muted-foreground">
              Select two different completed audits to compare findings.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function SavedSitesList({ entries }: { entries: SavedSiteEntry[] }) {
  const sites = useQuery(
    api.audits.getSitesByTokens,
    entries.length > 0
      ? {
          entries: entries.map((e) => ({
            siteId: e.siteId as Id<"sites">,
            accessToken: e.accessToken,
          })),
        }
      : "skip",
  );

  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <p className="text-sm font-medium text-foreground">
          No audits saved in this browser yet
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          Run your first audit on the home page. Each site gets an unguessable
          share token stored locally so you can return, re-audit, and compare
          changes without creating an account.
        </p>
        <Button asChild size="sm" className="mt-5">
          <Link href="/">Audit a website</Link>
        </Button>
      </div>
    );
  }

  if (sites === undefined) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Loading audit history…
      </div>
    );
  }

  if (sites.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        Previously saved site tokens were not found on this Convex deployment.
      </div>
    );
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
      {sites.map((site) => (
        <div
          key={site.siteId}
          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
        >
          <div className="min-w-0 space-y-1">
            <p className="truncate font-mono text-xs font-medium text-foreground">
              {site.url}
            </p>
            <p className="line-clamp-1 text-xs text-muted-foreground">
              {site.goal}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {site.auditCount} audit{site.auditCount === 1 ? "" : "s"}
              {site.latestAudit && (
                <>
                  {" "}
                  · Latest: {site.latestAudit.status.replaceAll("_", " ")} (
                  {formatDate(
                    site.latestAudit.completedAt ?? site.latestAudit.startedAt,
                  )}
                  )
                </>
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {site.latestAudit && (
              <Link
                href={`/audits/${encodeURIComponent(site.latestAudit._id)}?token=${encodeURIComponent(site.accessToken)}`}
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Latest report
              </Link>
            )}
            <Link
              href={`/history?siteId=${encodeURIComponent(site.siteId)}&token=${encodeURIComponent(site.accessToken)}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:opacity-80"
            >
              History &amp; compare
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

const EMPTY_SITES: SavedSiteEntry[] = [];
let cachedRawSites: string | null = null;
let cachedParsedSites: SavedSiteEntry[] = EMPTY_SITES;

function getSavedSitesSnapshot(): SavedSiteEntry[] {
  if (typeof window === "undefined") return EMPTY_SITES;
  try {
    const raw = window.localStorage.getItem("intentframe.sites.v1");
    if (raw === cachedRawSites) return cachedParsedSites;
    cachedRawSites = raw;
    cachedParsedSites = readSavedSites();
    return cachedParsedSites;
  } catch {
    return EMPTY_SITES;
  }
}

function subscribeToSavedSites(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = () => {
    cachedRawSites = null;
    callback();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function HistoryView({ directSiteId, directToken }: HistoryViewProps) {
  const convexConfigured = useConvexConfigured();
  const savedSites = useSyncExternalStore(
    subscribeToSavedSites,
    getSavedSitesSnapshot,
    () => EMPTY_SITES,
  );

  if (!convexConfigured) {
    return <SetupNotice />;
  }

  if (directSiteId && directToken) {
    return (
      <div className="space-y-6">
        <Link
          href="/history"
          className="inline-flex text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          ← All saved sites
        </Link>
        <SiteHistoryDetail siteId={directSiteId} accessToken={directToken} />
      </div>
    );
  }

  return <SavedSitesList entries={savedSites} />;
}
