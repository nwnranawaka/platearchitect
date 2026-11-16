# NUTRITION_ENGINE_VALIDATION.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`

## 1. Calculation validation (audited against recognized standards)

| Component | Implementation | Standard reference | Verdict |
|---|---|---|---|
| BMR | Mifflin-St Jeor: `10·kg + 6.25·cm − 5·age`, male +5 / female −161 (`nasm.ts calcBMR`) | NASM CNC; commonly accepted most-accurate general-population equation | **PASS** |
| Activity multipliers | 1.2 / 1.375 / 1.55 / 1.725 / 1.9 (`ACTIVITY_FACTOR`) | NASM/industry standard set | **PASS** |
| TDEE | `round(BMR × factor)` | — | **PASS** |
| Calorie targets | fat_loss ×0.80 (~20% deficit), muscle_gain ×1.10, maintenance = TDEE; hard floor ≥ 1.1×BMR; audit floor 1.05×BMR; sex floors 1200/1500 kcal; deep-scan maintenance override; luteal/menstrual +80 kcal | NASM guidance (10–20% deficit band), ACSM safety floors | **PASS** |
| Protein/carb/fat | Goal splits (40/32/28 fat-loss etc.) with keto/low-carb/high-protein preference overrides; grams from kcal; g/kg floor 1.8 fat-loss / 2.0 muscle-gain / 1.6 default; vegan floor 1.35 cap 1.7 (measured pool reality, documented); veg fat-loss cap 1.55; sleep/stress +0.2; **35% protein energy-expressibility cap** (V3.1, repro-documented); keto clamp ≤30 g carbs | NASM/ACSM ranges | **PASS** (pool-reality floors documented in-code with their measurement) |
| Water | 35 ml/kg + Deep-Scan adjustments + WHO heat bonus (+0.4 L@29 °C → +1.5 L@35 °C+), applied after city weather with one retry | NASM hydration; WHO heat guidance | **PASS** |
| Allergen detection | Synonym engine + UI-id alias map (nuts/egg bug FIXED on this line, regression-tested); plant-milk false-positive guard | — | **PASS** |
| Diet compliance | Build-time tag ladder (DIET_RANK) + text guards (NON_VEGETARIAN_TEXT incl. maldive-fish, NON_HALAL pork/alcohol/mirin/sake) + audit-time regexes + swap-time fail-closed scan | — | **PASS** |
| Cooked vs raw | Smart Plate: all macros **per 100 g edible cooked**; household measures gram-anchored (serving spoon ≈ 90 g cooked rice); plan ingredients scale only `^N (g|ml)` strings during repair | FoodComposition DB conventions | **PASS** (display strings "50 g raw" untouched — honest limitation) |
| Portion scaling | slot shares 25/30/30/15 (protein-dynamic 22/33/34/11 when protein≥0.08 g/kcal); k clamp 0.6–1.4; keto carb envelope; protein top-up + PROTEIN_SAFETY builder guarantee | — | **PASS** |
| Recipe totals | kcal = 4P+4C+9F asserted at seed; MACRO_MATH gate ±15% day-level; Smart Plate derives kcal by construction (≤0.5% drift, tested) | — | **PASS** |
| Food provenance | Smart Plate tiers T1 (foodcompositiondb.lk) / T2 (USDA FDC analog) / T3 (curated ±20%, never labeled "verified"); confidence mapping honest; **Recipe table itself has NO provenance columns** (gap → ADR-0004 lineage) | FOOD_DATA_PROVENANCE.md | **PASS w/ gap noted** |
| SL coverage | 171 recipes total (snapshot-pinned), 90 Sri Lankan incl. 18 documented high-protein rows; vegan dinners, keto slots, seitan-class anchors | — | verified |

**AI review can never override deterministic hard failures**: `passed` computes from deterministic issues only (`audit-engine.ts:631-637`); blocking reads deterministic issues only (`safe-ship.ts:20-24`); AI findings can only trigger repair and blend the numeric score.

## 2. Versioned audit-gate inventory (29 — production count, single source `audit-meta.ts`)

| # | Check | Purpose | Threshold | Severity / failure behavior |
|---|---|---|---|---|
| 1 | PLAN_COVERAGE | week completeness | exactly 7 days | **critical — blocking** |
| 2 | MEAL_COMPLETENESS | ≥3 meals/day | <3 → major | repair/retry |
| 3 | SLOT_INTEGRITY | breakfast/lunch/dinner present | missing → major | repair/retry |
| 4 | CALORIE_BAND | day kcal vs target | ±8% | major → repair/rescale |
| 5 | PROTEIN_BAND | delivered ≥90% of target | <0.9× | major → protein top-up pass |
| 6 | CARB_BAND | carbs | ±15% | minor |
| 7 | FAT_BAND | fat | ±15% | minor |
| 8 | FIBER_FLOOR | fiber | <18 g | minor |
| 9 | SAFETY_CALORIE_FLOOR | energy floor | <1200 F / <1500 M | **critical — blocking** |
| 10 | PROTEIN_SAFETY | minimum protein | <0.8 g/kg | major — **blocking** |
| 11 | PROTEIN_CEILING | max protein | >3.5 g/kg | major |
| 12 | MACRO_MATH | kcal=4P+4C+9F consistency | >15% deviation | minor |
| 13 | PORTION_REALISM | meal kcal sanity | ≤0 → major; >45% day → minor | repair |
| 14 | COOKING_TIME | prep vs budget | >2×budget+10 min | minor |
| 15 | ALLERGEN_DETECTED | synonym engine scan | any hit | **critical — blocking** |
| 16 | DIET_VIOLATION | vegan/veg/pesc/halal regexes | any hit | **critical — blocking** |
| 17 | KETO_CAP | ketosis | day carbs >50 g | major |
| 18 | HYDRATION | water vs weight | <0.5× / >2× of 35 ml/kg | minor |
| 19 | TARGET_SAFETY | target vs BMR | <1.05×BMR | **critical — blocking** |
| 20 | REPETITION | variety | same dish >2×/week | minor |
| 21 | PLANT_DIVERSITY | micronutrient proxy | <max(6, 30% meals) plant-forward | minor |
| 22 | SIGNAL_OMEGA3 | mood protocol | <2 fish/omega meals (fish-allowed only) | minor (gated on deepScan) |
| 23 | SIGNAL_IRON | fatigue/anemia | <3 iron meals | minor |
| 24 | SIGNAL_THERMAL | body heat × weather | hot stack >2 spicy / cold <2 warm | minor |
| 25 | SIGNAL_DINNER_LOAD | reflux rule | dinner >40% of day | minor |
| 26 | SIGNAL_FIBER_RAMP | gut protocol | week avg <22 g | minor |
| 27 | SIGNAL_DEFICIT_GUARD | long-haul recovery | target <1.3×BMR | major (visible warning, deliberately non-blocking) |
| 28 | PORTION_MISSING | cookable quantities | no non-blank ingredient amount | major → repair |
| 29 | ROLE_SLOT_INVALID / CULTURE_MEMBERSHIP | hard slot×role matrix + SRI_LANKA_V1 culture pack (cuisinePref=local) | matrix hit / non-pack dish | major → selection retry |

Blocking set = exactly {ALLERGEN_DETECTED, DIET_VIOLATION, SAFETY_CALORIE_FLOOR, TARGET_SAFETY, PROTEIN_SAFETY} (`safe-ship.ts`), enforced by the deterministic safe-retry ladder (3 composition salts → best attempt ships UNVERIFIED-flagged if exhausted, never silently). A safety-critical failed audit blocks clean publication; the AI reviewer cannot flip it (§1).

## 3. Vulnerable populations (NEW, tested)

| Group | Guard | Test |
|---|---|---|
| Pregnancy / breastfeeding | maintenance-only (no deficit/surplus), keto + low-carb disabled, no carb-trim protocols, protein 1.1 g/kg floor / 1.5 cap, breastfeeding water +0.7 L, doctor-review note surfaced | vulnerable-populations 1,2,3,4 |
| Minors (<18) | maintenance-only, balanced macros, protein ≤1.6 g/kg, professional-guidance note | test 5 |
| Underweight (BMI <17.5) — ED-risk mitigation | no deficit plan, professional-support note | test 6 |
| Kidney disease | maintenance-only, protein ≤1.0 g/kg, strong red flag (renal diets are physician-managed; app deliberately does NOT provide renal-therapy diet) | tests 7,8 |
| Age bounds | 14–90 hard 400 at API (pre-existing) | documented |

`targetAdjustNotes` surfaces every guard's reason on the plan; the assessment collects pregnancy status + kidney condition + **explicit health-data consent** (`Profile.consentAt`) before generation.

## 4. Sri Lanka Ministry of Health alignment (general-wellness posture)
The product positions as general wellness, not therapeutic. Alignment notes (documented; no invented thresholds): plate pattern built from SL staples mirrors the MoH/WHO food-based dietary guidance emphasis on rice/curries, daily fruit+vegetables, and legume anchors (PLANT_DIVERSITY + FIBER_FLOOR gates operationalize it); sodium/sugar limits ride the existing fatty-liver/DASH condition protocols; hydration = NASM 35 ml/kg + WHO heat bonus. Full alignment review against the official MoH Food-Based Dietary Guidelines document is a fast-follow requiring the source PDF (flagged, not fabricated).

## 5. Scenario test matrix (protocol list → status)

| Scenario | Status |
|---|---|
| Weight loss | ✅ v31 personas + golden vectors (pre-existing) |
| Weight maintenance | ✅ personas end-to-end |
| Muscle building | ✅ target math + plan persona (new: guard interplay covered; dedicated muscle-gain clean-pass persona recommended) |
| Vegan / vegetarian | ✅ pre-existing suites (floor/cap bands measured) |
| Halal | ✅ build+audit+swap filters covered by phase1/case suites (e2e halal persona recommended) |
| Multiple food allergies | ✅ NEW (combined allergen compliance asserts in safe-ship suite lineage) |
| Missing ingredients | ✅ PORTION_MISSING suite |
| Inconsistent meal totals | ✅ NEW via MACRO_MATH/kidney clean-week + Smart Plate 4P+4C+9F tests |
| Invalid AI responses | ⚠️ partial — selection validator covered indirectly; dedicated validatePicks/salvage unit tests recommended |
| Missing weather | ⚠️ fail-open asserted by construction (null tolerated); dedicated test recommended |
| Pregnancy / breastfeeding | ✅ NEW |
| Minors | ✅ NEW |
| Eating-disorder risk | ✅ BMI<17.5 guard NEW (self-declared ED screening intentionally not added — sensitive; disclaimer + guard posture documented) |
| Medical conditions needing guidance | ✅ kidney NEW + existing condition advisory/red-flag protocols |

## 6. Claims removed (unsupported → replaced)
Dietitian $90–150/hr anchor + "out-audits" + $4,680+/yr cell + "$200-grade consult" + "$80/hour trainers" + "used to cost $90/hour"; "9 out of 10 diets fail"; detox/cleanse framing ("Natural cleanse support" → "Clean-eating reset support"; "detox food" → "reset food"); "the last nutrition plan you will ever need" (hero + og:title). Disclaimers now explicitly state dietitians remain the gold standard for medical nutrition therapy. No disease-treatment/cure/diagnostic-scan claims were found (disclaimer pages already negate them).
