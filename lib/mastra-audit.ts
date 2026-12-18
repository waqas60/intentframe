import { Agent } from "@mastra/core/agent";
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import { MAX_FINDINGS_PER_AUDIT, VIEWPORT_DIMENSIONS } from "./audit-types";
import {
  auditAnalysisOutputSchema,
  type AuditAnalysisOutput,
} from "./schemas";

/**
 * Current stable Gemini Flash model verified in both Gemini API docs and
 * `@mastra/core`'s provider registry (`google/gemini-3.8-flash`).
 * Override with `MASTRA_MODEL` if you want to run a different vision model.
 */
export const DEFAULT_MASTRA_MODEL = "google/gemini-3.8-flash";

export function getConfiguredModelId(): string {
  return process.env.MASTRA_MODEL?.trim() || DEFAULT_MASTRA_MODEL;
}

export function hasVisionModelCredentials(): boolean {
  return Boolean(
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim(),
  );
}

const usabilityAuditorInstructions = `You are IntentFrame's visual usability reviewer.
You receive two real browser screenshots (desktop 1440×900 and mobile 390×844) of a public website, plus the single action a first-time visitor should accomplish.

Rules:
1. Evaluate ONLY what is visibly present in the provided screenshots relative to the visitor's stated goal.
2. Distinguish direct visual evidence from assumptions. Do NOT invent copy, buttons, or interactions that are not visible, and do NOT claim a link or button is broken unless the screenshot shows clear visual evidence of breakage.
3. Do NOT claim to measure actual conversion rates, real user behavior, or complete WCAG/accessibility compliance.
4. Return at most ${MAX_FINDINGS_PER_AUDIT} meaningful, high-signal usability findings. Return fewer than five (even zero) if the visible screens genuinely do not support more issues — never invent filler issues.
5. Every finding must cite the specific viewport ("desktop", "mobile", or "both") and describe the visible region/element serving as evidence.
6. Give concise, practical improvements a website owner can try immediately.`;

export function createIntentFrameAgent(modelId = getConfiguredModelId()) {
  return new Agent({
    id: "intentframe-vision-auditor",
    name: "IntentFrame Visual Usability Auditor",
    instructions: usabilityAuditorInstructions,
    model: modelId,
  });
}

const workflowInputSchema = z.object({
  url: z.string().url(),
  goal: z.string().min(1),
  desktopPngBase64: z.string().min(1),
  mobilePngBase64: z.string().min(1),
  desktopWidth: z.number().int().positive(),
  desktopHeight: z.number().int().positive(),
  mobileWidth: z.number().int().positive(),
  mobileHeight: z.number().int().positive(),
});

const analyzeScreenshotsStep = createStep({
  id: "analyze-screenshots-vision",
  inputSchema: workflowInputSchema,
  outputSchema: auditAnalysisOutputSchema,
  execute: async ({ inputData }) => {
    const agent = createIntentFrameAgent();
    const prompt = [
      `Audited website URL: ${inputData.url}`,
      `Intended first-time visitor goal: "${inputData.goal}"`,
      `Attached image 1: Desktop screenshot (${inputData.desktopWidth}×${inputData.desktopHeight} px above the fold).`,
      `Attached image 2: Mobile screenshot (${inputData.mobileWidth}×${inputData.mobileHeight} px above the fold).`,
      `Identify up to ${MAX_FINDINGS_PER_AUDIT} visible usability problems that make it harder for a first-time visitor to accomplish the stated goal. Return strictly validated structured JSON matching the requested schema.`,
    ].join("\n");

    const response = await agent.generate(
      [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image",
              image: `data:image/png;base64,${inputData.desktopPngBase64}`,
              mimeType: "image/png",
            },
            {
              type: "image",
              image: `data:image/png;base64,${inputData.mobilePngBase64}`,
              mimeType: "image/png",
            },
          ],
        },
      ],
      {
        structuredOutput: {
          schema: auditAnalysisOutputSchema,
        },
      },
    );

    return auditAnalysisOutputSchema.parse(response.object);
  },
});

export const intentFrameAuditWorkflow = createWorkflow({
  id: "intentframe-audit-workflow",
  inputSchema: workflowInputSchema,
  outputSchema: auditAnalysisOutputSchema,
})
  .then(analyzeScreenshotsStep)
  .commit();

export interface AnalyzeScreenshotsInput {
  url: string;
  goal: string;
  desktopBuffer: Buffer;
  mobileBuffer: Buffer;
}

export interface AnalyzeScreenshotsResult {
  analysis: AuditAnalysisOutput;
  modelUsed: string;
}

/**
 * Runs the Mastra visual usability analysis workflow against real desktop
 * and mobile PNG captures and returns Zod-validated findings.
 */
export async function analyzeScreenshotsWithMastra(
  input: AnalyzeScreenshotsInput,
): Promise<AnalyzeScreenshotsResult> {
  const modelUsed = getConfiguredModelId();

  if (!hasVisionModelCredentials()) {
    throw new Error(
      "Missing GOOGLE_GENERATIVE_AI_API_KEY (or GOOGLE_API_KEY). Add it to .env.local to run live Mastra vision analysis.",
    );
  }

  const run = await intentFrameAuditWorkflow.createRun();
  const result = await run.start({
    inputData: {
      url: input.url,
      goal: input.goal,
      desktopPngBase64: input.desktopBuffer.toString("base64"),
      mobilePngBase64: input.mobileBuffer.toString("base64"),
      desktopWidth: VIEWPORT_DIMENSIONS.desktop.width,
      desktopHeight: VIEWPORT_DIMENSIONS.desktop.height,
      mobileWidth: VIEWPORT_DIMENSIONS.mobile.width,
      mobileHeight: VIEWPORT_DIMENSIONS.mobile.height,
    },
  });

  if (result.status !== "success") {
    const errDetail =
      result.status === "failed"
        ? result.error?.message ?? "Workflow execution failed."
        : `Workflow ended with unexpected status: ${result.status}`;
    throw new Error(`Mastra analysis failed: ${errDetail}`);
  }

  const parsed = auditAnalysisOutputSchema.parse(result.result);
  return {
    analysis: parsed,
    modelUsed,
  };
}
