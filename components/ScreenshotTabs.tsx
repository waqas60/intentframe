"use client";

import type { ReactNode } from "react";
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
  const activeMeta = activeTab === "desktop" ? desktopMeta : mobileMeta;

  return (
    <div
      className={`overflow-hidden rounded-lg border bg-card transition-colors ${
        highlighted ? "border-primary ring-1 ring-primary/25" : "border-border"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/40 px-4 py-2.5">
        <div
          role="tablist"
          aria-label="Screenshot viewport"
          className="inline-flex rounded-md border border-border bg-background p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "desktop"}
            onClick={() => onTabChange("desktop")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === "desktop"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            Desktop
            <span className="hidden font-mono text-[10px] opacity-80 sm:inline">
              1440×900
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "mobile"}
            onClick={() => onTabChange("mobile")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === "mobile"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Mobile
            <span className="hidden font-mono text-[10px] opacity-80 sm:inline">
              390×844
            </span>
          </button>
        </div>

        <div className="flex min-w-0 items-center gap-3 text-[11px] text-muted-foreground">
          <span className="truncate font-mono">{url}</span>
          {activeMeta && (
            <span className="hidden shrink-0 font-mono sm:inline">
              {formatByteSize(activeMeta.byteSize)}
            </span>
          )}
          {label && (
            <span className="shrink-0 rounded border border-border bg-background px-2 py-0.5 font-medium text-foreground">
              {label}
            </span>
          )}
        </div>
      </div>

      <div className="bg-secondary/20 p-4 sm:p-5">
        {activeTab === "desktop" ? (
          desktopSlot ? (
            <div className="overflow-hidden rounded-md border border-border bg-background">
              {desktopSlot}
            </div>
          ) : desktopUrl ? (
            <div className="overflow-hidden rounded-md border border-border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={desktopUrl}
                alt={`Desktop screenshot of ${url} at 1440 by 900 pixels`}
                className="block h-auto w-full object-cover object-top"
              />
            </div>
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center rounded-md border border-dashed border-border bg-background text-xs text-muted-foreground">
              Desktop capture not available yet.
            </div>
          )
        ) : mobileSlot ? (
          <div className="mx-auto max-w-[280px] overflow-hidden rounded-md border border-border bg-background">
            {mobileSlot}
          </div>
        ) : mobileUrl ? (
          <div className="mx-auto max-w-[300px] overflow-hidden rounded-md border border-border bg-background">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mobileUrl}
              alt={`Mobile screenshot of ${url} at 390 by 844 pixels`}
              className="block h-auto w-full object-cover object-top"
            />
          </div>
        ) : (
          <div className="mx-auto flex aspect-[9/16] max-w-[260px] items-center justify-center rounded-md border border-dashed border-border bg-background px-4 text-center text-xs text-muted-foreground">
            Mobile capture not available yet.
          </div>
        )}
      </div>
    </div>
  );
}
