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
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 border-b border-[#ECEEF2] bg-white"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <BrandMark />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 sm:flex"
        >
          <Link
            href="/#showcase"
            className="text-[14px] font-medium text-[#525866] transition-colors hover:text-[#0F172A]"
          >
            Showcase
          </Link>
          <Link
            href="/history"
            className={
              activePath === "/history"
                ? "text-[14px] font-medium text-[#0F172A]"
                : "text-[14px] font-medium text-[#525866] transition-colors hover:text-[#0F172A]"
            }
          >
            History
          </Link>
          <Link
            href="/#audit-form"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0F172A] px-4 text-[13px] font-medium text-white transition-all hover:bg-[#1E293B] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
          >
            Audit website
          </Link>
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#0F172A] transition-colors hover:bg-[#F4F5F7] sm:hidden"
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
            className="overflow-hidden border-t border-[#ECEEF2] bg-white sm:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col gap-1 px-5 py-4"
            >
              <Link
                href="/#showcase"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#525866] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
              >
                Showcase
              </Link>
              <Link
                href="/history"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#525866] hover:bg-[#F4F5F7] hover:text-[#0F172A]"
              >
                History
              </Link>
              <Link
                href="/#audit-form"
                onClick={() => setMenuOpen(false)}
                className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[#0F172A] px-4 text-sm font-medium text-white"
              >
                Audit website
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
