"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  SAMPLE_PREVIEW_FINDINGS,
  SAMPLE_PREVIEW_GOAL,
  SAMPLE_PREVIEW_URL,
} from "@/lib/sample-preview";
import type { FindingViewport } from "@/lib/audit-types";
import { FindingCard } from "./FindingCard";
import { ScreenshotTabs, type ActiveViewportTab } from "./ScreenshotTabs";

function DesktopExampleFrame({
  activeFindingId,
}: {
  activeFindingId: string;
}) {
  const highlightCta = activeFindingId === "preview-1";
  const highlightHeadline = activeFindingId === "preview-3";

  return (
    <div className="bg-white p-4 text-left text-[#0F172A] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEEF2] pb-4">
        <div className="flex shrink-0 items-center gap-2">
          <div className="h-3.5 w-3.5 rounded-[4px] bg-[#0F172A]" />
          <span className="whitespace-nowrap text-[12px] font-semibold tracking-tight">
            Northbeam Ops
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#64748B] sm:gap-5">
          <span className="hidden sm:inline">Features</span>
          <span className="hidden sm:inline">Pricing</span>
          <span>Docs</span>
          <span
            className={`whitespace-nowrap rounded-md border px-2.5 py-1 transition-all duration-200 ${
              highlightCta
                ? "border-[#2563EB] bg-[#EFF6FF] font-medium text-[#1D4ED8] ring-2 ring-[#2563EB]/20"
                : "border-[#E5E7EB] text-[#475569]"
            }`}
          >
            Book demo
          </span>
        </div>
      </div>

      <div className="grid gap-8 py-9 sm:grid-cols-12 sm:items-center">
        <div className="space-y-3.5 sm:col-span-7">
          <div
            className={`rounded-lg p-1.5 -m-1.5 transition-all duration-200 ${
              highlightHeadline
                ? "bg-[#EFF6FF]/60 ring-2 ring-[#2563EB]/30"
                : ""
            }`}
          >
            <p className="text-[22px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#0F172A] sm:text-[26px]">
              Move faster with effortless alignment.
            </p>
            <p className="mt-2.5 max-w-sm text-[12.5px] leading-relaxed text-[#64748B]">
              A workspace built for modern operators who care about execution
              speed and clarity across teams.
            </p>
          </div>

          <div className="pt-2">
            <div
              className={`inline-flex items-center gap-2 rounded-md border border-dashed px-2.5 py-1.5 font-mono text-[10.5px] transition-all duration-200 ${
                highlightCta
                  ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] ring-2 ring-[#DC2626]/15"
                  : "border-[#FCA5A5] bg-[#FEF2F2]/60 text-[#B91C1C]"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
              01 · No primary demo CTA here
            </div>
          </div>
        </div>

        <div className="space-y-2.5 rounded-lg border border-[#ECEEF2] bg-[#FAFAFB] p-4 sm:col-span-5">
          <div className="h-2.5 w-2/3 rounded bg-[#E2E8F0]" />
          <div className="h-2 w-full rounded bg-[#E5E7EB]" />
          <div className="h-2 w-5/6 rounded bg-[#E5E7EB]" />
          <div className="grid grid-cols-3 gap-2 pt-3">
            <div className="h-12 rounded-md border border-[#ECEEF2] bg-white" />
            <div className="h-12 rounded-md border border-[#ECEEF2] bg-white" />
            <div className="h-12 rounded-md border border-[#ECEEF2] bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileExampleFrame({
  activeFindingId,
}: {
  activeFindingId: string;
}) {
  const highlightBanner = activeFindingId === "preview-2";
  const highlightHeadline = activeFindingId === "preview-3";

  return (
    <div className="bg-white text-left text-[#0F172A]">
      <div
        className={`border-b px-3 py-2 text-center text-[10px] font-medium transition-all duration-200 ${
          highlightBanner
            ? "border-[#D97706] bg-[#FFFBEB] text-[#92400E] ring-2 ring-inset ring-[#D97706]/25"
            : "border-[#FDE68A] bg-[#FFFBEB]/70 text-[#92400E]"
        }`}
      >
        02 · Tall promo banner pushes hero down
      </div>
      <div className="flex items-center justify-between border-b border-[#ECEEF2] px-4 py-3">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-[3px] bg-[#0F172A]" />
          <span className="text-[11px] font-semibold">Northbeam Ops</span>
        </div>
        <div className="space-y-1">
          <div className="h-0.5 w-4 rounded-full bg-[#334155]" />
          <div className="h-0.5 w-4 rounded-full bg-[#334155]" />
        </div>
      </div>
      <div className="space-y-3 px-4 pb-6 pt-10">
        <div
          className={`rounded-md p-1.5 -m-1.5 transition-all duration-200 ${
            highlightHeadline
              ? "bg-[#EFF6FF]/60 ring-2 ring-[#2563EB]/30"
              : ""
          }`}
        >
          <p className="text-[18px] font-semibold leading-snug tracking-[-0.02em]">
            Move faster with effortless alignment.
          </p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[#64748B]">
            A workspace built for modern operators who care about execution
            speed and clarity across teams.
          </p>
        </div>
        <div className="pt-8">
          <div className="rounded-md border border-dashed border-[#F59E0B] bg-[#FFFBEB] px-2 py-2 text-center font-mono text-[10px] text-[#92400E]">
            Primary action clipped near fold
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<ActiveViewportTab>("desktop");
  const [activeFindingId, setActiveFindingId] = useState<string>("preview-1");
  const [highlighted, setHighlighted] = useState(false);

  function focusFinding(findingId: string, viewport: FindingViewport) {
    setActiveFindingId(findingId);
    setActiveTab(viewport === "mobile" ? "mobile" : "desktop");
    setHighlighted(true);
    window.setTimeout(() => setHighlighted(false), 1100);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <div className="flex flex-col gap-1.5 px-1 text-left sm:flex-row sm:items-end sm:justify-between">
        <p className="text-[13px] text-[#525866]">
          <span className="font-medium text-[#0F172A]">Goal: </span>
          {SAMPLE_PREVIEW_GOAL}
        </p>
        <span className="shrink-0 text-[11.5px] font-medium text-[#64748B]">
          Sample preview · Illustrative data
        </span>
      </div>

      <ScreenshotTabs
        url={SAMPLE_PREVIEW_URL}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        desktopSlot={<DesktopExampleFrame activeFindingId={activeFindingId} />}
        mobileSlot={<MobileExampleFrame activeFindingId={activeFindingId} />}
        highlighted={highlighted}
        label="Sample"
        showScanBeam
      />

      <div className="grid gap-3 pt-1">
        {SAMPLE_PREVIEW_FINDINGS.map((finding, index) => (
          <motion.div
            key={finding.id}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.38,
              delay: index * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <FindingCard
              finding={finding}
              index={index}
              selected={activeFindingId === finding.id}
              onSelect={focusFinding}
              onViewScreenshot={(vp) => focusFinding(finding.id, vp)}
            />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
