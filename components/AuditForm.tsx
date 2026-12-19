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
  ctaLabel = "Audit my website",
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
        "Describe what a first-time visitor should accomplish (at least 8 characters).",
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

  return (
    <form
      id={compact ? undefined : "audit-form"}
      onSubmit={handleSubmit}
      className={
        compact
          ? "space-y-3"
          : "rounded-xl border border-[#E5E7EB] bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5"
      }
      noValidate
    >
      <div className={compact ? "grid gap-3" : "grid gap-3.5 sm:grid-cols-12"}>
        <div
          className={
            compact ? "space-y-1.5" : "space-y-1.5 sm:col-span-5"
          }
        >
          <label
            htmlFor={compact ? "reaudit-url" : "audit-url"}
            className="block text-[12px] font-medium text-[#374151]"
          >
            Website URL
          </label>
          <input
            id={compact ? "reaudit-url" : "audit-url"}
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yourwebsite.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isSubmitting}
            required
            className="flex h-11 w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] px-3.5 font-mono text-[13px] text-[#0F172A] transition-colors placeholder:font-sans placeholder:text-[13.5px] placeholder:text-[#94A3B8] hover:border-[#CBD5E1] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <div
          className={
            compact ? "space-y-1.5" : "space-y-1.5 sm:col-span-7"
          }
        >
          <label
            htmlFor={compact ? "reaudit-goal" : "audit-goal"}
            className="block text-[12px] font-medium text-[#374151]"
          >
            What should a first-time visitor accomplish?
          </label>
          <input
            id={compact ? "reaudit-goal" : "audit-goal"}
            name="goal"
            type="text"
            placeholder="e.g. Understand the product and request a demo"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={isSubmitting}
            maxLength={500}
            required
            className="flex h-11 w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] px-3.5 text-[14px] text-[#0F172A] transition-colors placeholder:text-[13.5px] placeholder:text-[#94A3B8] hover:border-[#CBD5E1] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-left text-[12.5px] leading-relaxed text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-0.5">
            <p>{error}</p>
            {missingEnvVars.length > 0 && (
              <p className="font-mono text-[11px] text-[#7F1D1D]">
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
          <p className="text-[12px] text-[#64748B]">
            Desktop (1440×900) and mobile (390×844) captures of public URLs.
          </p>
        )}
        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={isSubmitting ? undefined : { y: -1 }}
          whileTap={isSubmitting ? undefined : { scale: 0.98 }}
          transition={{ duration: 0.14 }}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Starting audit…
            </>
          ) : (
            <>
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </motion.button>
      </div>
    </form>
  );
}
