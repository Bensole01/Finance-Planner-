# Copilot Instructions

This repository implements Personal Finance Planner Version 3.0. Preserve all ten hard guardrails:

1. First launch is strictly empty; only the personal workspace and macro settings are initialized. Never seed demo finances.
2. Store no legal names, addresses, routes, schools, degrees, side businesses, or other personal identifiers.
3. Use dynamic Africa/Lagos temporal context and UTC audit timestamps. Never hardcode runtime dates or planning years.
4. Enforce historical balance snapshots: transactions before an account `balanceAsOf` cannot mutate live balances.
5. Keep financial math deterministic and unit-tested. AI may explain or draft, never calculate or activate plans directly.
6. Use the shared water-glass tokens and no manual theme toggle. Preserve contrast and focus behavior.
7. Lazy-load PDF/OCR dependencies, compress images locally, scrub PII, and keep the OpenRouter key local-only.
8. Use only publishable/anon Supabase keys; never add or reference private credentials in frontend or deploys.
9. Export `schemaVersion: "3.0"` and migrate `"2.1"` backups.
10. Use editable OpenRouter routing with an offline deterministic fallback.

Folder conventions: domain math in `src/lib`, types in `src/types`, IndexedDB in `src/db`, state in `src/store`, UI in `src/components`, routes in `src/pages`, SQL in `supabase/migrations`, and synthetic test data only in `tests/fixtures`.
