"use client";

import { useState } from "react";
import {
  SAMPLE_PREVIEW_FINDINGS,
  SAMPLE_PREVIEW_GOAL,
  SAMPLE_PREVIEW_URL,
} from "@/lib/sample-preview";
import type { FindingViewport } from "@/lib/audit-types";
import { FindingCard } from "./FindingCard";
import { ScreenshotTabs, type ActiveViewportTab } from "./ScreenshotTabs";

function DesktopExampleFrame() {
  return (
    <div className="bg-white p-4 text-left text-neutral-900 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-4">
        <div className="flex shrink-0 items-center gap-2">
          <div className="h-3.5 w-3.5 rounded-sm bg-neutral-900" />
          <span className="whitespace-nowrap text-xs font-semibold tracking-tight">
            Northbeam Ops
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-neutral-500 sm:gap-4">
          <span className="hidden sm:inline">Features</span>
          <span className="hidden sm:inline">Pricing</span>
          <span>Docs</span>
          <span className="whitespace-nowrap rounded border border-neutral-300 px-2.5 py-1 text-neutral-700">
            Book demo
          </span>
        </div>
      </div>

      <div className="grid gap-6 py-10 sm:grid-cols-12 sm:items-center">
        <div className="space-y-3 sm:col-span-7">
          <p className="text-xl font-semibold leading-tight tracking-tight text-neutral-900 sm:text-2xl">
            Move faster with effortless alignment.
          </p>
          <p className="max-w-sm text-xs leading-relaxed text-neutral-500">
            A calm workspace built for modern operators who care about execution
            speed and clarity across teams.
          </p>
          <div className="pt-2">
            <div className="inline-flex h-7 items-center rounded border border-dashed border-[#B42318]/40 bg-[#B42318]/5 px-2.5 font-mono text-[10px] text-[#912018]">
              01 · No primary demo CTA here
            </div>
          </div>
        </div>
        <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50 p-4 sm:col-span-5">
          <div className="h-2.5 w-2/3 rounded-sm bg-neutral-200" />
          <div className="h-2 w-full rounded-sm bg-neutral-200/80" />
          <div className="h-2 w-5/6 rounded-sm bg-neutral-200/80" />
          <div className="grid grid-cols-3 gap-2 pt-3">
            <div className="h-12 rounded-sm border border-neutral-200 bg-white" />
            <div className="h-12 rounded-sm border border-neutral-200 bg-white" />
            <div className="h-12 rounded-sm border border-neutral-200 bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileExampleFrame() {
  return (
    <div className="bg-white text-left text-neutral-900">
      <div className="border-b border-[#B54708]/25 bg-[#FBF6F1] px-3 py-2 text-center text-[10px] font-medium text-[#93370D]">
        02 · Tall promo banner pushes hero down
      </div>
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm bg-neutral-900" />
          <span className="text-[11px] font-semibold">Northbeam Ops</span>
        </div>
        <div className="space-y-1">
          <div className="h-0.5 w-4 bg-neutral-700" />
          <div className="h-0.5 w-4 bg-neutral-700" />
        </div>
      </div>
      <div className="space-y-3 px-4 pb-6 pt-12">
        <p className="text-lg font-semibold leading-snug tracking-tight">
          Move faster with effortless alignment.
        </p>
        <p className="text-[11px] leading-relaxed text-neutral-500">
          A calm workspace built for modern operators who care about execution
          speed and clarity across teams.
        </p>
        <div className="pt-8">
          <div className="rounded border border-dashed border-[#B54708]/40 bg-[#FBF6F1] px-2 py-2 text-center font-mono text-[10px] text-[#93370D]">
            Primary action clipped near fold
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<ActiveViewportTab>("desktop");
  const [highlighted, setHighlighted] = useState(false);

  function handleViewScreenshot(viewport: FindingViewport) {
    setActiveTab(viewport === "mobile" ? "mobile" : "desktop");
    setHighlighted(true);
    window.setTimeout(() => setHighlighted(false), 1200);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1 border-b border-border pb-3 text-left sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-foreground">
            Goal:{" "}
            <span className="font-normal text-muted-foreground">
              {SAMPLE_PREVIEW_GOAL}
            </span>
          </p>
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">
          Example preview — real audits use live captures
        </span>
      </div>

      <ScreenshotTabs
        url={SAMPLE_PREVIEW_URL}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        desktopSlot={<DesktopExampleFrame />}
        mobileSlot={<MobileExampleFrame />}
        highlighted={highlighted}
        label="Sample capture"
      />

      <div className="grid gap-3">
        {SAMPLE_PREVIEW_FINDINGS.map((finding, index) => (
          <FindingCard
            key={finding.id}
            finding={finding}
            index={index}
            onViewScreenshot={handleViewScreenshot}
          />
        ))}
      </div>
    </div>
  );
}
