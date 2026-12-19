"use client";

import { motion } from "framer-motion";
import {
  Check,
  Eye,
  GitCompare,
  Monitor,
  MousePointerClick,
  ScanEye,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";

const DIFF_CHIPS = [
  { label: "Still detected", tone: "bg-[#FBF1DC] text-[#7B5212] border-[#EAD3A1]" },
  { label: "Cleared", tone: "bg-[#EEF7F0] text-[#1E4A29] border-[#B7D8C0]" },
  { label: "New issue", tone: "bg-[#EEF5FC] text-[#1A4266] border-[#C4DAEE]" },
  { label: "1440×900", tone: "bg-[#FBF6EC] text-[#4A453D] border-[#E8DFD1]" },
  { label: "390×844", tone: "bg-[#FBF6EC] text-[#4A453D] border-[#E8DFD1]" },
  { label: "Verified fix", tone: "bg-[#F6E2E5] text-[#692632] border-[#E8C8CD]" },
] as const;

export function ChecksBento() {
  return (
    <div className="space-y-3">
      {/* Row 1: 1 col pipeline + 2 col wide capture stage */}
      <div className="grid gap-3 lg:grid-cols-3">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col rounded-[18px] border border-[#E8DFD1] bg-white p-4"
        >
          <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-[12px] bg-[#F7F2E8]">
            <svg
              viewBox="0 0 280 120"
              className="h-full w-full"
              aria-hidden="true"
            >
              <path
                d="M66 36 C108 36, 108 60, 140 60"
                fill="none"
                stroke="#0D1D2C"
                strokeOpacity="0.2"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <path
                d="M66 84 C108 84, 108 60, 140 60"
                fill="none"
                stroke="#0D1D2C"
                strokeOpacity="0.2"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <path
                d="M140 60 C172 60, 178 60, 214 60"
                fill="none"
                stroke="#C99038"
                strokeOpacity="0.7"
                strokeWidth="1.75"
                strokeDasharray="4 4"
              />

              <motion.circle
                r="2.8"
                fill="#C99038"
                animate={{
                  cx: [66, 108, 140],
                  cy: [36, 44, 60],
                  opacity: [0, 0.9, 0],
                }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.circle
                r="2.8"
                fill="#0D1D2C"
                animate={{
                  cx: [66, 108, 140],
                  cy: [84, 76, 60],
                  opacity: [0, 0.7, 0],
                }}
                transition={{
                  duration: 4.5,
                  delay: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              <motion.circle
                r="3"
                fill="#C99038"
                animate={{
                  cx: [140, 180, 214],
                  cy: [60, 60, 60],
                  opacity: [0, 0.9, 0],
                }}
                transition={{
                  duration: 4.2,
                  delay: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </svg>

            <div className="absolute left-6 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#DDA650] text-white">
              <Monitor className="h-3.5 w-3.5" />
            </div>
            <div className="absolute bottom-3.5 left-6 flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8DFD1] bg-white text-[#0D1D2C]">
              <Smartphone className="h-3.5 w-3.5" />
            </div>

            <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-[#0D1D2C] text-white">
              <ScanEye className="h-4 w-4" />
            </div>

            <div className="absolute right-6 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg border border-[#C99038]/80 bg-white text-[#A46D17]">
              <Check className="h-3.5 w-3.5" />
            </div>
          </div>

          <h3 className="mt-3 text-[14.5px] font-semibold tracking-[-0.015em] text-[#0D1D2C]">
            Automated Pipeline
          </h3>
          <p className="mt-0.5 text-[12.5px] leading-snug text-[#5E5A52]">
            Desktop and mobile captures flow straight into vision checks.
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="bg-navy-cta relative flex min-h-[175px] flex-col justify-end overflow-hidden rounded-[18px] p-5 text-white lg:col-span-2"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-4 hidden w-[56%] overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-3 sm:block"
          >
            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
              <div className="flex gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
              </div>
              <span className="font-mono text-[9.5px] text-white/55">
                1440×900 · 390×844
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2 space-y-1.5 rounded-lg bg-white/[0.06] p-2.5">
                <div className="h-1.5 w-3/4 rounded bg-white/25" />
                <div className="h-1.5 w-1/2 rounded bg-white/15" />
                <div className="mt-1.5 h-4 w-16 rounded-full bg-[#DDA650]/85" />
              </div>
              <div className="space-y-1 rounded-lg bg-white/[0.06] p-2">
                <div className="h-1.5 w-full rounded bg-white/20" />
                <div className="h-1.5 w-2/3 rounded bg-white/15" />
                <div className="mt-1.5 h-5 w-full rounded bg-white/10" />
              </div>
            </div>
            <motion.div
              animate={{ y: ["-10%", "230%"], opacity: [0, 0.55, 0] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-transparent via-[#DDA650]/20 to-transparent"
            >
              <div className="mt-8 h-px w-full bg-[#DDA650]/55" />
            </motion.div>
          </div>

          <div className="relative z-10 max-w-md">
            <h3 className="font-serif text-[24px] font-medium leading-[1.08] tracking-[-0.02em] text-white sm:text-[26px]">
              Real captures
            </h3>
            <p className="mt-1 text-[13px] leading-snug text-[#D8DEE4]">
              Fresh PNG snapshots on every audit with no cached guesses.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Row 2: 1 col orbit + 1 col stacked duo + 1 col diff chips */}
      <div className="grid gap-3 lg:grid-cols-3">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center rounded-[18px] border border-[#E8DFD1] bg-white p-4 text-center"
        >
          <div className="relative flex h-28 w-full items-center justify-center overflow-hidden">
            <div className="h-24 w-24 rounded-full border border-[#EAE1D3]" />
            <div className="absolute h-[60px] w-[60px] rounded-full border border-dashed border-[#DFD3C0]" />

            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
              className="absolute h-24 w-24"
            >
              <span className="absolute -top-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#F7E8C8] text-[#A46D17]">
                <MousePointerClick className="h-3 w-3" />
              </span>
              <span className="absolute -bottom-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[#E2EEF8] text-[#2A6294]">
                <Smartphone className="h-3 w-3" />
              </span>
              <span className="absolute -left-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#F6E2E5] text-[#9A3A4A]">
                <Eye className="h-3 w-3" />
              </span>
              <span className="absolute -right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#E1EFE4] text-[#2F6E3E]">
                <GitCompare className="h-3 w-3" />
              </span>
            </motion.div>

            <span className="absolute flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D1D2C] text-[#DDA650]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
          </div>

          <h3 className="mt-2.5 text-[14.5px] font-semibold tracking-[-0.015em] text-[#0D1D2C]">
            Goal First Clarity
          </h3>
          <p className="mt-0.5 max-w-[26ch] text-[12.5px] leading-snug text-[#5E5A52]">
            Evaluates what helps or blocks one visitor action.
          </p>
        </motion.div>

        <div className="flex flex-col gap-3">
          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-1 items-center gap-3 rounded-[18px] border border-[#E8DFD1] bg-white px-4 py-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FBF1DC] text-[#C99038]">
              <Zap className="h-4 w-4 fill-[#DDA650]/35" />
            </span>
            <div className="min-w-0">
              <h3 className="font-serif text-[18px] font-medium leading-tight tracking-[-0.02em] text-[#0D1D2C]">
                Focused Fixes
              </h3>
              <p className="mt-0.5 text-[12px] text-[#5E5A52]">
                Max 5 focused findings per run.
              </p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="bg-hero-gold flex flex-1 items-center justify-center gap-2 rounded-[18px] px-4 py-3.5"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/intentframe-logo.png"
                alt=""
                width={20}
                height={20}
                className="h-5 w-5 object-contain"
              />
            </span>
            <span className="font-serif text-[21px] font-medium tracking-[-0.02em] text-[#0D1D2C]">
              IntentFrame
            </span>
          </motion.div>
        </div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center rounded-[18px] border border-[#E8DFD1] bg-white p-4 text-center"
        >
          <div className="flex h-28 w-full flex-wrap content-center items-center justify-center gap-1.5 px-1">
            {DIFF_CHIPS.map((chip) => (
              <span
                key={chip.label}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-transform duration-300 hover:-translate-y-0.5 ${chip.tone}`}
              >
                {chip.label}
              </span>
            ))}
          </div>

          <h3 className="mt-2.5 text-[14.5px] font-semibold tracking-[-0.015em] text-[#0D1D2C]">
            Before &amp; After Diff
          </h3>
          <p className="mt-0.5 max-w-[26ch] text-[12.5px] leading-snug text-[#5E5A52]">
            Run again anytime to verify what cleared.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
