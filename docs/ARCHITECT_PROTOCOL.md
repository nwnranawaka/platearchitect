# ARCHITECT PROTOCOL — PlateArchitect Nutrition Engine Evolution

**Status:** ACTIVE · **Created:** 2026-09-24 · **Applies to:** every change touching plan generation, food data, portions, culture, safety.

## Mission
Evolve PlateArchitect from a flat recipe + macro-fitting generator into a safe, deterministic-first, culturally intelligent nutrition platform. Evidence base: `docs/PLATEARCHITECT_GENERATOR_FORENSIC_AUDIT.md` (2026-09-24) — read before any change.

## Non-negotiable design principles
- **A. AI is never the source of nutrition truth.** Production meal identity, roles, portions, and macros are deterministic and validated. AI may explain, coach, translate, personalize language, and *select from server-provided valid candidate IDs*. AI free-text dish names never become production meals.
- **B. Culture is structured data.** `cuisinePref=local` makes the country culture pack a hard generation constraint. Mixed/international must be explicitly chosen by the user.
- **C. Meal role is a hard constraint.** A condiment cannot be a snack; a leafy side cannot be a standalone meal; a staple alone cannot satisfy lunch/dinner.
- **D. Portions must be cookable.** Displayed nutrition and ingredient quantities must correspond; grams, household measures, min/max serving.
- **E. A SAFE plan always delivers.** Never ship a plan that fails safety-critical gates. Quality-band failures are either fixed, retried via the deterministic safe ladder, or visibly flagged — never silently shipped as "verified". (Refines the legacy "plans always deliver"; see ADR-0005.)
- **F. Preserve strong existing components:** `nasm.ts` target engine, deterministic-first delivery, poll-driven plan-upgrade state machine, server-authoritative fail-closed swaps, independent audit scripts, paid delivery gating, Cloudflare Workers architecture.

## Safety rules for every session
1. Never deploy to production from this workflow; deploys are explicit, human-approved acts.
2. Never write to production D1 (no INSERT/UPDATE/DELETE against remote; no `wrangler d1 execute --remote` with mutations).
3. No destructive schema changes. Schema evolution is additive, reviewed (ADR), and applied with the documented `migrate diff` flow only.
4. Secrets only via `wrangler secret put`. Never commit `.env` / `.dev.vars`.
5. Work on `feature/*` branches; tag a rollback checkpoint before risky changes.
6. Report failures plainly; never mark work done without verification evidence (`docs/TEST_MATRIX.md` status labels).

## Status labels (release gates)
`IMPLEMENTED` → `STATIC_REVIEWED` → `UNIT_TESTED` → `INTEGRATION_TESTED` → `STAGING_VERIFIED` → `PRODUCTION_VERIFIED`. Compiling ≠ working. A feature is only as mature as the highest gate it has actually passed.

## Documentation upkeep
After each major phase: update `PROJECT_STATE.md`, `NUTRITION_ENGINE_V2.md`, `TEST_MATRIX.md`, `KNOWN_ISSUES.md`, `CHANGELOG.md`, `CURRENT_CHECKPOINT.md`, and add an ADR per significant decision (`docs/decisions/`).
