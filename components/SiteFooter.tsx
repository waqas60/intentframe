import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <BrandMark size="sm" />

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-[#5E5A52]"
        >
          <Link
            href="/#audit-form"
            className="transition-colors hover:text-[#0D1D2C]"
          >
            New audit
          </Link>
          <Link
            href="/#checks"
            className="transition-colors hover:text-[#0D1D2C]"
          >
            Checks
          </Link>
          <Link
            href="/history"
            className="transition-colors hover:text-[#0D1D2C]"
          >
            History
          </Link>
        </nav>
      </div>
    </footer>
  );
}
