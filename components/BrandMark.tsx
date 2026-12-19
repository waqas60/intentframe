import Link from "next/link";

interface BrandMarkProps {
  href?: string;
  size?: "sm" | "md";
}

/**
 * Custom geometric IntentFrame emblem: rounded charcoal viewfinder housing
 * four crisp corner brackets and a cobalt focal aperture diamond representing
 * browser capture + pinpointed visitor intent.
 */
export function BrandMark({ href = "/", size = "md" }: BrandMarkProps) {
  const iconSize = size === "sm" ? 22 : 26;

  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 text-[#0F172A] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 rounded-md"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
      >
        {/* Crisp charcoal squircle tile */}
        <rect width="32" height="32" rx="8.5" fill="#0F172A" />
        {/* Viewfinder corner frame brackets */}
        <path
          d="M7.5 12V9.5C7.5 8.395 8.395 7.5 9.5 7.5H12"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M20 7.5H22.5C23.605 7.5 24.5 8.395 24.5 9.5V12"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M24.5 20V22.5C24.5 23.605 23.605 24.5 22.5 24.5H20"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M12 24.5H9.5C8.395 24.5 7.5 23.605 7.5 22.5V20"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Tilted cobalt focal lens */}
        <rect
          x="16"
          y="9.7"
          width="8.9"
          height="8.9"
          rx="2.2"
          transform="rotate(45 16 9.7)"
          fill="#2563EB"
        />
        {/* Precision white optical glint */}
        <circle cx="16" cy="16" r="2.15" fill="#FFFFFF" />
      </svg>
      <span
        className={
          size === "sm"
            ? "text-[14px] font-semibold tracking-[-0.03em] text-[#0F172A]"
            : "text-[16px] font-semibold tracking-[-0.035em] text-[#0F172A]"
        }
      >
        Intent<span className="text-[#2563EB]">Frame</span>
      </span>
    </Link>
  );
}
