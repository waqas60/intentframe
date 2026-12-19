import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ChecksBento } from "@/components/ChecksBento";
import { LandingHero } from "@/components/LandingHero";
import { ProductPreview } from "@/components/ProductPreview";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

const WORKFLOW_STEPS = [
  {
    title: "Enter URL & goal",
    description: "Share a public page and the action visitors should take.",
  },
  {
    title: "Capture & analyze",
    description: "Fresh desktop and mobile PNGs surface up to 5 findings.",
  },
  {
    title: "Run again & verify",
    description: "Run again after edits to confirm what cleared.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FBF6EC] text-[#0D1D2C]">
      <SiteHeader activePath="/" />

      <main className="flex-1">
        <LandingHero />

        {/* Streamlined slow animated live demo */}
        <section
          id="preview"
          aria-labelledby="preview-heading"
          className="px-5 pb-16 pt-2 sm:px-8 sm:pb-20"
        >
          <div className="mx-auto max-w-5xl">
            <div className="mb-7 text-center">
              <h2
                id="preview-heading"
                className="text-balance font-serif text-[28px] font-medium leading-[1.1] tracking-[-0.025em] text-[#0D1D2C] sm:text-[34px] lg:text-[38px]"
              >
                See what blocks action.
              </h2>
            </div>

            <ProductPreview />
          </div>
        </section>

        {/* Animated Bento Grid */}
        <section
          id="checks"
          aria-labelledby="checks-heading"
          className="bg-[#F3EADA] px-5 py-10 sm:px-8 sm:py-12"
        >
          <div className="mx-auto max-w-5xl">
            <div className="mb-6 text-center">
              <h2
                id="checks-heading"
                className="text-balance font-serif text-[26px] font-medium leading-[1.1] tracking-[-0.025em] text-[#0D1D2C] sm:text-[32px]"
              >
                Every check stays focused.
              </h2>
            </div>

            <ChecksBento />
          </div>
        </section>

        {/* Warm gold gradient workflow band */}
        <section
          id="how-it-works"
          aria-labelledby="workflow-heading"
          className="bg-gold-band px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="mx-auto max-w-5xl">
            <div className="mb-8 text-center">
              <h2
                id="workflow-heading"
                className="text-balance font-serif text-[28px] font-medium leading-[1.1] tracking-[-0.025em] text-[#0D1D2C] sm:text-[34px] lg:text-[38px]"
              >
                From URL to clarity in minutes.
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.title}
                  className="rounded-[18px] bg-white/95 p-5 shadow-[0_10px_28px_-20px_rgba(13,29,44,0.16)]"
                >
                  <h3 className="font-serif text-[19px] font-medium tracking-[-0.02em] text-[#0D1D2C]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5E5A52]">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dark midnight navy final CTA card */}
        <section className="bg-[#FBF6EC] px-5 pb-16 pt-4 sm:px-8 sm:pb-20">
          <div className="bg-navy-cta mx-auto max-w-5xl rounded-[24px] px-6 py-12 text-center text-white sm:py-16">
            <div className="mb-4 flex justify-center">
              <BrandMark iconOnly onDark />
            </div>
            <h2 className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-[-0.025em] sm:text-[38px] lg:text-[42px]">
              See your site clearly.
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-[14.5px] leading-relaxed text-[#D8DEE4]">
              Run a fresh desktop and mobile check in under two minutes.
            </p>
            <div className="mt-6">
              <Link
                href="/#audit-form"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-medium text-[#0D1D2C] transition-colors hover:bg-[#F3EADA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DDA650] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1D2C]"
              >
                Start free audit
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
