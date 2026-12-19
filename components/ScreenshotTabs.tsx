"use client";

import { useId, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Monitor, Smartphone } from "lucide-react";
import type { CaptureMeta } from "@/lib/audit-types";

export type ActiveViewportTab = "desktop" | "mobile";

interface ScreenshotTabsProps {
  url: string;
  activeTab: ActiveViewportTab;
  onTabChange: (tab: ActiveViewportTab) => void;
  desktopUrl?: string | null;
  mobileUrl?: string | null;
  desktopMeta?: CaptureMeta | null;
  mobileMeta?: CaptureMeta | null;
  desktopSlot?: ReactNode;
  mobileSlot?: ReactNode;
  highlighted?: boolean;
  label?: string;
  showScanBeam?: boolean;
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ScreenshotTabs({
  url,
  activeTab,
  onTabChange,
  desktopUrl,
  mobileUrl,
  desktopMeta,
  mobileMeta,
  desktopSlot,
  mobileSlot,
  highlighted = false,
  label,
  showScanBeam = false,
}: ScreenshotTabsProps) {
  const pillId = useId();
  const activeMeta = activeTab === "desktop" ? desktopMeta : mobileMeta;

  return (
    <div className="rounded-xl border border-[#ECEEF2] bg-[#F4F5F7] p-2.5 sm:p-4">
      <div
        className={`overflow-hidden rounded-lg border bg-white transition-all duration-300 ${
          highlighted
            ? "border-[#2563EB]/60 ring-2 ring-[#2563EB]/15"
            : "border-[#E5E7EB]"
        }`}
      >
        {/* Clean macOS-inspired browser window bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEEF2] bg-[#FAFAFB] px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]" />
            </div>

            <div className="flex min-w-0 items-center gap-2 rounded-md border border-[#ECEEF2] bg-white px-2.5 py-1 text-[11px] text-[#64748B]">
              <span className="truncate font-mono max-w-[180px] sm:max-w-[260px]">
                {url}
              </span>
              {activeMeta && (
                <span className="hidden shrink-0 border-l border-[#ECEEF2] pl-2 font-mono text-[10px] text-[#94A3B8] md:inline">
                  {formatByteSize(activeMeta.byteSize)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {label && (
              <span className="hidden rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#525866] sm:inline-flex">
                {label}
              </span>
            )}

            <div
              role="tablist"
              aria-label="Screenshot viewport"
              className="relative inline-flex rounded-lg border border-[#E5E7EB] bg-[#F4F5F7] p-0.5"
            >
              {(["desktop", "mobile"] as const).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(tab)}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      isActive
                        ? "text-[#0F172A]"
                        : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`viewport-pill-${pillId}`}
                        transition={{
                          duration: 0.18,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute inset-0 -z-10 rounded-md bg-white shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                      />
                    )}
                    {tab === "desktop" ? (
                      <Monitor className="h-3.5 w-3.5" />
                    ) : (
                      <Smartphone className="h-3.5 w-3.5" />
                    )}
                    <span className="capitalize">{tab}</span>
                    <span className="hidden font-mono text-[10px] text-[#94A3B8] lg:inline">
                      {tab === "desktop" ? "1440×900" : "390×844"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Viewport content area */}
        <div className="relative overflow-hidden bg-white p-3 sm:p-5">
          {showScanBeam && (
            <motion.div
              aria-hidden="true"
              initial={{ top: "-10%", opacity: 0 }}
              animate={{
                top: ["-10%", "105%"],
                opacity: [0, 0.9, 0.9, 0],
              }}
              transition={{
                duration: 2.2,
                delay: 0.55,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute inset-x-0 z-20 h-14 bg-gradient-to-b from-transparent via-[#2563EB]/10 to-transparent"
            >
              <div className="h-px w-full bg-[#2563EB]/55 mt-14" />
            </motion.div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {activeTab === "desktop" ? (
              <motion.div
                key="desktop-pane"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                {desktopSlot ? (
                  <div className="overflow-hidden rounded-md border border-[#ECEEF2] bg-white">
                    {desktopSlot}
                  </div>
                ) : desktopUrl ? (
                  <div className="overflow-hidden rounded-md border border-[#ECEEF2] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={desktopUrl}
                      alt={`Desktop screenshot of ${url} at 1440 by 900 pixels`}
                      className="block h-auto w-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center rounded-md border border-dashed border-[#E5E7EB] bg-[#FAFAFB] text-xs text-[#64748B]">
                    Desktop capture not available yet.
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="mobile-pane"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto max-w-[300px]"
              >
                {mobileSlot ? (
                  <div className="overflow-hidden rounded-md border border-[#ECEEF2] bg-white">
                    {mobileSlot}
                  </div>
                ) : mobileUrl ? (
                  <div className="overflow-hidden rounded-md border border-[#ECEEF2] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mobileUrl}
                      alt={`Mobile screenshot of ${url} at 390 by 844 pixels`}
                      className="block h-auto w-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[9/16] items-center justify-center rounded-md border border-dashed border-[#E5E7EB] bg-[#FAFAFB] px-4 text-center text-xs text-[#64748B]">
                    Mobile capture not available yet.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
