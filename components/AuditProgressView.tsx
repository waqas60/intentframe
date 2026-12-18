"use client";

import Link from "next/link";
import { AlertCircle, Check, Loader2, RotateCcw } from "lucide-react";
import {
  ACTIVE_AUDIT_STEPS,
  type AuditStatus,
} from "@/lib/audit-types";
import { AuditForm } from "./AuditForm";

interface AuditProgressViewProps {
  audit: {
    _id: string;
    siteId: string;
    url: string;
    goal: string;
    status: AuditStatus;
    startedAt: number;
    updatedAt: number;
    errorMessage: string | null;
    errorCode: string | null;
  };
  accessToken: string;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function AuditProgressView({
  audit,
  accessToken,
}: AuditProgressViewProps) {
  const isFailed = audit.status === "failed";
  const activeStepIndex = ACTIVE_AUDIT_STEPS.findIndex(
    (step) => step.status === audit.status,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2 border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {isFailed ? "Audit stopped" : "Live audit progress"}
        </p>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
          {isFailed
            ? "We could not complete this audit"
            : "Checking your website…"}
        </h1>
        <p className="break-all font-mono text-xs text-muted-foreground">
          {audit.url}
        </p>
        <p className="text-sm text-foreground/85">
          <span className="font-medium text-foreground">Visitor goal: </span>
          {audit.goal}
        </p>
      </div>

      {isFailed ? (
        <div className="space-y-5">
          <div
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/5 p-5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-destructive">
                  {audit.errorMessage ?? "The audit ended with an error."}
                </p>
                {audit.errorCode && (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    Code: {audit.errorCode}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
              <RotateCcw className="h-4 w-4 text-primary" />
              Try again or adjust the URL
            </div>
            <AuditForm
              initialUrl={audit.url}
              initialGoal={audit.goal}
              siteId={audit.siteId}
              siteToken={accessToken}
              ctaLabel="Retry audit"
              compact
            />
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card">
          <ol className="divide-y divide-border">
            {ACTIVE_AUDIT_STEPS.map((step, index) => {
              const isDone = activeStepIndex > index;
              const isCurrent = activeStepIndex === index;
              return (
                <li
                  key={step.status}
                  className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${
                    isCurrent ? "bg-accent/50" : ""
                  }`}
                >
                  <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-background">
                    {isDone ? (
                      <Check className="h-3.5 w-3.5 text-primary" />
                    ) : isCurrent ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-border" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        isDone || isCurrent
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {isDone ? "Done" : isCurrent ? "Active" : "Pending"}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          Started {formatTime(audit.startedAt)} · Updated{" "}
          {formatTime(audit.updatedAt)}. You can leave this page and return
          anytime using this link.
        </span>
        <Link
          href="/history"
          className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
        >
          View history
        </Link>
      </div>
    </div>
  );
}
