# Repository Agent Instructions

- Follow `.github/copilot-instructions.md`.
- Use strict TypeScript and pure, unit-tested finance functions.
- Keep onboarding and runtime defaults empty of financial records.
- Never hardcode runtime date/year values or personal details.
- Never bundle OCR/PDF packages in the initial entry. Use dynamic imports.
- Never use or expose `service_role`, secret, or API keys in source or GitHub Actions frontend deploys.
- Supabase is optional and cloud sync defaults off.
- Run `npx tsc --noEmit`, `npm run test`, and `npm run build` before completing changes.
