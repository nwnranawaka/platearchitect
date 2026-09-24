# MIGRATION PLAN — Evolutionary path from V1 to V2

**Rule:** additive first, dual-run (shadow) before cutover, no destructive rewrite, production frozen without release-gate proof.

| Phase | Deliverable | Schema impact | Risk gate |
|---|---|---|---|
| 0 ✅ | Continuity docs, branch, checkpoint tag, DB snapshot | none | — |
| 1 ✅ | Roles + slot/role validator + culture hard filter + repetition cap + AI-ID selection + portion gate + safe-ship gate + node:test golden suite | **none (code-only)** | tsc/eslint/build/tests green |
| 2 | `FoodItem, RecipeV2, RecipeIngredient, PortionUnit, DishRole, MealTemplate, CulturePackRecord, SubstitutionEdge, FoodSource` — additive tables; legacy `Recipe` untouched | ADDITIVE migration | dual-write smoke; rollback SQL prepared |
| 3 | Portion engine 2.0 over V2 entities | none | golden portion tests; V1 path preserved behind flag |
| 4 | Culture grammar templates (composed meals) | none (V2 data) | shadow vs V1 (Phase 16 metrics) |
| 5 | SL food data program (provenance pipeline, decompose 72 legacy recipes gradually) | data-only | provenance gate: no ACTIVE without source |
| 6 | Validation rings 2b-6 | none | audit-all-plans extended |
| 7 | Safety expansion (lifeStage, eligibility) | SMALL (Profile fields, additive) | legal review |
| 8 | MealFeedback learning | ADDITIVE | opt-in, no permanent blacklist |
| 9-13 | Family, voting, grocery, pantry, budget (flagged) | ADDITIVE | feature flags default-off |
| 16 | Shadow engine V1 vs V2 on 10 synthetic personas + golden constraints | none | V2 must beat V1 on culture/role/portion metrics before cutover |
| 17 | Release gates: lint/type/unit/integration/audits/staging E2E; staged rollout + rollback | — | status labels per TEST_MATRIX |

## Data-migration safety protocol (Phases 2+, when they run)
1. ADR + reviewed migration SQL (generated via `npx prisma migrate diff --from-empty --to-schema-datamodel ...` flow kept additive).
2. Apply to LOCAL first; verify counts + golden tests against local.
3. Production apply only after explicit human approval window; forward-only additive DDL (CREATE TABLE / ADD COLUMN); no DROP/RENAME/ALTER-DESTROY.
4. Rollback = application-level feature flag off (tables are additive and inert when unused).

## Frozen for Phase 1 (explicitly not done)
No production deploy · no production D1 writes · no schema migrations · no changes to `nasm.ts` formulas · no changes to pricing/auth/payments/entitlement logic.
