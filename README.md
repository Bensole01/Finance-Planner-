# Personal Finance Planner

A local-first, offline-capable personal finance PWA for Nigeria. The app initializes empty, guides setup through a six-step onboarding studio, and uses deterministic TypeScript math for balances and planning. Cloud sync and AI are optional.

## Architecture

- `src/App.tsx`: onboarding gate and responsive route shell.
- `src/components/onboarding/`: six-step onboarding studio.
- `src/components/ui/`: shared surface, typography, and accessibility primitives.
- `src/components/layout/`: desktop rail, mobile floating navigation, and more-routes sheet.
- `src/components/entry/`: money entry and receipt/statement review.
- `src/components/ai/ChatDrawer.tsx`: conversational planner help with deterministic offline responses and advisory-only OpenRouter chat.
- `src/pages/`: overview, ledger, budgets, bills, goals, debts, reports, and data tracker.
- `src/db/`: Dexie IndexedDB schema and strict empty-state defaults.
- `src/store/useFinanceStore.ts`: atomic local mutations and sync queue writes.
- `src/lib/`: temporal, finance, pattern, backup, PII, OCR/PDF, statement import, OpenRouter, and Supabase logic.
- `worker/index.ts`: Cloudflare-hosted chat proxy; the OpenRouter key is read only from a Worker secret.
- `supabase/migrations/001_finance_schema.sql`: owner-only tables and RLS policies.
- `public/`: PWA manifest, icons, service-worker headers, and SPA fallback.

## Visual system

The interface follows the operating system color scheme and uses opaque, low-contrast surfaces rather than glass effects. Layout color is approximately 70% canvas, 25% surface, and 5% restrained accent; semantic positive/negative colors are reserved for financial status. Headings use a system serif, body text uses the native sans-serif stack, and currency values use tabular numerals. Focus indicators remain visible in both themes.

## Local development

```bash
npm install
npm run dev
```

Vite serves the app locally with HTTPS-like PWA development behavior where supported.

```bash
npx tsc --noEmit
npm run test
npm run build
npm run preview
```

The initial entry bundle intentionally excludes `pdfjs-dist` and `tesseract.js`; those dependencies load only when receipt or statement import is opened.

## Environment variables

| Name | Location | Required | Purpose |
|---|---|---:|---|
| `VITE_SUPABASE_URL` | Public build environment | No | Supabase project URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public build environment | No | Modern Supabase publishable key. |
| `VITE_SUPABASE_ANON_KEY` | Public build environment | No | Legacy fallback when a publishable key is unavailable. |

Create `.env.local` from `.env.example` for local development. Supabase values are public client identifiers and are not service credentials.

**Never** add private credentials, an OpenRouter key, a database password, or a private token to `.env.example`, frontend source, or GitHub Actions frontend variables.

Cloud sync defaults off. Planner chat never reads an OpenRouter key from browser storage or sends one in frontend requests.

## Supabase setup

1. Check active project slots. Free-tier owner/admin limits apply across organizations.
2. Create or select a dedicated project and copy its URL and publishable key.
3. In the SQL Editor, run `supabase/migrations/001_finance_schema.sql`.
4. Confirm all twelve application tables have RLS enabled and owner policies.
5. In Auth settings, set the Site URL to the deployed app origin.
6. Add exact redirect URLs for the deployed origin and local development origin.
7. Create the owner account, then disable public sign-ups.
8. Use `VITE_SUPABASE_PUBLISHABLE_KEY` when available. `VITE_SUPABASE_ANON_KEY` is supported only as a legacy fallback.
9. Enable Cloud Sync only after the migration and sign-in checks succeed.

The optional keepalive workflow is `/.github/workflows/supabase-keepalive.yml`. Add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` repository secrets. This is a lightweight RLS-safe ping and does not guarantee prevention of Free-tier project pausing.

## OpenRouter setup

1. Bind the existing OpenRouter credential to the Cloudflare Worker as `OPENROUTER_API_KEY` (for example, `npx wrangler secret put OPENROUTER_API_KEY`). Do not put it in frontend variables, source, or GitHub Actions.
2. Deploy with `npm run build && npm run deploy:workers`. The Worker proxies `/api/chat`; its API key remains server-side.
3. Planner chat sends scrubbed chat text and a compact aggregate planner snapshot. It can explain or draft ideas but never changes records. A deterministic offline response is used when the Worker is unavailable.
4. Use provider privacy controls appropriate for your use case. Free endpoints may route prompts to providers that log or train.
5. The app still builds plans offline; OpenRouter is optional. The model override is editable in Settings.

Free routing has request limits and billing guards. HTTP 402 can indicate exhausted credit or a negative balance. HTTP 429 means the request ceiling was reached.

## Cloudflare Pages setup

1. For the chat Worker, deploy with `npm run deploy:workers` after configuring Cloudflare Wrangler authentication and binding `OPENROUTER_API_KEY`.
2. GitHub Pages deployments use the workflow below and cannot execute the Worker API; chat then uses its offline response. Never add an OpenRouter key to GitHub Actions or `VITE_*` variables.
3. Optional Supabase settings are public client identifiers only.
4. The Pages-only `_redirects` file contains `/* /index.html 200` as the SPA fallback. Do not add a root `404.html` or a second catch-all redirect.

The deploy script temporarily omits `dist/_redirects` because Workers Static Assets rejects the Pages catch-all fallback as an infinite redirect; the source file remains available for Pages deployments, while Wrangler's `not_found_handling` serves the SPA.

## GitHub Pages and CI

`.github/workflows/deploy.yml` tests and builds the app and deploys `dist` as a Pages artifact. Enable GitHub Pages and select GitHub Actions as the source. Supabase variables must be public build variables only.

## Backup and recovery

Exports use `schemaVersion: "3.0"` and include workspaces, accounts, income sources, bills, budgets, goals, debts, transactions, data bundles, pattern profiles, memory notes, and settings. Version 2.1 backups are migrated during import.

Supabase Free projects have no automated backup guarantee. Export a JSON backup before migration or reset and keep a CSV copy of financial records.

## Troubleshooting

| Problem | Resolution |
|---|---|
| RLS empty reads | Confirm sign-in, the `user_id`/`auth.uid()` match, owner policies exist, and public sign-ups are disabled. |
| OpenRouter 402 | Add credit or resolve a negative balance; free models can be billing-blocked. |
| OpenRouter 429 | Wait for the request ceiling to reset or reduce request frequency. |
| Blocked free model | Enable permitted privacy options or choose an allowed model override. |
| Clock skew warning | Correct the device clock and timezone. The app requires Africa/Lagos. |
| PWA stale version | Close all app tabs, hard-refresh, and clear only the outdated PWA cache if needed. |
| IndexedDB quota error | Export a JSON backup, remove stored receipt images, and free browser storage. |
