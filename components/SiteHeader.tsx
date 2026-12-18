import Link from "next/link";
import { BrandMark } from "./BrandMark";

interface SiteHeaderProps {
  activePath?: "/" | "/history";
}

export function SiteHeader({ activePath }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <BrandMark />
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 text-sm"
        >
          <Link
            href="/#how-it-works"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            How it works
          </Link>
          <Link
            href="/#methodology"
            className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline"
          >
            Scope
          </Link>
          <Link
            href="/history"
            className={
              activePath === "/history"
                ? "font-medium text-foreground"
                : "text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            History
          </Link>
        </nav>
      </div>
    </header>
  );
}
