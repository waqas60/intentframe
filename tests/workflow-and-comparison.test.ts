import { describe, expect, it, vi } from "vitest";
import {
  withManagedAnchorSession,
  type AnchorSessionAdapter,
} from "@/lib/anchor-browser";
import {
  buildFindingFingerprint,
  compareAuditFindings,
} from "@/lib/comparison";
import { auditAnalysisOutputSchema } from "@/lib/schemas";

describe("Anchor Browser guaranteed session cleanup", () => {
  it("always deletes the remote session when work succeeds", async () => {
    const deleteSession = vi.fn(async () => undefined);
    const adapter: AnchorSessionAdapter = {
      createSession: async () => ({ id: "sess-ok-1", cdpUrl: "wss://example" }),
      deleteSession,
      connectOverCDP: async () => {
        throw new Error("unused");
      },
    };

    const outcome = await withManagedAnchorSession(adapter, async (s) => {
      return `used:${s.id}`;
    });

    expect(outcome.result).toBe("used:sess-ok-1");
    expect(outcome.deleted).toBe(true);
    expect(deleteSession).toHaveBeenCalledTimes(1);
    expect(deleteSession).toHaveBeenCalledWith("sess-ok-1");
  });

  it("always deletes the remote session even when navigation or screenshot fails", async () => {
    const deleteSession = vi.fn(async () => undefined);
    const adapter: AnchorSessionAdapter = {
      createSession: async () => ({
        id: "sess-fail-1",
        cdpUrl: "wss://example",
      }),
      deleteSession,
      connectOverCDP: async () => {
        throw new Error("unused");
      },
    };

    await expect(
      withManagedAnchorSession(adapter, async () => {
        throw new Error("Navigation timeout");
      }),
    ).rejects.toThrow("Navigation timeout");

    expect(deleteSession).toHaveBeenCalledTimes(1);
    expect(deleteSession).toHaveBeenCalledWith("sess-fail-1");
  });
});

describe("Mastra structured output validation", () => {
  const validFinding = {
    category: "call_to_action" as const,
    severity: "high" as const,
    title: "Primary demo CTA blends into the top navigation",
    description:
      "The only visible demo trigger uses the same outline style as secondary links.",
    goalImpact:
      "Visitors looking to book a demo have to scan multiple identical links.",
    recommendation:
      "Add one solid primary CTA directly below the hero headline.",
    viewport: "desktop" as const,
    evidenceDescription: "Top-right navigation row of the 1440×900 screenshot.",
    confidence: "high" as const,
  };

  it("accepts up to five valid screenshot-backed findings", () => {
    const parsed = auditAnalysisOutputSchema.parse({
      summary: "Clear headline but primary CTA lacks prominence on desktop.",
      findings: [validFinding],
    });
    expect(parsed.findings).toHaveLength(1);
  });

  it("accepts zero findings without forcing filler issues", () => {
    const parsed = auditAnalysisOutputSchema.parse({
      summary: "The visible hero communicates the goal cleanly on both screens.",
      findings: [],
    });
    expect(parsed.findings).toHaveLength(0);
  });

  it("rejects more than five findings or invalid enums", () => {
    expect(() =>
      auditAnalysisOutputSchema.parse({
        summary: "Too many findings payload.",
        findings: Array.from({ length: 6 }, (_, i) => ({
          ...validFinding,
          title: `Issue number ${i + 1} visible in hero`,
        })),
      }),
    ).toThrow();

    expect(() =>
      auditAnalysisOutputSchema.parse({
        summary: "Invalid severity payload.",
        findings: [{ ...validFinding, severity: "critical" }],
      }),
    ).toThrow();
  });
});

describe("Deterministic finding fingerprint & comparison", () => {
  it("produces deterministic fingerprints ignoring stop words and order", () => {
    const fp1 = buildFindingFingerprint({
      category: "call_to_action",
      viewport: "desktop",
      title: "The primary demo button lacks contrast",
    });
    const fp2 = buildFindingFingerprint({
      category: "call_to_action",
      viewport: "desktop",
      title: "Contrast button primary demo",
    });
    expect(fp1).toBe(fp2);
  });

  it("classifies still detected, no longer detected, and newly detected findings", () => {
    const previous = [
      {
        id: "prev-1",
        category: "call_to_action" as const,
        viewport: "desktop" as const,
        title: "Primary demo CTA blends into header navigation",
        fingerprint: buildFindingFingerprint({
          category: "call_to_action",
          viewport: "desktop",
          title: "Primary demo CTA blends into header navigation",
        }),
      },
      {
        id: "prev-2",
        category: "mobile_layout" as const,
        viewport: "mobile" as const,
        title: "Promo banner pushes hero headline below fold",
        fingerprint: buildFindingFingerprint({
          category: "mobile_layout",
          viewport: "mobile",
          title: "Promo banner pushes hero headline below fold",
        }),
      },
    ];

    const current = [
      {
        id: "curr-1",
        category: "call_to_action" as const,
        viewport: "desktop" as const,
        title: "Primary demo CTA blends into header links",
        fingerprint: buildFindingFingerprint({
          category: "call_to_action",
          viewport: "desktop",
          title: "Primary demo CTA blends into header links",
        }),
      },
      {
        id: "curr-2",
        category: "readability" as const,
        viewport: "both" as const,
        title: "Body paragraph contrast looks faint against light gray card",
        fingerprint: buildFindingFingerprint({
          category: "readability",
          viewport: "both",
          title: "Body paragraph contrast looks faint against light gray card",
        }),
      },
    ];

    const result = compareAuditFindings(previous, current);

    expect(result.stillDetectedCurrentIds).toEqual(["curr-1"]);
    expect(result.noLongerDetectedPreviousIds).toEqual(["prev-2"]);
    expect(result.newlyDetectedCurrentIds).toEqual(["curr-2"]);
    expect(result.summary).toEqual({
      stillDetected: 1,
      noLongerDetected: 1,
      newlyDetected: 1,
    });
  });
});
