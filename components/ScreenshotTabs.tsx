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
}: ScreenshotTabsProps) {
  const pillId = useId();
  const activeMeta = activeTab === "desktop" ? desktopMeta : mobileMeta;

  return (
    <div
      className={`overflow-hidden rounded-[18px] bg-white shadow-[0_18px_40px_-24px_rgba(13,29,44,0.28)] transition-all duration-300 ${
        highlighted ? "ring-2 ring-[#C99038]" : ""
      }`}
    >
      {/* Browser chrome header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8DC] bg-[#FCF9F3] px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E3D8C5]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E3D8C5]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E3D8C5]" />
          </div>

          <div className="flex min-w-0 items-center gap-2 rounded-full border border-[#EAE1D3] bg-white px-3 py-1 text-[11px] text-[#5E5A52]">
            <span className="max-w-[180px] truncate font-mono sm:max-w-[260px]">
              {url}
            </span>
            {activeMeta && (
              <span className="hidden shrink-0 border-l border-[#EAE1D3] pl-2 font-mono text-[10px] text-[#7D776C] tabular-nums md:inline">
                {formatByteSize(activeMeta.byteSize)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {label && (
            <span className="hidden rounded-full bg-[#F3EADA] px-2.5 py-0.5 text-[11px] font-medium text-[#5E5A52] sm:inline-flex">
              {label}
            </span>
          )}

          <div
            role="tablist"
            aria-label="Screenshot viewport"
            className="relative inline-flex rounded-full bg-[#F3EADA] p-0.5"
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
                  className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038] ${
                    isActive
                      ? "text-[#0D1D2C]"
                      : "text-[#5E5A52] hover:text-[#0D1D2C]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`viewport-pill-${pillId}`}
                      transition={{
                        duration: 0.18,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_1px_2px_rgba(13,29,44,0.1)]"
                    />
                  )}
                  {tab === "desktop" ? (
                    <Monitor className="h-3.5 w-3.5" />
                  ) : (
                    <Smartphone className="h-3.5 w-3.5" />
                  )}
                  <span className="capitalize">{tab}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Viewport content area */}
      <div className="relative overflow-hidden bg-white p-3 sm:p-5">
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
                <div className="overflow-hidden rounded-xl border border-[#EFE8DC] bg-white">
                  {desktopSlot}
                </div>
              ) : desktopUrl ? (
                <div className="overflow-hidden rounded-xl border border-[#EFE8DC] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={desktopUrl}
                    alt={`Desktop screenshot of ${url} at 1440 by 900 pixels`}
                    className="block h-auto w-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/10] items-center justify-center rounded-xl border border-dashed border-[#E8DFD1] bg-[#FBF6EC] text-xs text-[#5E5A52]">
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
                <div className="overflow-hidden rounded-xl border border-[#EFE8DC] bg-white">
                  {mobileSlot}
                </div>
              ) : mobileUrl ? (
                <div className="overflow-hidden rounded-xl border border-[#EFE8DC] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mobileUrl}
                    alt={`Mobile screenshot of ${url} at 390 by 844 pixels`}
                    className="block h-auto w-full object-cover object-top"
                  />
                </div>
              ) : (
                <div className="flex aspect-[9/16] items-center justify-center rounded-xl border border-dashed border-[#E8DFD1] bg-[#FBF6EC] px-4 text-center text-xs text-[#5E5A52]">
                  Mobile capture not available yet.
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
