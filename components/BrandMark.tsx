import Link from "next/link";

interface BrandMarkProps {
  href?: string;
  size?: "sm" | "md";
  iconOnly?: boolean;
  onDark?: boolean;
}

export function BrandMark({
  href = "/",
  size = "md",
  iconOnly = false,
  onDark = false,
}: BrandMarkProps) {
  const iconSize = size === "sm" ? 22 : 26;

  const icon = onDark ? (
    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/intentframe-logo.png"
        alt="IntentFrame"
        width={30}
        height={30}
        className="h-[30px] w-[30px] object-contain"
      />
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/intentframe-logo.png"
      alt=""
      width={iconSize}
      height={iconSize}
      className="shrink-0 object-contain transition-transform duration-200 group-hover:scale-[1.05]"
    />
  );

  if (iconOnly) {
    return icon;
  }

  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-lg text-[#0D1D2C] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038] focus-visible:ring-offset-2"
    >
      {icon}
      <span
        className={
          size === "sm"
            ? "text-[14px] font-semibold tracking-[-0.025em] text-[#0D1D2C]"
            : "text-[16px] font-semibold tracking-[-0.03em] text-[#0D1D2C]"
        }
      >
        IntentFrame
      </span>
    </Link>
  );
}
