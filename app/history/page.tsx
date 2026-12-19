import { HistoryView } from "@/components/HistoryView";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

interface HistoryPageProps {
  searchParams: Promise<{ siteId?: string; token?: string }>;
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const { siteId, token } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF6EC] text-[#0D1D2C]">
      <SiteHeader activePath="/history" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <header className="mb-8 space-y-2">
          <h1 className="font-serif text-[28px] font-medium leading-[1.1] tracking-[-0.025em] text-[#0D1D2C] sm:text-[34px]">
            Audit history
          </h1>
          <p className="max-w-xl text-[15px] text-[#5E5A52]">
            Review audits saved in this browser. Run again after edits and
            compare findings side by side.
          </p>
        </header>

        <HistoryView directSiteId={siteId} directToken={token} />
      </main>
      <SiteFooter />
    </div>
  );
}
