# INDEPENDENT_RECONCILIATION — the 24/29, 26/29 and 29/29 audit states
Produced 2026-10-27 · harness: `.zscripts/reproduce-audit.mjs` (real engine, committed
171-recipe snapshot, zero production contact) · live confirms on production.

## What the numbers mean
`X of Y checks passed` counts NAMED CHECKS (29 total in `AUDIT_CHECK_NAMES`). One named
check fails if ANY of the 7 days violates it — a week with protein short on all 7 days
still fails exactly ONE named check (PROTEIN_BAND). Day-level issues roll up; the count
alone is neither safe nor unsafe — the individual checks decide.

## Reconciled states (all reproduced)
| State | Where seen | Named checks failing | Underlying issues | Severity |
|---|---|---|---|---|
| **24/29** | V3 demo video (~76s), demo profile 2,112 kcal/172 g P | PROTEIN_BAND, CARB_BAND, FAT_BAND, +2 (variety-class) | protein 73–104 g/day vs 172 g; carbs/fat ±15% drift | 0 critical, majors+minors only |
| **26/29** | V3 release report, same profile post-plate-replace | PROTEIN_BAND, CARB_BAND, FAT_BAND | plate replacement improved day-1 protein → same 3 named checks still failing on other days | 0 critical |
| **27/29** | V3.1 production replace (2519/158 maintenance, 2026-10-27) | 2 named | rotation-tail protein/carb drift | 0 critical, majors only |
| **29/29 (passed)** | V3.1 maintenance persona (harness + live) | none | — | clean |

## Root cause + fix (P1-6)
The 172 g target at 2,112 kcal = **40+ g protein per 100 kcal** — g/kg-legal but not
expressible by real plates inside the audited calorie band. Fixes (commits 9fa3c6d,
599dc4c, d324c81b deploy):
1. **Pool depth**: +18 documented Sri Lankan high-protein rows (`slk-p01…p18`, T2 USDA /
   T3 curated provenance in `scripts/seed-v31-protein.mjs`; kcal ≡ 4P+4C+9F asserted;
   Sinhala codepoint-guarded). Remote D1 now 171 recipes.
2. **Energy-expressibility cap**: protein ≤ 35% of target calories (`nasm.ts`); surplus
   reassigned to carbs/fat. Golden vectors updated + a 5-diet×3-goal regression test.
3. **Measured-pool floors**: vegan 1.35 g/kg, vegetarian fat-loss 1.55 cap (same
   documented pattern that already existed for vegan 1.7).
4. **Builder**: protein-dynamic slot shares, breakfast joins the top-up, deep-deficit
   anchor scaling, protein-aware 2-pass auto-repair (calories transferred WITHIN the day,
   bounded k≤1.35, logged), PROTEIN_SAFETY builder guarantee (0.8 g/kg hard floor).
5. **Real bugs found & fixed by the new safety tests**: vegan regex false-positived
   "Soya Meat" dishes (added `(?<!soya )` exception — same pattern as the existing
   peanut-butter exception); vegan tail days shipped below the 0.8 g/kg protein safety
   floor (blocking class) — now guaranteed at build time.

## Before / after (persona matrix, `.zscripts/persona-matrix.mjs`)
| Persona | Before (P delivered vs target) | After | Majors |
|---|---|---|---|
| SL maintenance omnivore | 142–214 vs 158 | 148–199, **PASSES 0 majors (score 94–98)** | 0 ✓ |
| SL mixed | ~1 major | 153–222, **PASSES 0 majors (84)** | 0 ✓ |
| SL fat-loss omnivore | 73–104 vs 156 (all 7 days failing) | 92–134 vs capped 134; days 1–2 in band | 5 → safety-clean, disclosed |
| Vegetarian fat-loss | 54–85 vs 126 | 65–84 vs right-sized 93 | 7 → 3, safety-clean, disclosed |
| Vegan | 46–72 vs 111 | 49–93 vs right-sized 111 | 10 → 8, **0 blocking findings** |

**Blocking (critical) findings: 0 across every persona** — the safe-ship classes
(allergen, diet violation, calorie floor, target safety, protein safety) are clean.

## User-facing representation (P0-1b)
`AuditStatusBanner.tsx` replaced the single green banner with three honest states:
1. all pass → "passed every safety and quality check" + 29/29;
2. majors, no criticals → amber "Safe to follow — with quality notes", plain-language
   issue wording + a concrete action, minors summarized; NEVER "passed";
3. any critical → red failure state with the exact issues and next step.
Regression: `tests/v31-nutrition-gates.test.mjs` (clean-pass persona + safety classes).

## Claim-count reconciliation (P1 #9)
Gate count is single-sourced (`audit-meta.ts` = 29 = `AUDIT_CHECK_NAMES.length`,
test-enforced); all live copy (EN/SI/metadata) verified 29 — the auditor's "web-indexed
27" was a ~2-week-old crawler snapshot of the pre-V3 deploy, confirmed fixed on live
uncached HTML.
