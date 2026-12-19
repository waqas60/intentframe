import { AuditPageClient } from "@/components/AuditPageClient";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

interface AuditPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function AuditPage({
  params,
  searchParams,
}: AuditPageProps) {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <AuditPageClient auditId={id} accessToken={token ?? ""} />
      </main>
      <SiteFooter />
    </div>
  );
}
