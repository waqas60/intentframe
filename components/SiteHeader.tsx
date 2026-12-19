"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { BrandMark } from "./BrandMark";

interface SiteHeaderProps {
  activePath?: "/" | "/history";
}

export function SiteHeader({ activePath }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.header
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 bg-white/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <BrandMark />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 sm:flex"
        >
          <Link
            href="/#preview"
            className="text-[13.5px] font-medium text-[#5E5A52] transition-colors hover:text-[#0D1D2C]"
          >
            Preview
          </Link>
          <Link
            href="/#checks"
            className="text-[13.5px] font-medium text-[#5E5A52] transition-colors hover:text-[#0D1D2C]"
          >
            Checks
          </Link>
          <Link
            href="/#how-it-works"
            className="text-[13.5px] font-medium text-[#5E5A52] transition-colors hover:text-[#0D1D2C]"
          >
            How it works
          </Link>
          <Link
            href="/history"
            className={
              activePath === "/history"
                ? "text-[13.5px] font-semibold text-[#0D1D2C]"
                : "text-[13.5px] font-medium text-[#5E5A52] transition-colors hover:text-[#0D1D2C]"
            }
          >
            History
          </Link>
        </nav>

        <div className="hidden items-center sm:flex">
          <Link
            href="/#audit-form"
            className="inline-flex h-9 items-center justify-center rounded-full bg-[#0D1D2C] px-4 text-[13px] font-medium text-white transition-all hover:bg-[#172B3F] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038] focus-visible:ring-offset-2"
          >
            Start audit
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8DFD1] text-[#0D1D2C] transition-colors hover:bg-[#FBF6EC] sm:hidden"
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[#EFE8DC] bg-white sm:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col gap-1 px-5 py-4"
            >
              <Link
                href="/#preview"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#5E5A52] hover:bg-[#FBF6EC] hover:text-[#0D1D2C]"
              >
                Preview
              </Link>
              <Link
                href="/#checks"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#5E5A52] hover:bg-[#FBF6EC] hover:text-[#0D1D2C]"
              >
                Checks
              </Link>
              <Link
                href="/#how-it-works"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#5E5A52] hover:bg-[#FBF6EC] hover:text-[#0D1D2C]"
              >
                How it works
              </Link>
              <Link
                href="/history"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#5E5A52] hover:bg-[#FBF6EC] hover:text-[#0D1D2C]"
              >
                History
              </Link>
              <Link
                href="/#audit-form"
                onClick={() => setMenuOpen(false)}
                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-[#0D1D2C] px-4 text-sm font-medium text-white"
              >
                Start audit
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
