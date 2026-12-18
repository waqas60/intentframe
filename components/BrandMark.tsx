import Link from "next/link";

interface BrandMarkProps {
  href?: string;
}

export function BrandMark({ href = "/" }: BrandMarkProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 text-foreground transition-opacity hover:opacity-80"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="17"
          height="17"
          rx="3.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <rect
          x="6"
          y="6"
          width="8"
          height="8"
          rx="1.5"
          stroke="hsl(var(--primary))"
          strokeWidth="1.5"
        />
        <circle cx="10" cy="10" r="1.5" fill="hsl(var(--primary))" />
      </svg>
      <span className="text-[15px] font-semibold tracking-[-0.02em]">
        IntentFrame
      </span>
    </Link>
  );
}
