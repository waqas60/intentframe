"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { upsertSavedSite } from "@/lib/local-history";

interface AuditFormProps {
  initialUrl?: string;
  initialGoal?: string;
  siteId?: string;
  siteToken?: string;
  previousAuditId?: string;
  ctaLabel?: string;
  compact?: boolean;
}

export function AuditForm({
  initialUrl = "",
  initialGoal = "",
  siteId,
  siteToken,
  previousAuditId,
  ctaLabel = "Run audit",
  compact = false,
}: AuditFormProps) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [goal, setGoal] = useState(initialGoal);
  const [error, setError] = useState<string | null>(null);
  const [missingEnvVars, setMissingEnvVars] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMissingEnvVars([]);

    const trimmedUrl = url.trim();
    const trimmedGoal = goal.trim();

    if (!trimmedUrl) {
      setError("Please enter a public website URL.");
      return;
    }
    if (trimmedGoal.length < 8) {
      setError(
        "Describe what a first time visitor should accomplish (at least 8 characters).",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/audits/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          url: trimmedUrl,
          goal: trimmedGoal,
          siteId,
          siteToken,
          previousAuditId,
        }),
      });

      const data = (await response.json()) as {
        auditId?: string;
        siteId?: string;
        accessToken?: string;
        normalizedUrl?: string;
        error?: string;
        missing?: string[];
      };

      if (!response.ok || !data.auditId || !data.siteId || !data.accessToken) {
        setError(data.error ?? "Unable to start the audit. Please try again.");
        if (Array.isArray(data.missing)) {
          setMissingEnvVars(data.missing);
        }
        return;
      }

      upsertSavedSite({
        siteId: data.siteId,
        accessToken: data.accessToken,
        url: data.normalizedUrl ?? trimmedUrl,
        goal: trimmedGoal,
        lastAuditId: data.auditId,
        addedAt: Date.now(),
      });

      router.push(
        `/audits/${encodeURIComponent(data.auditId)}?token=${encodeURIComponent(data.accessToken)}`,
      );
    } catch {
      setError("Network error while starting the audit. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const formInner = (
    <>
      <div className={compact ? "grid gap-3" : "grid gap-3.5 sm:grid-cols-12"}>
        <div
          className={compact ? "space-y-1.5" : "space-y-1.5 sm:col-span-5"}
        >
          <label
            htmlFor={compact ? "reaudit-url" : "audit-url"}
            className="block text-[12px] font-medium text-[#4A453D]"
          >
            Website URL
          </label>
          <input
            id={compact ? "reaudit-url" : "audit-url"}
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yoursite.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isSubmitting}
            required
            className="flex h-11 w-full rounded-xl border border-[#E8DFD1] bg-[#FDFBF7] px-3.5 font-mono text-[13px] text-[#0D1D2C] caret-[#C99038] transition-colors placeholder:font-sans placeholder:text-[13.5px] placeholder:text-[#7D776C] hover:border-[#D8CCB8] focus:border-[#C99038] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DDA650]/25 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <div
          className={compact ? "space-y-1.5" : "space-y-1.5 sm:col-span-7"}
        >
          <label
            htmlFor={compact ? "reaudit-goal" : "audit-goal"}
            className="block text-[12px] font-medium text-[#4A453D]"
          >
            Visitor goal
          </label>
          <input
            id={compact ? "reaudit-goal" : "audit-goal"}
            name="goal"
            type="text"
            placeholder="e.g. Request a demo or sign up"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={isSubmitting}
            maxLength={500}
            required
            className="flex h-11 w-full rounded-xl border border-[#E8DFD1] bg-[#FDFBF7] px-3.5 text-[14px] text-[#0D1D2C] caret-[#C99038] transition-colors placeholder:text-[13.5px] placeholder:text-[#7D776C] hover:border-[#D8CCB8] focus:border-[#C99038] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DDA650]/25 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#EFC4C4] bg-[#FDF2F2] px-3.5 py-2.5 text-left text-[12.5px] leading-relaxed text-[#8F2020]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-0.5">
            <p>{error}</p>
            {missingEnvVars.length > 0 && (
              <p className="font-mono text-[11px] text-[#7A1D1D]">
                Missing: {missingEnvVars.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      <div
        className={
          compact
            ? "mt-3 flex justify-end"
            : "mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        }
      >
        {!compact && (
          <p className="text-[12px] text-[#5E5A52]">
            Desktop (1440×900) &amp; mobile (390×844) PNGs.
          </p>
        )}
        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileTap={isSubmitting ? undefined : { scale: 0.98 }}
          transition={{ duration: 0.14 }}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0D1D2C] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#172B3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99038] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Starting…
            </>
          ) : (
            <>
              {ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </motion.button>
      </div>
    </>
  );

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {formInner}
      </form>
    );
  }

  return (
    <form
      id="audit-form"
      onSubmit={handleSubmit}
      className="bg-hero-gold rounded-[24px] p-3 text-left shadow-[0_18px_45px_-20px_rgba(13,29,44,0.22)] sm:p-3.5"
      noValidate
    >
      <div className="rounded-[18px] bg-white p-4 sm:p-5">{formInner}</div>
    </form>
  );
}
