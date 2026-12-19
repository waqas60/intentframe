"use client";

import { motion } from "framer-motion";
import { AuditForm } from "./AuditForm";

export function LandingHero() {
  return (
    <section className="bg-gradient-to-b from-white via-white to-[#FBF6EC] px-5 pb-12 pt-10 text-center sm:px-8 sm:pb-16 sm:pt-14">
      <div className="mx-auto max-w-3xl">
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-balance font-serif text-[36px] font-medium leading-[1.06] tracking-[-0.028em] text-[#0D1D2C] sm:text-[48px] lg:text-[54px]"
        >
          Audit your site
          <br />
          <span className="text-[#C99038]">fix what matters.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-4 max-w-lg text-balance text-[14.5px] leading-relaxed text-[#5E5A52] sm:text-[15.5px]"
        >
          See your website through a first time visitor view with real
          desktop and mobile screenshots.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-7 max-w-3xl"
        >
          <AuditForm ctaLabel="Run audit" />
        </motion.div>
      </div>
    </section>
  );
}
