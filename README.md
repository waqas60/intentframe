# IntentFrame

**See your website through your visitor's eyes.**

IntentFrame audits a public website against an intended visitor action using fresh desktop and mobile screenshots, AI vision analysis, and deterministic before/after comparisons.

> Evaluates visible usability issues against the goal you provide. It does not measure conversion rates, real user behavior, or full WCAG compliance.

## How It Works

1. Submit a public URL and the primary action a first-time visitor should complete.
2. `lib/url-security.ts` validates the URL against SSRF rules (scheme, private/loopback/link-local IPs, metadata endpoints, DNS, and redirects).
3. **Firecrawl** captures fresh desktop (`1440×900`) and mobile (`390×844`) PNGs, verifies status codes and PNG dimensions, and uploads the bytes to **Convex File Storage**.
4. **Mastra** sends the stored screenshots and visitor goal to `google/gemini-3.8-flash`, returning up to 5 Zod-validated findings with severity, evidence, impact, and suggested fixes.
5. Re-auditing a site compares findings deterministically (`lib/comparison.ts`) into **Still detected**, **No longer detected**, and **Newly detected**, while keeping historical findings immutable.

## Architecture

Source file: [docs/architecture.excalidraw](./docs/architecture.excalidraw) (open in [excalidraw.com](https://excalidraw.com) or the VS Code Excalidraw extension).

```mermaid
flowchart LR
  Browser["User Browser\n(Next.js UI)"] -->|URL & goal| API["Next.js API\n(SSRF guard & runner)"]
  API -->|capture| Firecrawl["Firecrawl\n(Desktop & mobile PNG)"]
  Firecrawl -->|PNG bytes| Mastra["Mastra + Gemini\n(Up to 5 findings)"]
  Mastra -->|findings| Compare["Comparison\n(Deterministic diff)"]
  API -->|state & PNGs| Convex["Convex\n(DB · Storage · HTTP)"]
  Compare -->|persist diff| Convex
  Convex -.->|realtime useQuery & PNGs| Browser
```

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend & API | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS |
| Backend & Storage | Convex (database, File Storage, HTTP actions, realtime `useQuery`) |
| Screenshot Capture | Firecrawl (`@mendable/firecrawl-js` v4); optional Anchor adapter behind `SCREENSHOT_PROVIDER=anchor` |
| AI Vision Pipeline | Mastra (`@mastra/core`), Zod, Google Gemini (`google/gemini-3.8-flash`) |
| Testing | Vitest |

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and set:

| Variable | Where | Description |
| --- | --- | --- |
| `CONVEX_DEPLOYMENT` | `.env.local` | Auto-set by `npx convex dev`. |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` | Convex `.convex.cloud` URL. |
| `CONVEX_SITE_URL` | `.env.local` | Optional override for `.convex.site` HTTP actions host. |
| `INTENTFRAME_INTERNAL_SECRET` | `.env.local` & Convex | Shared bearer secret (min 16 chars) for `convex/http.ts`. |
| `FIRECRAWL_API_KEY` | `.env.local` | Firecrawl API key for PNG captures. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | `.env.local` | Google Gemini API key for Mastra. |
| `MASTRA_MODEL` | `.env.local` (optional) | Override model ID (default: `google/gemini-3.8-flash`). |

### 3. Connect Convex and set the shared secret

```bash
npx convex dev
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx convex env set INTENTFRAME_INTERNAL_SECRET <your-generated-secret>
```

### 4. Run the app

```bash
npm run dev
```

Verify integration readiness at `GET /api/health` (returns booleans only).

## Scripts

```bash
npm run dev        # Starts Convex dev and Next.js (Turbopack)
npm test           # Run Vitest unit tests
npm run typecheck  # Strict TypeScript check (tsc --noEmit)
npm run lint       # Run ESLint
npm run build      # Typecheck + production Next.js build
npm run start      # Start production server
```

## Access Model & Limitations

- **No accounts required:** Each site receives a random 48-char hex `accessToken` stored in the report URL (`?token=...`) and browser `localStorage` (`intentframe.sites.v1`).
- **Public pages only:** Authenticated, CAPTCHA-gated, or bot-blocked pages are not bypassed.
- **Above-the-fold scope:** Evaluates single desktop (`1440×900`) and mobile (`390×844`) captures; does not crawl multi-page flows.
- **Deterministic diffs:** Unmatched prior findings are marked **No longer detected** until manually confirmed fixed.
