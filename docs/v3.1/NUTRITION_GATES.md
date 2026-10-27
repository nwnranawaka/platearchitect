# NUTRITION_GATES — gate inventory, thresholds, state transitions
Engine: `src/lib/audit-engine.ts` (29 named checks), builder guarantees in
`src/lib/plan-builder.ts`, target math in `src/lib/nasm.ts`.

## Blocking (critical) classes — a plan can NEVER ship with these (safe-ship.ts)
ALLERGEN_DETECTED · DIET_VIOLATION · SAFETY_CALORIE_FLOOR (1200F/1500M) ·
TARGET_SAFETY · PROTEIN_SAFETY (<0.8 or >3.5 g/kg).
**Status: 0 occurrences across all personas, 3 rotation salts (V3.1 regression test).**

## Major (non-blocking, user-disclosed with action)
PROTEIN_BAND (≥90% delivery) · CARB_BAND/FAT_BAND (±15%) · VARIETY · ROLE/CULTURE gates.
V3.1 changes: energy-expressibility cap (35%), measured floors, protein-aware repair,
pool +18 anchors. Clean-pass personas: maintenance (94–98), mixed (84). Remaining
majors on extreme-density fat-loss personas are disclosed in-product (amber state).

## Minor (informational)
Fiber/carb/fat drift days — summarized as "+N small notes" in the banner.

## State transitions (all regression-tested)
1. fresh plan → deterministic audit → auto-repair (rescale + V3.1 protein transfer) →
   report → banner state (pass/notes/fail).
2. swap/Smart-Plate replace → snapshot to PlanRevision → splice → full-week re-audit →
   fail-closed on criticals → persist → banner re-renders.
3. undo → restore snapshot verbatim (it was the shipped, audited state) → stack pop.
4. AI upgrade ships ONLY if audit.passed && score ≥ max(baseline, 70) (unchanged).

## Fixtures (before/after) — see INDEPENDENT_RECONCILIATION.md table
Harness scripts: `.zscripts/reproduce-audit.mjs`, `.zscripts/persona-matrix.mjs`;
committed snapshot 171 recipes (regen: `scripts/regen-recipe-snapshot.mjs`).

## Provenance rules (unchanged, re-verified)
T1 SLFDB-derived / T2 USDA FDC analog / T3 curated estimate (±20%, flagged in UI).
No LLM-generated nutrient values; the 18 new rows carry per-row source references.
