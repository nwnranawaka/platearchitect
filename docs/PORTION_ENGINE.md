# PORTION ENGINE

**Status:** Phase 1 gate IMPLEMENTED (portion-completeness validation + repair semantics documented) · Phase 3 quantity-derived engine DESIGNED

## V1 reality (forensic audit §9)
Nutrition numbers scaled by k∈[0.6,1.4]; ingredient amounts are free text; auto-repair rescales only `g|ml` patterns on off-band days (0.75–1.35). Cooked/raw not modeled; no household-measure system.

## Phase 1 additions (shipped)
- **PORTION_COMPLETENESS audit check** (`audit-engine.ts`, check 28): every delivered meal must have ≥1 ingredient with a non-blank amount; AI meals with all-blank amounts fail (major).
- **MEAL_ROLE_VALIDITY audit check** (check 29): slot×role hard matrix + culture-pack membership for local users (unknown/locality-violating AI dishes fail).
- Repair semantics preserved unchanged (no numeric behavior change without ADR).

## Phase 3 design (not implemented)
Per-ingredient structured quantities: `{ foodItemId, grams, householdMeasureId, preparationState(raw|cooked), yieldFactor }`. Recipe gains `yieldServings, servingGrams, minServings, maxServings, servingIncrement`.
Deterministic **discrete bounded optimizer** (TypeScript, Workers-compatible): enumerate/beam-search allowed serving combinations per meal to minimize weighted objective (kcal deviation, protein deviation, macro distance, culture fit, preference, repetition, prep burden, cost when enabled, ingredient reuse when enabled) under hard constraints (allergy, diet, role, culture, serving bounds). Hard constraints outrank score. No external solver service in Phase 3; benchmark before considering one.
Display contract: grams + household measure; nutrition computed from quantities × per-100g values — never the reverse.
