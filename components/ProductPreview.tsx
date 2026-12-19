"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play } from "lucide-react";

type DemoKey = "mobile_cta" | "hero_clarity" | "cookie_modal";

interface DemoScenario {
  id: DemoKey;
  tabLabel: string;
  site: string;
  viewportLabel: string;
  priority: string;
  issueText: string;
  fixText: string;
}

/**
 * Illustrative audit examples formatted from real usability checks.
 */
const DEMO_SCENARIOS: readonly DemoScenario[] = [
  {
    id: "mobile_cta",
    tabLabel: "Mobile CTA",
    site: "example.app",
    viewportLabel: "Mobile 390×844",
    priority: "High",
    issueText: "Primary button pushed near the bottom.",
    fixText: "Move it right below the headline.",
  },
  {
    id: "hero_clarity",
    tabLabel: "Headline clarity",
    site: "example.app",
    viewportLabel: "Desktop 1440×900",
    priority: "Medium",
    issueText: "Slogan hides what the product does.",
    fixText: "Add a clear product line above it.",
  },
  {
    id: "cookie_modal",
    tabLabel: "Cookie banner",
    site: "example.app",
    viewportLabel: "Mobile 390×844",
    priority: "Medium",
    issueText: "Cookie banner hides key content.",
    fixText: "Use a slim bottom strip instead.",
  },
];

const CALM_EASE = [0.16, 1, 0.3, 1] as const;
const AUTO_ADVANCE_MS = 12000;

function MiniViewportVisual({ activeId }: { activeId: DemoKey }) {
  if (activeId === "mobile_cta") {
    return (
      <div className="mx-auto w-[196px] rounded-[14px] bg-white p-3 shadow-[0_12px_30px_-20px_rgba(13,29,44,0.28)]">
        <div className="mb-2.5 flex items-center justify-between border-b border-[#F2ECE1] pb-2">
          <span className="h-1.5 w-8 rounded-full bg-[#0D1D2C]/80" />
          <span className="h-1.5 w-3 rounded-full bg-[#DDD3C3]" />
        </div>
        <div className="space-y-1.5">
          <div className="h-2 w-4/5 rounded bg-[#0D1D2C]/75" />
          <div className="h-1.5 w-3/5 rounded bg-[#DDD3C3]" />
        </div>
        <div className="mt-2.5 space-y-1.5">
          <div className="h-5 rounded bg-[#F3EADA]" />
          <div className="h-5 rounded bg-[#F3EADA]" />
          <div className="h-5 rounded bg-[#F3EADA]" />
        </div>
        <motion.div
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, delay: 0.4, ease: CALM_EASE }}
          className="mt-2.5 rounded bg-[#F7E6C4] px-2 py-1.5 text-center text-[10px] font-medium text-[#6D480E]"
        >
          Start building pushed down
        </motion.div>
      </div>
    );
  }

  if (activeId === "hero_clarity") {
    return (
      <div className="mx-auto w-full max-w-[270px] rounded-[14px] bg-white p-4 shadow-[0_12px_30px_-20px_rgba(13,29,44,0.28)]">
        <div className="mb-3 flex items-center justify-between border-b border-[#F2ECE1] pb-2">
          <div className="flex gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#DDD3C3]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#DDD3C3]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#DDD3C3]" />
          </div>
          <span className="font-mono text-[9px] text-[#7D776C]">
            1440×900
          </span>
        </div>
        <motion.div
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, delay: 0.4, ease: CALM_EASE }}
          className="rounded bg-[#F7E6C4]/90 px-3 py-2.5"
        >
          <p className="text-[11px] font-semibold tracking-tight text-[#0D1D2C]">
            MOVE FAST STAY AHEAD
          </p>
          <p className="mt-0.5 text-[9.5px] text-[#6D480E]">
            Product unclear
          </p>
        </motion.div>
        <div className="mt-3 space-y-1.5 px-0.5">
          <div className="h-1.5 w-full rounded bg-[#E6DDD0]" />
          <div className="h-1.5 w-3/4 rounded bg-[#EFE8DC]" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-[196px] overflow-hidden rounded-[14px] bg-white pt-3 shadow-[0_12px_30px_-20px_rgba(13,29,44,0.28)]">
      <div className="px-3">
        <div className="mb-2.5 flex items-center justify-between border-b border-[#F2ECE1] pb-2">
          <span className="h-1.5 w-8 rounded-full bg-[#0D1D2C]/80" />
          <span className="h-1.5 w-3 rounded-full bg-[#DDD3C3]" />
        </div>
        <div className="space-y-1.5">
          <div className="h-2 w-4/5 rounded bg-[#0D1D2C]/75" />
          <div className="h-1.5 w-3/5 rounded bg-[#DDD3C3]" />
        </div>
        <div className="mt-2.5 flex gap-1.5">
          <span className="h-4 w-14 rounded-full bg-[#0D1D2C]/85" />
          <span className="h-4 w-12 rounded-full bg-[#EFE8DC]" />
        </div>
        <div className="mt-2.5 flex gap-1.5 opacity-40">
          <span className="h-2.5 flex-1 rounded bg-[#E6DDD0]" />
          <span className="h-2.5 flex-1 rounded bg-[#E6DDD0]" />
          <span className="h-2.5 flex-1 rounded bg-[#E6DDD0]" />
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0.45 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.75, delay: 0.4, ease: CALM_EASE }}
        className="mt-2.5 bg-[#F7E6C4] px-3 py-3 text-center"
      >
        <p className="text-[10px] font-medium text-[#6D480E]">
          Banner covers 30% of view
        </p>
        <p className="mt-0.5 text-[9px] text-[#7B5212]">
          Logos hidden underneath
        </p>
      </motion.div>
    </div>
  );
}

export function ProductPreview() {
  const [activeId, setActiveId] = useState<DemoKey>("mobile_cta");
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovering, setIsHovering] = useState(false);

  const activeIndex = DEMO_SCENARIOS.findIndex((s) => s.id === activeId);
  const scenario = DEMO_SCENARIOS[activeIndex] ?? DEMO_SCENARIOS[0]!;
  const autoRunning = isPlaying && !isHovering;

  useEffect(() => {
    if (!autoRunning) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = DEMO_SCENARIOS.findIndex((s) => s.id === prev);
        return DEMO_SCENARIOS[(idx + 1) % DEMO_SCENARIOS.length]!.id;
      });
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [autoRunning]);

  return (
    <div
      className="bg-sunset-stage relative mx-auto max-w-5xl overflow-hidden rounded-[24px] px-4 py-7 sm:px-8 sm:py-9"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Pure editorial underline tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        <div
          role="tablist"
          aria-label="Live audit examples"
          className="inline-flex items-center gap-5 sm:gap-7"
        >
          {DEMO_SCENARIOS.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(item.id)}
                className={`relative pb-1.5 text-[13px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038] sm:text-[13.5px] ${
                  isActive
                    ? "text-[#0D1D2C]"
                    : "text-[#5E4A36]/75 hover:text-[#0D1D2C]"
                }`}
              >
                {item.tabLabel}
                {isActive && (
                  <motion.span
                    layoutId="demo-tab-underline"
                    transition={{ duration: 0.45, ease: CALM_EASE }}
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#0D1D2C]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          aria-label={isPlaying ? "Pause demo rotation" : "Play demo rotation"}
          className="inline-flex h-7 w-7 -translate-y-[3px] items-center justify-center rounded-full text-[#5E4A36] transition-colors hover:bg-white/60 hover:text-[#0D1D2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038]"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
          )}
        </button>
      </div>

      {/* Serene horizontal editorial card — zero badges, zero icons, zero nested boxes */}
      <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[20px] bg-white shadow-[0_24px_60px_-30px_rgba(13,29,44,0.28)]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scenario.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: CALM_EASE }}
            className="grid md:grid-cols-12"
          >
            {/* Left calm visual stage */}
            <div className="flex min-h-[240px] items-center justify-center bg-[#F7F2E8] p-7 md:col-span-5 md:p-8">
              <MiniViewportVisual activeId={scenario.id} />
            </div>

            {/* Right pure typographic readout */}
            <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EFE8DC] pb-3.5 text-[12.5px]">
                <span className="font-medium text-[#0D1D2C]">
                  {scenario.site}
                </span>
                <span className="font-mono text-[11px] text-[#7D776C]">
                  {scenario.viewportLabel} · {scenario.priority}
                </span>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.35, ease: CALM_EASE }}
                className="mt-5 font-serif text-[22px] font-medium leading-[1.25] tracking-[-0.015em] text-[#0D1D2C] sm:text-[25px]"
              >
                {scenario.issueText}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.75, ease: CALM_EASE }}
                className="mt-5 border-t border-[#EFE8DC] pt-4"
              >
                <p className="text-[11.5px] font-medium text-[#9A6B21]">
                  Fix
                </p>
                <p className="mt-1 text-[14px] leading-relaxed text-[#4A453D]">
                  {scenario.fixText}
                </p>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Subtle 2px gold hairline along bottom edge */}
        <div className="h-[2px] w-full bg-[#EFE8DC]">
          <motion.div
            key={`${activeId}-${autoRunning ? "play" : "pause"}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: autoRunning ? 1 : 0 }}
            transition={{
              duration: autoRunning ? AUTO_ADVANCE_MS / 1000 : 0.25,
              ease: "linear",
            }}
            style={{ transformOrigin: "left" }}
            className="h-full w-full bg-[#C99038]"
          />
        </div>
      </div>
    </div>
  );
}
