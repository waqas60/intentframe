# Hackathon log

- **Project:** IntentFrame
- **Event:** Build Break
- **What it does:** Audits a public website against an intended visitor action using real Firecrawl desktop and mobile PNG screenshots, structured Mastra AI vision findings, Convex File Storage, and deterministic before/after comparison.
- **Live app:** not deployed
- **Repo:** none
- **Frontend:** not deployed
- **Convex deployment:** https://quirky-pheasant-967.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl, mastra
- **Convex features:** schema, tables, indexes, queries, mutations, internal queries, internal mutations, HTTP actions, file storage, realtime queries, typed env
- **Auth:** none
- **AI models:** google/gemini-3.8-flash
- **Started:** 2026-12-18T21:03:11Z
- **Last updated:** 2026-12-19T09:16:09Z

## Partner evidence

- **Convex:** schema, indexes, queries, mutations, internal queries/mutations, HTTP actions, file storage, typed env config, and realtime `useQuery` subscriptions (`convex/convex.config.ts`, `convex/schema.ts`, `convex/audits.ts`, `convex/internal.ts`, `convex/http.ts`, `convex/validators.ts`, `components/AuditPageClient.tsx`, `components/HistoryView.tsx`)
- **Firecrawl:** fresh `/v2/scrape` desktop (`1440×900`) and mobile (`390×844`) PNG capture via `@mendable/firecrawl-js`, separate Firecrawl and target HTTP status verification, immediate PNG download and signature/dimension validation before uploading to Convex File Storage (`lib/firecrawl.ts`, `lib/screenshot-provider.ts`, `lib/audit-runner.ts`)
- **Mastra:** workflow and vision agent calling `google/gemini-3.8-flash` with Zod-validated structured output over the exact desktop and mobile PNGs stored in Convex (`lib/mastra-audit.ts`, `lib/schemas.ts`, `lib/audit-runner.ts`)

## Log

### 2026-12-18 - 498283b
Scaffolded the Next.js App Router, React, TypeScript, Tailwind, and Convex workspace with strict TypeScript config, external server package settings for server dependencies, and `.env.example` placeholders (`package.json`, `next.config.ts`, `tsconfig.json`, `.env.example`).

### 2026-12-18 - 4a911aa
Added the Convex data model with `sites`, `audits`, immutable `findings`, `findingComparisons`, and `findingResolutions` tables plus indexes, public queries/mutations scoped by unguessable site tokens, internal workflow mutations/queries, and bearer-authenticated HTTP actions with PNG file storage uploads. Convex features: schema, tables, indexes, queries, mutations, internal queries, internal mutations, HTTP actions, file storage (`convex/schema.ts`, `convex/validators.ts`, `convex/audits.ts`, `convex/internal.ts`, `convex/http.ts`).

### 2026-12-18 - 2369f1d
Implemented server-side SSRF validation (blocking non-HTTP(S) schemes, embedded credentials, localhost/internal hostnames, private/loopback/link-local IPv4 and IPv6, metadata endpoints, obfuscated IPv4 literals, private DNS records, and unsafe redirects), an optional Anchor Browser adapter over Playwright CDP with guaranteed session deletion (currently inactive by default), deterministic finding fingerprinting and comparison, and the async audit runner (`lib/url-security.ts`, `lib/anchor-browser.ts`, `lib/comparison.ts`, `lib/convex-internal.ts`, `lib/audit-runner.ts`).

### 2026-12-18 - 943f483
Built the Mastra visual usability agent and workflow targeting `google/gemini-3.8-flash` (overridable via `MASTRA_MODEL`) with Zod-validated structured JSON output capped at five screenshot-backed findings, plus `/api/audits/start` and `/api/health` Next.js route handlers (`lib/mastra-audit.ts`, `lib/schemas.ts`, `app/api/audits/start/route.ts`, `app/api/health/route.ts`).

### 2026-12-18 - 1b20d18
Built the landing page with an illustrative product preview, live 7-stage audit progress view, audit report view with viewport-linked findings and manual fix confirmations, and history/comparison page using Convex reactive `useQuery` subscriptions (`app/page.tsx`, `app/audits/[id]/page.tsx`, `app/history/page.tsx`, `components/AuditForm.tsx`, `components/ProductPreview.tsx`, `components/ScreenshotTabs.tsx`, `components/FindingCard.tsx`, `components/AuditProgressView.tsx`, `components/AuditReportView.tsx`, `components/HistoryView.tsx`).

### 2026-12-18 - 60d287d
Added Vitest unit tests verifying URL SSRF blocking (syntax, DNS, redirects, loops), Anchor Browser `try/finally` session cleanup, Mastra Zod output bounds/enums, and deterministic finding comparison (`vitest.config.ts`, `tests/url-security.test.ts`, `tests/workflow-and-comparison.test.ts`).

### 2026-12-19 - 9f565ec
Deployed Convex functions, schema, and `INTENTFRAME_INTERNAL_SECRET` to `https://quirky-pheasant-967.convex.cloud` after declaring typed env in `convex/convex.config.ts` and switching `convex/http.ts` to `env.INTENTFRAME_INTERNAL_SECRET`. Verified HTTP auth (401 unauthenticated), two-audit comparison, immutability, manual fix confirmation/revocation, and wrong-token denial. Added clearer 401/402 error handling, raised the audit route `maxDuration` to 300s, and fixed mobile wrapping in the sample preview header and footer. Convex features: typed env, schema, indexes, queries, mutations, internal queries, internal mutations, HTTP actions, file storage, realtime queries (`convex/convex.config.ts`, `convex/http.ts`, `lib/audit-runner.ts`, `app/api/audits/start/route.ts`, `components/ProductPreview.tsx`, `components/SiteFooter.tsx`).

### 2026-12-19 - 2512695
Replaced the blocked Anchor Browser default with Firecrawl `/v2/scrape` (`@mendable/firecrawl-js`) as the primary screenshot provider (`SCREENSHOT_PROVIDER=firecrawl`), keeping Anchor strictly optional/inactive behind `SCREENSHOT_PROVIDER=anchor`. Captures fresh (`maxAge: 0`, `storeInCache: false`) desktop (`1440×900`) and mobile (`390×844`) PNGs, verifies target `metadata.statusCode` separately from Firecrawl API success, validates PNG signature/dimensions and redirects, uploads PNG bytes directly to Convex File Storage, and adds `captureProvider` tracking plus Firecrawl unit tests (24/24 tests passing). Verified two full live end-to-end audits on `https://www.convex.dev/` with real Firecrawl PNGs stored in Convex, real Mastra `google/gemini-3.8-flash` findings (4 then 3), live comparison UI, and live `Confirm fixed`/`Undo fixed` mutations (`lib/firecrawl.ts`, `lib/screenshot-provider.ts`, `lib/audit-runner.ts`, `convex/schema.ts`, `convex/internal.ts`, `convex/audits.ts`, `app/api/health/route.ts`, `components/AuditReportView.tsx`, `tests/firecrawl.test.ts`).
