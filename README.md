# Personal Finance Planner

A local-first, offline-capable personal finance PWA for Nigeria. The app initializes empty, guides setup through a six-step onboarding studio, and uses deterministic TypeScript math for balances and planning. Cloud sync and AI are optional.

## Architecture

- `src/App.tsx`: onboarding gate and responsive route shell.
- `src/components/onboarding/`: six-step onboarding studio.
- `src/components/ui/`: shared water-glass components and accessibility primitives.
- `src/components/layout/`: desktop rail, mobile floating navigation, and more-routes sheet.
- `src/components/entry/`: money entry and receipt/statement review.
- `src/components/ai/ChatDrawer.tsx`: conversational planner help with deterministic offline responses and advisory-only OpenRouter chat.
- `src/pages/`: overview, ledger, budgets, bills, goals, debts, reports, and data tracker.
- `src/db/`: Dexie IndexedDB schema and strict empty-state defaults.
- `src/store/useFinanceStore.ts`: atomic local mutations and sync queue writes.
- `src/lib/`: temporal, finance, pattern, backup, PII, OCR/PDF, CSV, OpenRouter, and Supabase logic.
- `supabase/migrations/001_finance_schema.sql`: owner-only tables and RLS policies.
- `public/`: PWA manifest, icons, service-worker headers, and SPA fallback.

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

OpenRouter keys are entered in the app UI and stored only in browser `localStorage`. They are excluded from backups and Supabase records. Cloud sync defaults off.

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

1. Create an OpenRouter account and obtain a client key.
2. Enter the key in Onboarding or Settings. It remains only in `localStorage`.
3. Use privacy controls appropriate for your use case. Free endpoints may route prompts to providers that log or train.
4. Keep prompt logging disabled for sensitive summaries where account privacy controls allow it.
5. Use the editable model override or the default `openrouter/free` fallback.
6. The app still builds plans offline; OpenRouter is optional.
7. Planner chat uses an OpenRouter key saved in this browser, or provides a deterministic offline summary. It sends only aggregate planner totals and scrubbed chat text, and can explain or draft ideas but never changes financial records. A Cloudflare secret is not exposed to the static frontend.

Free routing has request limits and billing guards. HTTP 402 can indicate exhausted credit or a negative balance. HTTP 429 means the request ceiling was reached.

## Cloudflare Pages setup

1. Connect the GitHub repository in Cloudflare Pages.
2. Set build command to `npm run build`.
3. Set output directory to `dist`.
4. Set `VITE_SUPABASE_URL` and one public key variable if cloud sync is used.
5. Deploy normally. The Pages-only `_redirects` file contains `/* /index.html 200` as the SPA fallback.
6. Do not add a root `404.html` or a second catch-all redirect.

For Workers Static Assets, set the build command to `npm run build` and the deploy command to `npm run deploy:workers`. The deploy script temporarily omits `dist/_redirects` because Workers Static Assets rejects the Pages catch-all fallback as an infinite redirect; the source file remains available for Pages deployments, while Wrangler's `not_found_handling` serves the SPA. The Cloudflare dashboard must deploy the built `dist` assets rather than its default Hello World worker.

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
