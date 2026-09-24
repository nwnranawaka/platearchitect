# NUTRITION ENGINE V2 — Design & Status

**Status:** Phase 1 IMPLEMENTED (this branch) · Phases 2-6 DESIGNED, not implemented
**Source evidence:** `docs/PLATEARCHITECT_GENERATOR_FORENSIC_AUDIT.md` §1, §18

## What V1 is (unchanged facts)
Two-engine generator: instant deterministic DB baseline (`plan-builder.ts`) + poll-driven AI upgrade (`plan-upgrade.ts` → `ai-engine.ts` → GLM-4.6) gated at `audit.passed && score ≥ max(baseline,70)`. 27 numeric/regex audit checks. One flat `Recipe` table. Full detail: forensic audit §3.

## V2 target architecture (evolutionary — no destructive rewrite)
```
Profile → computeTargets (nasm.ts, PRESERVED)
        → CulturePack(country, cuisinePref)            [Phase 4 — SRI_LANKA_V1 shipped in Phase 1 form]
        → CandidateFilter (diet/allergy/cook-time/ROLE/CULTURE — hard, pre-selection)
        → Deterministic Composer (slots, templates, rotation, repetition cap)  [Phases 3-4 extend]
        → PortionEngine (grams from quantities, bounded discrete optimizer)    [Phase 3]
        → Validation Rings 0-6 (existing 27 checks + role + culture + portion + practicality)
        → Safe-Ship Gate (safety-critical blocks; fallback ladder)             [Phase 1 core]
        → AI layer (candidate-ID selection, explanations, coaching only)       [Phase 1: selection schema]
```

## Phase status board
| Phase | Scope | Status |
|---|---|---|
| 0 | Continuity: docs, branch, checkpoint, snapshot | **IMPLEMENTED** (this branch) |
| 1 | Hardening: roles, slot/role validator, culture hard filter, repetition, AI-ID selection, portion gate, safe-ship gate, regression tests | **IMPLEMENTED** (see TEST_MATRIX) |
| 2 | FoodItem / RecipeV2 / RecipeIngredient additive schema | DESIGNED (ADR-0006), not implemented |
| 3 | Portion Engine 2.0 (quantity-derived nutrition, discrete bounded optimizer) | DESIGNED |
| 4 | Cultural meal grammar templates (composed SL meals) | PARTIALLY shipped (role + pack v1 as hard filters; templates later) |
| 5 | SL food data program (provenance pipeline) | DOCUMENTED (FOOD_DATA_PROVENANCE.md) |
| 6 | Validation rings 0-6 | Rings 0-1+portion shipped; rings 2b-6 incremental |
| 7+ | Safety expansion, learning, family, voting, grocery, pantry, budget, AI roles, PSEO, shadow engine, release gates | DESIGNED (MIGRATION_PLAN.md) |

## Hard invariants introduced in Phase 1 (enforced by tests)
1. `cuisinePref=local` + SL ⇒ only `country='Sri Lanka'` candidates can appear in the plan.
2. CONDIMENT / LEAFY_SIDE / BEVERAGE can never occupy any slot standalone; STAPLE-only cannot satisfy lunch/dinner; snack slot requires role SNACK.
3. Swap options for a slot come only from that exact slot; empty ⇒ explicit `no_valid_candidates` (never cross-slot borrowing).
4. A recipe is used ≤ `MAX_USES_PER_WEEK` (2) times; the protein top-up pass cannot exceed this.
5. AI drafts are **recipe-ID selections** from server-filtered candidates; unknown IDs are rejected and the audited DB day is kept.
6. Every delivered meal carries ≥1 non-blank ingredient quantity, or the day is flagged/rep_legitimately blocked.
7. Safety-critical audit failures (allergen, diet, calorie floor, target-vs-BMR, protein safety) block delivery; the deterministic safe-retry ladder runs first.

## Deliberately unchanged in Phase 1
`nasm.ts` formulas (regression-tested), slot shares 25/30/30/15, MealPlan persistence shape, API contracts, paid gating, pricing, auth, swap UX.
