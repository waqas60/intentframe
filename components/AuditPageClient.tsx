"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { Loader2, Lock } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useConvexConfigured } from "./ConvexClientProvider";
import { AuditProgressView } from "./AuditProgressView";
import { AuditReportView } from "./AuditReportView";
import { SetupNotice } from "./SetupNotice";

interface AuditPageClientProps {
  auditId: string;
  accessToken: string;
}

function AuditQueryView({ auditId, accessToken }: AuditPageClientProps) {
  const report = useQuery(api.audits.getAuditReport, {
    auditId: auditId as Id<"audits">,
    accessToken,
  });

  if (report === undefined) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-28 text-[14px] text-[#5E5A52]">
        <Loader2 className="h-5 w-5 animate-spin text-[#C99038]" />
        <span>Loading audit…</span>
      </div>
    );
  }

  if (report === null) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E8DFD1] bg-white p-6">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#7D776C]" />
          <div className="space-y-2">
            <h1 className="font-serif text-[20px] font-medium text-[#0D1D2C]">
              Audit not found or link incomplete
            </h1>
            <p className="text-[14px] leading-relaxed text-[#5E5A52]">
              Reports require their full share link including the access token.
              Check that you copied the complete URL.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="text-[13px] font-medium text-[#A46D17] underline underline-offset-4 hover:text-[#0D1D2C]"
              >
                Start a new audit
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (report.audit.status !== "completed") {
    return <AuditProgressView audit={report.audit} accessToken={accessToken} />;
  }

  return (
    <AuditReportView
      site={report.site}
      audit={report.audit}
      previousAudit={report.previousAudit}
      findings={report.findings}
      noLongerDetectedFindings={report.noLongerDetectedFindings}
      accessToken={accessToken}
    />
  );
}

export function AuditPageClient({
  auditId,
  accessToken,
}: AuditPageClientProps) {
  const convexConfigured = useConvexConfigured();

  if (!convexConfigured) {
    return <SetupNotice />;
  }

  if (!accessToken) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E8DFD1] bg-white p-6">
        <h1 className="font-serif text-[20px] font-medium text-[#0D1D2C]">
          Missing report access token
        </h1>
        <p className="mt-2 text-[14px] text-[#5E5A52]">
          IntentFrame protects saved reports with an unguessable token in the
          report URL. Open the full link returned when the audit started, or run
          a new audit.
        </p>
        <div className="mt-4">
          <Link
            href="/"
            className="text-[13px] font-medium text-[#A46D17] underline underline-offset-4 hover:text-[#0D1D2C]"
          >
            Go to landing page
          </Link>
        </div>
      </div>
    );
  }

  return <AuditQueryView auditId={auditId} accessToken={accessToken} />;
}
