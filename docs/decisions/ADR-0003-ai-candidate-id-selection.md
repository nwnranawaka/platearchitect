# ADR-0003 — AI plans become candidate-ID selections (no free-text production meals)

Date: 2026-09-24 · Status: ACCEPTED · Phase: 1

## Context
AI days were free-text LLM inventions validated only by day-total bands; "karawala"-class meals and blank portions reached users (audit §4, §8). Principle A: AI must not be the source of nutrition truth.

## Decision
The production AI path (`plan-upgrade.ts`) now calls `selectDayCandidatesWithAI()`: the server filters role/culture/diet/allergy-valid candidates per slot and sends compact candidate tables (id, name, kcal, P/C/F, tags). The model returns `{"picks":[{"slot","recipeId"}]}`. Every ID is validated against the offered set; any unknown ID, wrong slot, or parse failure ⇒ that day keeps the audited DB baseline. Macros/portions/ingredients are then built by `recipeToMeal` — deterministic. AI text is limited to an explanation line.

The legacy free-text day generator (`generateDayWithAI`) stays in the codebase for non-shipping uses only (drafts, evals), gated behind `AI_FREE_TEXT_DRAFTS` (default off). Prompt/model version is recorded in the plan's audit repairs line.

## Consequences
+ Hallucinated dishes cannot enter production plans; portions coherent by construction.
− AI's day "creativity" is now bounded by the recipe pool; the upgrade's value shifts to selection+explanation. Phase 2/4 grow the pool (V2 entities, composed meals) to widen it honestly.
