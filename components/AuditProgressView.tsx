"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { AlertCircle, Check, Loader2, RotateCcw } from "lucide-react";
import { ACTIVE_AUDIT_STEPS, type AuditStatus } from "@/lib/audit-types";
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
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-2xl space-y-7"
    >
      <div className="space-y-2.5 border-b border-[#ECEEF2] pb-6">
        <p className="text-[12px] font-medium text-[#2563EB]">
          {isFailed ? "Audit stopped" : "Live audit progress"}
        </p>
        <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#0F172A]">
          {isFailed
            ? "We could not complete this audit"
            : "Checking your website…"}
        </h1>
        <p className="break-all font-mono text-[12.5px] text-[#64748B]">
          {audit.url}
        </p>
        <p className="text-[14px] text-[#475569]">
          <span className="font-medium text-[#0F172A]">Goal: </span>
          {audit.goal}
        </p>
      </div>

      {isFailed ? (
        <div className="space-y-5">
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
              <div className="space-y-1.5">
                <p className="text-[14px] font-medium text-[#991B1B]">
                  {audit.errorMessage ?? "The audit ended with an error."}
                </p>
                {audit.errorCode && (
                  <p className="font-mono text-[11px] text-[#7F1D1D]">
                    Code: {audit.errorCode}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#ECEEF2] bg-white p-5">
            <div className="mb-3.5 flex items-center gap-2 text-[14px] font-medium text-[#0F172A]">
              <RotateCcw className="h-4 w-4 text-[#2563EB]" />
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
        <div className="overflow-hidden rounded-xl border border-[#ECEEF2] bg-white">
          <ol className="divide-y divide-[#F1F5F9]">
            {ACTIVE_AUDIT_STEPS.map((step, index) => {
              const isDone = activeStepIndex > index;
              const isCurrent = activeStepIndex === index;
              return (
                <li
                  key={step.status}
                  className={`flex items-start gap-3.5 px-5 py-4 transition-colors ${
                    isCurrent ? "bg-[#EFF6FF]/45" : ""
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isDone
                        ? "border-[#2563EB] bg-[#2563EB] text-white"
                        : isCurrent
                          ? "border-[#2563EB] bg-white text-[#2563EB]"
                          : "border-[#E2E8F0] bg-white"
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-3 w-3" />
                    ) : isCurrent ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E2E8F0]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[14px] font-medium ${
                        isDone || isCurrent ? "text-[#0F172A]" : "text-[#64748B]"
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                      {step.description}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#94A3B8]">
                    {isDone ? "Done" : isCurrent ? "Active" : "Pending"}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#64748B]">
        <span>
          Started {formatTime(audit.startedAt)} · Updated{" "}
          {formatTime(audit.updatedAt)}. You can leave this page and return
          anytime using this link.
        </span>
        <Link
          href="/history"
          className="font-medium text-[#0F172A] underline underline-offset-4 hover:text-[#2563EB]"
        >
          View history
        </Link>
      </div>
    </motion.div>
  );
}
