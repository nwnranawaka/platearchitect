# PROJECT STATE

**Updated:** 2026-09-24 · **Branch:** `feature/nutrition-engine-v2-phase1` · **Production:** UNTOUCHED (no deploy, no D1 writes)

## Now
- Forensic audit complete: `docs/PLATEARCHITECT_GENERATOR_FORENSIC_AUDIT.md` (evidence base).
- Phase 0 (continuity) COMPLETE: docs set, ADRs, checkpoint `13bc8c6` / tag `checkpoint-pre-phase-1-20260924`, local D1 snapshot, baseline builds green.
- Phase 1 (hardening) COMPLETE on this branch: meal roles, slot/role validator, culture hard filter (SRI_LANKA_V1), repetition cap, AI candidate-ID selection, portion-completeness gate, safe-ship gate + deterministic safe retry, vegetarian fish-text guard, node:test golden suite (12 cases; 10 implemented, 2 deferred by design). All local gates verified at commit time: **npm test 41/41 PASS · tsc clean · eslint clean · cf:build exit 0**. The test suite also exposed and fixed a real pre-existing bug: the audit allergen synonym map never engaged for the UI ids nuts/egg (key mismatch vs peanut/tree nuts/eggs) — satay-class dishes could slip a nut allergy; canonical alias union added.

## Next (in order)
1. Architect review of ADR-0004 data-fix SQL + K1/K10 accepted risks.
2. Phase 2: additive FoodItem/RecipeV2 schema (ADR-0006) behind dual-write.
3. Staging environment → run the 15 legacy live suites + shadow engine (Phase 16) before ANY production proposal.

## Facts ops must know
- Production code now has a real Git baseline for the first time since 2026-09-07 (checkpoint tag).
- Local tests never touch network or production; `npm test`.
- `nasm.ts` formulas are golden-locked; changes require ADR + golden-vector update.
