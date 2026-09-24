# ADR-0002 — Culture as a hard generation constraint for LOCAL users

Date: 2026-09-24 · Status: ACCEPTED · Phase: 1

## Context
+10/+6 scoring bonuses let macro-fit evict the entire local cuisine (runtime-verified: ceviche 7/7 lunches for a Colombo user; 0/7 rice lunches). The brief mandates culture as structured data and a hard constraint when cuisinePref=local.

## Decision
`src/lib/culture.ts` defines CulturePacks. For a country with a pack and `cuisinePref='local'`: candidates are hard-restricted to the pack's countries (SL ⇒ `country='Sri Lanka'`). MIXED: legacy scoring + ≤1 international meal/day cap. WESTERN: legacy behavior. Countries without a pack keep legacy behavior entirely (no regression for other markets).

## Consequences
+ Sri Lankan plans are structurally incapable of serving ceviche-class meals.
− Smaller pools make some numeric bands harder (K1: protein band on fat-loss). Accepted: cultural realism is the product promise; composed-meal templates (Phase 4) close the protein gap properly.
− SL keto remains pool-poor (3 dinner plates) — snack slot may be omitted rather than role-invalid filled. Accepted and documented.
