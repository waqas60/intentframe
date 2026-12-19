import { ArrowRight } from "lucide-react";
import { LandingHero } from "@/components/LandingHero";
import { ProductPreview } from "@/components/ProductPreview";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

const PROCESS_STEPS = ["Capture", "Analyze", "Improve", "Re-check"] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader activePath="/" />

      <main className="flex-1">
        <LandingHero />

        <section
          id="showcase"
          aria-label="Product showcase"
          className="mx-auto max-w-5xl px-5 pb-20 sm:px-8 sm:pb-28"
        >
          <ProductPreview />

          <div
            aria-label="How IntentFrame works"
            className="mt-14 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-t border-[#ECEEF2] pt-10 text-[13px] font-medium tracking-[-0.01em] text-[#525866] sm:gap-x-5 sm:text-[14px]"
          >
            {PROCESS_STEPS.map((step, index) => (
              <span key={step} className="inline-flex items-center gap-3 sm:gap-5">
                <span className="text-[#0F172A]">{step}</span>
                {index < PROCESS_STEPS.length - 1 && (
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[#94A3B8]"
                    aria-hidden="true"
                  />
                )}
              </span>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
