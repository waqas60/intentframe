import { AuditForm } from "@/components/AuditForm";
import { ProductPreview } from "@/components/ProductPreview";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

const STEPS = [
  {
    number: "01",
    title: "Capture real screens",
    description:
      "Firecrawl opens your public URL with fresh capture settings and returns desktop (1440×900) and mobile (390×844) PNGs, downloaded immediately and stored in Convex File Storage.",
  },
  {
    number: "02",
    title: "Evaluate against your goal",
    description:
      "Mastra passes both screenshots and the single visitor action you specified to Gemini vision, returning up to five structured, screenshot-backed findings.",
  },
  {
    number: "03",
    title: "Verify what changed",
    description:
      "Improve your site and re-audit. Deterministic fingerprint matching separates issues that are still detected, no longer detected in this audit, or newly detected.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader activePath="/" />

      <main className="flex-1">
        {/* Hero section */}
        <section className="mx-auto max-w-5xl px-6 pb-20 pt-20 sm:pb-24 sm:pt-28">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-balance text-4xl font-semibold tracking-[-0.03em] text-foreground sm:text-[52px] sm:leading-[1.08]">
              Does your website make the next step obvious?
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
              See your website through a first-time visitor&apos;s eyes.
              IntentFrame checks your page against the action that matters.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-2xl">
            <AuditForm />
          </div>
        </section>

        {/* Prominent product preview */}
        <section
          aria-labelledby="preview-heading"
          className="border-t border-border bg-card/50 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-4xl px-6">
            <div className="mb-10 max-w-xl space-y-2">
              <h2
                id="preview-heading"
                className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
              >
                Every finding ties back to what a visitor actually sees
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Inspect desktop and mobile captures alongside concrete,
                goal-scoped usability findings—each with severity, visual
                evidence, and a practical next change to try.
              </p>
            </div>

            <ProductPreview />
          </div>
        </section>

        {/* Three-step explanation */}
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="border-t border-border py-20 sm:py-24"
        >
          <div className="mx-auto max-w-5xl px-6">
            <div className="mb-12 max-w-lg space-y-2">
              <h2
                id="how-it-works-heading"
                className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
              >
                Three steps from URL to verified iteration
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Built around real browser captures, structured vision output,
                and repeatable before/after checks.
              </p>
            </div>

            <div className="grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="space-y-3 border-t border-border pt-5"
                >
                  <span className="font-mono text-xs text-primary">
                    {step.number}
                  </span>
                  <h3 className="text-base font-semibold tracking-[-0.01em] text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Methodology & honest scope */}
        <section
          id="methodology"
          aria-labelledby="methodology-heading"
          className="border-t border-border bg-card/50 py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-5xl gap-10 px-6 md:grid-cols-12 md:gap-12">
            <div className="space-y-3 md:col-span-5">
              <h2
                id="methodology-heading"
                className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
              >
                Why screenshot-backed findings matter
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                HTML audits miss what actually happens on screen: clipped calls
                to action, crowded headers on phones, weak contrast in the
                hero, and copy that buries the point.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 md:col-span-7">
              <div className="rounded-lg border border-border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground">
                  What IntentFrame checks
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                  <li>Visible clarity relative to your stated visitor goal.</li>
                  <li>Call-to-action placement, prominence, and wording.</li>
                  <li>Desktop (1440×900) and mobile (390×844) layout issues.</li>
                  <li>
                    Whether prior findings still appear after you ship changes.
                  </li>
                </ul>
              </div>
              <div className="rounded-lg border border-border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground">
                  What it does not claim
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                  <li>Does not measure actual conversion rates or revenue.</li>
                  <li>Does not replace real visitor interviews or testing.</li>
                  <li>
                    Does not certify WCAG or legal accessibility compliance.
                  </li>
                  <li>
                    Marks missing prior findings as &ldquo;no longer detected in
                    this audit&rdquo; until you confirm the fix.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
