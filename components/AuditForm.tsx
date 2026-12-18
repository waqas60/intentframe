"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  ctaLabel = "Audit website",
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
      onSubmit={handleSubmit}
      className={
        compact
          ? "space-y-3"
          : "rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6"
      }
      noValidate
    >
      <div className={compact ? "grid gap-3" : "grid gap-4"}>
        <div className="space-y-1.5 text-left">
          <label
            htmlFor={compact ? "reaudit-url" : "audit-url"}
            className="block text-xs font-medium text-foreground"
          >
            Public website URL
          </label>
          <Input
            id={compact ? "reaudit-url" : "audit-url"}
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yourwebsite.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isSubmitting}
            className="h-10 bg-background font-mono text-[13px] placeholder:font-sans placeholder:text-sm"
            required
          />
        </div>

        <div className="space-y-1.5 text-left">
          <label
            htmlFor={compact ? "reaudit-goal" : "audit-goal"}
            className="block text-xs font-medium text-foreground"
          >
            Intended visitor action
          </label>
          <textarea
            id={compact ? "reaudit-goal" : "audit-goal"}
            name="goal"
            rows={compact ? 2 : 3}
            placeholder="What should a first-time visitor accomplish on this website?"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={isSubmitting}
            maxLength={500}
            required
            className="flex w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-md border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-left text-xs leading-relaxed text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p>{error}</p>
            {missingEnvVars.length > 0 && (
              <p className="font-mono text-[11px] text-foreground/80">
                Missing: {missingEnvVars.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-left text-xs text-muted-foreground">
          Captures desktop (1440×900) and mobile (390×844) views on public pages
          only.
        </p>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-10 shrink-0 px-5 text-sm font-medium"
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
        </Button>
      </div>
    </form>
  );
}
