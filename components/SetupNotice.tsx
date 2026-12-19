"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";

interface SetupNoticeProps {
  title?: string;
  description?: string;
}

export function SetupNotice({
  title = "Convex backend is not connected yet",
  description = "Run `npx convex dev` to connect your Convex deployment and generate `.env.local`, then restart the Next.js server to view live audits and history.",
}: SetupNoticeProps) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-[#ECEEF2] bg-white p-6 text-left">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
        <div className="space-y-2">
          <h1 className="text-[16px] font-semibold text-[#0F172A]">{title}</h1>
          <p className="text-[14px] leading-relaxed text-[#64748B]">
            {description}
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="text-[13px] font-medium text-[#2563EB] underline underline-offset-4 hover:opacity-80"
            >
              Return to landing page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
