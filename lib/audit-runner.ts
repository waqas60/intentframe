import {
  buildFindingFingerprint,
  compareAuditFindings,
} from "./comparison";
import {
  finalizeAuditInConvex,
  getPreviousFindingsFromConvex,
  updateAuditStatusInConvex,
  uploadScreenshotToConvex,
  type FinalizeFindingPayload,
} from "./convex-internal";
import { FirecrawlCaptureError } from "./firecrawl";
import { analyzeScreenshotsWithMastra } from "./mastra-audit";
import {
  captureWebsiteWithProvider,
  getScreenshotProvider,
} from "./screenshot-provider";
import { UnsafeUrlError } from "./url-security";

export interface RunAuditJobInput {
  auditId: string;
  url: string;
  goal: string;
}

function classifyError(error: unknown): { code: string; message: string } {
  if (error instanceof UnsafeUrlError) {
    return { code: error.code, message: error.message };
  }
  if (error instanceof FirecrawlCaptureError) {
    return { code: error.code, message: error.message };
  }
  if (error instanceof Error) {
    // Provide clearer diagnostics for optional Anchor Browser HTTP errors.
    const status = (error as { status?: unknown }).status;
    if (status === 402 || /insufficient credits/i.test(error.message)) {
      return {
        code: "CAPTURE_INSUFFICIENT_CREDITS",
        message:
          "The screenshot provider rejected the request (402: insufficient credits balance). Check your provider credits and retry.",
      };
    }
    if (status === 401) {
      return {
        code: "CAPTURE_UNAUTHORIZED",
        message:
          "The screenshot provider rejected the API key (401 Unauthorized). Check your server credentials and retry.",
      };
    }
    // Keep error messages user-friendly and free of potential secrets/tokens.
    const sanitized = error.message
      .replace(/fc-[a-zA-Z0-9_-]+/g, "[redacted]")
      .replace(/api[_-]?key[=:\s]+[^\s&]+/gi, "[redacted]")
      .replace(/Bearer\s+[^\s]+/gi, "Bearer [redacted]")
      .slice(0, 400);
    return { code: "AUDIT_EXECUTION_FAILED", message: sanitized };
  }
  return {
    code: "AUDIT_EXECUTION_FAILED",
    message: "The audit failed due to an unexpected server error.",
  };
}

/**
 * Executes the full IntentFrame pipeline asynchronously after the audit record
 * has been created in Convex, pushing every state transition and PNG upload
 * back into Convex so subscribed clients update in real time.
 */
export async function runAuditPipeline(input: RunAuditJobInput): Promise<void> {
  const { auditId, url, goal } = input;
  const provider = getScreenshotProvider();
  let desktopStorageId: string | undefined;
  let mobileStorageId: string | undefined;
  let anchorSessionCleanedUp = false;

  try {
    await updateAuditStatusInConvex({
      auditId,
      status: "opening_browser",
      captureProvider: provider,
    });

    const capture = await captureWebsiteWithProvider(
      url,
      {
        onSessionCreated: async (sessionId) => {
          await updateAuditStatusInConvex({
            auditId,
            status: "opening_browser",
            captureProvider: provider,
            anchorSessionId: sessionId,
          });
        },
        onDesktopStarting: async () => {
          await updateAuditStatusInConvex({
            auditId,
            status: "capturing_desktop",
            captureProvider: provider,
          });
        },
        onDesktopCaptured: async (buffer, meta) => {
          const uploaded = await uploadScreenshotToConvex(buffer);
          desktopStorageId = uploaded.storageId;
          await updateAuditStatusInConvex({
            auditId,
            status: "capturing_desktop",
            captureProvider: provider,
            desktopStorageId,
            desktopMeta: meta,
          });
        },
        onMobileStarting: async () => {
          await updateAuditStatusInConvex({
            auditId,
            status: "capturing_mobile",
            captureProvider: provider,
          });
        },
        onMobileCaptured: async (buffer, meta) => {
          const uploaded = await uploadScreenshotToConvex(buffer);
          mobileStorageId = uploaded.storageId;
          await updateAuditStatusInConvex({
            auditId,
            status: "capturing_mobile",
            captureProvider: provider,
            mobileStorageId,
            mobileMeta: meta,
          });
        },
      },
      provider,
    );

    anchorSessionCleanedUp = capture.anchorSessionCleanedUp ?? false;

    await updateAuditStatusInConvex({
      auditId,
      status: "analyzing",
      captureProvider: capture.provider,
      anchorSessionCleanedUp:
        capture.provider === "anchor" ? anchorSessionCleanedUp : undefined,
    });

    // Pass the exact PNG buffers uploaded to Convex File Storage into Mastra.
    const { analysis, modelUsed } = await analyzeScreenshotsWithMastra({
      url: capture.finalUrl,
      goal,
      desktopBuffer: capture.desktopBuffer,
      mobileBuffer: capture.mobileBuffer,
    });

    await updateAuditStatusInConvex({
      auditId,
      status: "generating_findings",
      captureProvider: capture.provider,
    });

    const formattedFindings: FinalizeFindingPayload[] = analysis.findings
      .slice(0, 5)
      .map((finding, index) => ({
        category: finding.category,
        severity: finding.severity,
        title: finding.title,
        description: finding.description,
        goalImpact: finding.goalImpact,
        recommendation: finding.recommendation,
        viewport: finding.viewport,
        evidenceDescription: finding.evidenceDescription,
        confidence: finding.confidence,
        fingerprint: buildFindingFingerprint({
          category: finding.category,
          viewport: finding.viewport,
          title: finding.title,
        }),
        orderIndex: index,
        screenshotStorageId:
          finding.viewport === "mobile" ? mobileStorageId : desktopStorageId,
      }));

    // Deterministic comparison against previous completed audit, if one exists.
    const previous = await getPreviousFindingsFromConvex(auditId);
    const comparisons: Array<{
      outcome: "still_detected" | "no_longer_detected" | "newly_detected";
      currentFindingIndex?: number;
      previousFindingId?: string;
    }> = [];
    let comparisonSummary:
      | {
          stillDetected: number;
          noLongerDetected: number;
          newlyDetected: number;
        }
      | undefined;

    if (previous.previousAuditId) {
      const currentComparable = formattedFindings.map((f, index) => ({
        id: String(index),
        category: f.category,
        viewport: f.viewport,
        title: f.title,
        fingerprint: f.fingerprint,
      }));

      const result = compareAuditFindings(previous.findings, currentComparable);
      comparisonSummary = result.summary;

      for (const match of result.matches) {
        comparisons.push({
          outcome: "still_detected",
          currentFindingIndex: Number(match.currentFindingId),
          previousFindingId: match.previousFindingId,
        });
      }
      for (const prevId of result.noLongerDetectedPreviousIds) {
        comparisons.push({
          outcome: "no_longer_detected",
          previousFindingId: prevId,
        });
      }
      for (const currIdx of result.newlyDetectedCurrentIds) {
        comparisons.push({
          outcome: "newly_detected",
          currentFindingIndex: Number(currIdx),
        });
      }
    }

    await finalizeAuditInConvex({
      auditId,
      analysisSummary: analysis.summary,
      modelUsed,
      findings: formattedFindings,
      comparisons,
      comparisonSummary,
      captureProvider: capture.provider,
      anchorSessionCleanedUp,
    });
  } catch (error) {
    const { code, message } = classifyError(error);
    await updateAuditStatusInConvex({
      auditId,
      status: "failed",
      captureProvider: provider,
      errorCode: code,
      errorMessage: message,
      anchorSessionCleanedUp,
    }).catch(() => undefined);
  }
}
