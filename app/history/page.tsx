import { HistoryView } from "@/components/HistoryView";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

interface HistoryPageProps {
  searchParams: Promise<{ siteId?: string; token?: string }>;
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const { siteId, token } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader activePath="/history" />
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 sm:py-16">
        <header className="mb-8 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
            Audit history &amp; comparison
          </h1>
          <p className="text-sm text-muted-foreground">
            Review past audits saved in this browser, re-audit after shipping
            improvements, and compare findings side by side.
          </p>
        </header>

        <HistoryView directSiteId={siteId} directToken={token} />
      </main>
      <SiteFooter />
    </div>
  );
}
