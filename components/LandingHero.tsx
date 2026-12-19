"use client";

import { motion } from "framer-motion";
import { AuditForm } from "./AuditForm";

export function LandingHero() {
  return (
    <section className="mx-auto max-w-4xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pb-20 sm:pt-24">
      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl text-balance text-[40px] font-semibold leading-[1.06] tracking-[-0.04em] text-[#0F172A] sm:text-[60px]"
      >
        Find what gets in the{" "}
        <span className="text-[#2563EB]">way.</span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.09, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto mt-5 max-w-xl text-balance text-[16px] leading-relaxed text-[#525866] sm:text-[18px]"
      >
        See your website through your visitor&apos;s eyes. Find usability
        problems before they cost attention.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto mt-10 max-w-3xl"
      >
        <AuditForm ctaLabel="Audit my website" />
      </motion.div>
    </section>
  );
}
