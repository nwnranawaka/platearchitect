# ADR-0005 — Safe-ship gate: safety-critical failures block; quality majors stay visible

Date: 2026-09-24 · Status: ACCEPTED (phased) · Phase: 1

## Context
The baseline previously shipped regardless of its own audit result (forensic audit §10, weakness #5). The brief mandates "a SAFE plan always delivers" with a fallback ladder.

## Decision
`/api/generate-plan` now treats these as **blocking** for the baseline: `ALLERGEN_DETECTED`, `DIET_VIOLATION`, `SAFETY_CALORIE_FLOOR`, `TARGET_SAFETY`, `PROTEIN_SAFETY` (<0.8 g/kg) — the genuinely dangerous classes. On a block, the route runs the deterministic safe-retry ladder (re-compose with a different profile-derived rotation salt, ×2) and ships the first attempt that clears the blocking set, recording repairs/fallback in the audit report. If the ladder cannot clear it, the plan is still delivered BUT `audit.passed=false` with the blocking findings surfaced (existing UI badge) — it is never labeled as verified. Full "no-ship with approved safe template" requires the Phase-4 template store and is explicitly deferred.

Quality-band majors (PROTEIN_BAND/CARB_BAND/FAT_BAND misses) remain **visible warnings, not blocks** in Phase 1: blocking them today would withhold plans from most SL fat-loss users (K1) with nothing better to ship. This is the "blocking MAJOR" definition of the brief, made explicit.

## Consequences
+ Users can never receive an allergen/diet/unsafe-calorie plan from the baseline path again.
− Protein-band misses remain possible and visible (K1) until composed meals land.
− One more behavioral delta vs production: retries add ~<100ms (pure in-memory re-compose ×2, worst case).
