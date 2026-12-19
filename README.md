# IntentFrame

**Audit your site and fix what matters.**

Paste any public website URL and tell IntentFrame what a new visitor should do. It takes fresh desktop and mobile screenshots, spots up to 5 clear problems, and tells you how to fix each one.

![IntentFrame landing page](./public/preview.png)

## Architecture

```mermaid
flowchart LR
  A["Browser"] --> B["Next.js API"] --> C["Firecrawl"] --> D["Mastra + Gemini"] --> E["Convex"]
```

## How It Works

1. Enter a public website URL and your visitor goal.
2. IntentFrame captures fresh desktop (`1440×900`) and mobile (`390×844`) screenshots.
3. You get up to 5 simple findings with clear fixes.
4. Make your changes and run again to see what is fixed and what is left.

## Tech Stack

- **App:** Next.js, React, TypeScript, Tailwind CSS
- **Database & Storage:** Convex
- **Screenshots:** Firecrawl
- **AI Analysis:** Mastra and Google Gemini
- **Tests:** Vitest

## Commands

```bash
npm install
npm run dev
npm test
```

*(Copy `.env.example` to `.env.local` and add your API keys before running.)*
