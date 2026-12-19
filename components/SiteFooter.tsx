import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-10 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <BrandMark />
          <p className="max-w-md leading-relaxed">
            Visual usability checks from real desktop and mobile captures.
            Screenshot analysis does not measure conversion rates, real user
            behaviour, or full accessibility compliance.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-5 whitespace-nowrap">
          <Link href="/" className="transition-colors hover:text-foreground">
            New audit
          </Link>
          <Link
            href="/history"
            className="transition-colors hover:text-foreground"
          >
            Audit history
          </Link>
        </div>
      </div>
    </footer>
  );
}
