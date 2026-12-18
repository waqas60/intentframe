# IntentFrame

**See your website through your visitor's eyes.**

IntentFrame audits a public website against its intended visitor action, identifies visual usability problems using real browser screenshots and AI vision, and checks whether those problems are still visible after improvements.

> Screenshot analysis evaluates visible usability issues relative to the goal you supply. It does not measure actual conversion rates, real user behaviour, or full WCAG accessibility compliance.

## The Problem

Website owners often know what they meant to build, but not whether a first-time visitor can quickly complete the intended action—understanding the product, requesting a demo, signing up, or finding key information.

IntentFrame renders the live site in a real cloud browser, captures desktop and mobile views, and evaluates what is visibly on screen against that single goal.

## How IntentFrame Works

1. Submit a public website URL and describe the one action a first-time visitor should complete.
2. The server validates the URL against SSRF rules (scheme, credentials, private/loopback/link-local IPv4 and IPv6 ranges, internal hostnames, cloud metadata endpoints, DNS resolution, and redirects).
3. Anchor Browser opens the site in an isolated cloud Chromium session connected via Playwright CDP, captures desktop (`1440×900`) and mobile (`390×844`) PNGs, and terminates the remote session in `try/finally`.
4. Screenshots are uploaded to Convex File Storage, and live progress updates stream to the frontend through Convex reactive queries.
5. Mastra sends both screenshots and the visitor goal to `google/gemini-3.8-flash`, returning up to five Zod-validated findings with severity, visual evidence, goal impact, and a practical suggested fix.
6. After shipping changes, run another audit for the same site. Application code compares findings deterministically using normalized fingerprints and token similarity, separating **Still detected**, **No longer detected in this audit**, and **Newly detected**. Users can manually confirm fixes without mutating original historical findings.

## Architecture

```mermaid
flowchart LR
  User["User Browser"] -->|Submit URL & Goal| NextAPI["Next.js App Router\nPOST /api/audits/start"]
  NextAPI -->|SSRF & Redirect Check| Security["lib/url-security.ts"]
  NextAPI -->|Bearer Secret| ConvexHTTP["Convex HTTP Actions\nconvex/http.ts"]
  ConvexHTTP --> ConvexDB["Convex Database\n(sites, audits, findings,\nfindingComparisons, findingResolutions)"]
  NextAPI -->|async after()| Runner["Audit Pipeline\nlib/audit-runner.ts"]
  Runner -->|Create/Delete Session\nPlaywright CDP| Anchor["Anchor Browser\n(1440x900 & 390x844 PNG)"]
  Runner -->|Upload PNGs| ConvexStorage["Convex File Storage"]
  Runner -->|Structured Vision Analysis| Mastra["Mastra Workflow & Agent\n(google/gemini-3.8-flash)"]
  Runner -->|Deterministic Fingerprint Match| Compare["lib/comparison.ts"]
  Runner -->|Status & Finalize| ConvexHTTP
  User <-->|Reactive useQuery| ConvexDB
  User -->|Load PNG URLs| ConvexStorage
```

## Technology Stack

- **Frontend / App Server:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS
- **Backend & Source of Truth:** Convex (`sites`, `audits`, `findings`, `findingComparisons`, `findingResolutions`, File Storage, HTTP Actions, reactive `useQuery`)
- **Cloud Browser Automation:** Anchor Browser (`anchorbrowser` SDK) + `playwright-core` over CDP
- **AI Workflow & Structured Output:** Mastra (`@mastra/core` Agent + Workflow) + Zod + Google Gemini (`google/gemini-3.8-flash`)
- **Testing:** Vitest

### Partner Responsibilities

1. **Convex** (`convex/schema.ts`, `convex/audits.ts`, `convex/internal.ts`, `convex/http.ts`, `convex/validators.ts`):
   - Primary database and real-time state source of truth for the 7 live audit stages (`preparing` → `opening_browser` → `capturing_desktop` → `capturing_mobile` → `analyzing` → `generating_findings` → `completed`, plus `failed`).
   - File Storage for desktop and mobile PNG captures served through `ctx.storage.getUrl()`.
   - Authenticated HTTP Actions (`INTENTFRAME_INTERNAL_SECRET`) bridging the Node.js browser/Mastra runner to trusted `internalMutation` and `internalQuery` functions.
   - Immutable historical `findings` table paired with separate `findingComparisons` and `findingResolutions` tables.
   - Reactive `useQuery` subscriptions driving live progress, reports, and history views.
2. **Anchor Browser** (`lib/anchor-browser.ts`):
   - Creates isolated cloud Chromium sessions via `Sessions.createSession()`.
   - Connects `playwright-core` via `chromium.connectOverCDP(cdp_url)` with SSRF route interception enabled on both desktop and mobile contexts.
   - Captures `1440×900` desktop and `390×844` mobile above-the-fold PNG screenshots (validated for PNG signature and 10 MiB max size).
   - Always closes Playwright and calls `Sessions.deleteSession({ path: { session_id } })` inside `try/finally`.
3. **Mastra** (`lib/mastra-audit.ts`):
   - Defines an `Agent` and a `createWorkflow` / `createStep` pipeline using `@mastra/core`.
   - Sends the user-provided goal plus both base64 PNG screenshots as multimodal inputs to `google/gemini-3.8-flash` (overridable via `MASTRA_MODEL`).
   - Enforces strict Zod validation (`auditAnalysisOutputSchema`) capping results at 5 meaningful findings without filler issues.

## Access Model (MVP)

IntentFrame does not require account creation for the MVP. Each audited site receives an unguessable 48-character hex `accessToken` generated on the server (`crypto.randomBytes(24)`).

- Report URLs include `?token=<accessToken>`, and Convex queries/mutations verify that token before returning report data, screenshot URLs, history, or allowing `confirmFindingFixed` updates.
- Your browser saves `{ siteId, accessToken, url, goal }` entries in `localStorage` (`intentframe.sites.v1`) so `/history` loads only the sites you audited in that browser without exposing a global public list of other users' audits.
- Treat full report links like bearer links: anyone holding the URL and token can open that report.

## Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required environment variables (verified against official SDK docs):

| Variable | Where set | Description |
| --- | --- | --- |
| `CONVEX_DEPLOYMENT` | `.env.local` | Auto-populated by `npx convex dev`. |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` | Convex deployment `.convex.cloud` URL (auto-populated by `npx convex dev`). |
| `CONVEX_SITE_URL` | `.env.local` | Optional override for Convex HTTP Actions host (`.convex.site`). |
| `INTENTFRAME_INTERNAL_SECRET` | `.env.local` **and** Convex env | Shared bearer secret (min 16 chars) authenticating Next.js server requests to `convex/http.ts`. |
| `ANCHORBROWSER_API_KEY` | `.env.local` | Anchor Browser API key from https://app.anchorbrowser.io/api-keys. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | `.env.local` | Google Gemini API key used directly by Mastra (`google/gemini-3.8-flash`, no Mastra Gateway key required). |
| `MASTRA_MODEL` | `.env.local` (optional) | Override the Mastra model id (default: `google/gemini-3.8-flash`). |

### 3. Connect Convex and set the internal secret

```bash
npx convex dev
```

Generate a random secret and configure it in both `.env.local` and Convex:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx convex env set INTENTFRAME_INTERNAL_SECRET <your-generated-secret>
```

### 4. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`. You can check integration readiness at `GET /api/health` (returns booleans only, never secret values).

## Testing & Verification

```bash
npm test            # Vitest unit tests (URL SSRF rules, Anchor cleanup, Mastra Zod schema, comparison)
npm run typecheck   # Strict TypeScript check (`tsc --noEmit`)
npm run lint        # ESLint
npm run build       # Typecheck + Next.js production build
```

## Limitations

- Public websites only: authenticated pages, CAPTCHAs, and bot-blocked pages are not bypassed.
- Evaluates above-the-fold desktop (`1440×900`) and mobile (`390×844`) captures only; does not crawl multi-page sites or test interactive flows.
- Screenshot comparison uses deterministic normalized fingerprints plus token overlap, not guaranteed semantic equivalence. Unmatched prior findings are always labelled **No longer detected in this audit** until manually confirmed fixed by the user.
- Live end-to-end audits require a connected Convex deployment plus `ANCHORBROWSER_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, and `INTENTFRAME_INTERNAL_SECRET`.

## Build Break

Built for [Build Break](https://buildbreak.sh) with partner stack **Convex**, **Anchor Browser**, and **Mastra**. See [hackathon.md](./hackathon.md) for the evidence-based build log.
