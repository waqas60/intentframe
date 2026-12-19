import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#ECEEF2] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-col gap-2">
          <BrandMark size="sm" />
          <p className="max-w-md leading-relaxed">
            Visual usability checks from real desktop and mobile captures. Does
            not measure conversion rates, real user behaviour, or full
            accessibility compliance.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-6 whitespace-nowrap font-medium">
          <Link
            href="/#audit-form"
            className="text-[#525866] transition-colors hover:text-[#0F172A]"
          >
            New audit
          </Link>
          <Link
            href="/history"
            className="text-[#525866] transition-colors hover:text-[#0F172A]"
          >
            History
          </Link>
        </div>
      </div>
    </footer>
  );
}
