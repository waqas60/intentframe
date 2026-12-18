import type {
  ComparisonSummary,
  FindingCategory,
  FindingViewport,
} from "./audit-types";

export interface ComparableFinding {
  id: string;
  category: FindingCategory;
  viewport: FindingViewport;
  title: string;
  fingerprint: string;
}

export interface FindingMatch {
  currentFindingId: string;
  previousFindingId: string;
}

export interface AuditComparisonResult {
  matches: FindingMatch[];
  stillDetectedCurrentIds: string[];
  noLongerDetectedPreviousIds: string[];
  newlyDetectedCurrentIds: string[];
  summary: Omit<ComparisonSummary, "confirmedFixed">;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "or",
  "that",
  "the",
  "this",
  "to",
  "with",
  "page",
  "site",
  "website",
  "visitor",
  "visitors",
  "users",
  "user",
  "missing",
  "unclear",
  "poor",
  "lack",
  "lacks",
  "hard",
  "low",
  "weak",
]);

export function tokenizeIssueText(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));

  // Deduplicate while keeping deterministic order
  return Array.from(new Set(normalized)).sort();
}

/**
 * Generates a deterministic fingerprint from normalized category, viewport,
 * and core issue tokens extracted from the finding title.
 */
export function buildFindingFingerprint(input: {
  category: FindingCategory;
  viewport: FindingViewport;
  title: string;
}): string {
  const tokens = tokenizeIssueText(input.title).slice(0, 5);
  const slug = tokens.length > 0 ? tokens.join("-") : "general";
  return `${input.category}::${input.viewport}::${slug}`;
}

function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function viewportsOverlap(a: FindingViewport, b: FindingViewport): boolean {
  if (a === b) return true;
  return a === "both" || b === "both";
}

/**
 * Deterministic application-code comparison between previous and current findings.
 * Phase 1: exact fingerprint match.
 * Phase 2: same category + overlapping viewport + token Jaccard similarity >= 0.4.
 *
 * Intentionally conservative: never claims an issue is fixed, only marks unmatched
 * previous findings as "no longer detected in this audit".
 */
export function compareAuditFindings(
  previousFindings: readonly ComparableFinding[],
  currentFindings: readonly ComparableFinding[],
): AuditComparisonResult {
  const matchedPrevious = new Set<string>();
  const matchedCurrent = new Set<string>();
  const matches: FindingMatch[] = [];

  // Phase 1: Exact fingerprint matches
  for (const curr of currentFindings) {
    const exactPrev = previousFindings.find(
      (prev) =>
        !matchedPrevious.has(prev.id) && prev.fingerprint === curr.fingerprint,
    );
    if (exactPrev) {
      matchedPrevious.add(exactPrev.id);
      matchedCurrent.add(curr.id);
      matches.push({
        currentFindingId: curr.id,
        previousFindingId: exactPrev.id,
      });
    }
  }

  // Phase 2: Scored fuzzy token match within same category & overlapping viewport
  interface Candidate {
    currId: string;
    prevId: string;
    score: number;
  }
  const candidates: Candidate[] = [];

  for (const curr of currentFindings) {
    if (matchedCurrent.has(curr.id)) continue;
    const currTokens = tokenizeIssueText(curr.title);

    for (const prev of previousFindings) {
      if (matchedPrevious.has(prev.id)) continue;
      if (prev.category !== curr.category) continue;
      if (!viewportsOverlap(prev.viewport, curr.viewport)) continue;

      const prevTokens = tokenizeIssueText(prev.title);
      const tokenScore = jaccardSimilarity(currTokens, prevTokens);
      const viewportBonus = prev.viewport === curr.viewport ? 0.1 : 0;
      const score = tokenScore + viewportBonus;

      if (tokenScore >= 0.34 && score >= 0.4) {
        candidates.push({ currId: curr.id, prevId: prev.id, score });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  for (const candidate of candidates) {
    if (
      matchedCurrent.has(candidate.currId) ||
      matchedPrevious.has(candidate.prevId)
    ) {
      continue;
    }
    matchedCurrent.add(candidate.currId);
    matchedPrevious.add(candidate.prevId);
    matches.push({
      currentFindingId: candidate.currId,
      previousFindingId: candidate.prevId,
    });
  }

  const stillDetectedCurrentIds = matches.map((m) => m.currentFindingId);
  const noLongerDetectedPreviousIds = previousFindings
    .filter((prev) => !matchedPrevious.has(prev.id))
    .map((prev) => prev.id);
  const newlyDetectedCurrentIds = currentFindings
    .filter((curr) => !matchedCurrent.has(curr.id))
    .map((curr) => curr.id);

  return {
    matches,
    stillDetectedCurrentIds,
    noLongerDetectedPreviousIds,
    newlyDetectedCurrentIds,
    summary: {
      stillDetected: stillDetectedCurrentIds.length,
      noLongerDetected: noLongerDetectedPreviousIds.length,
      newlyDetected: newlyDetectedCurrentIds.length,
    },
  };
}
