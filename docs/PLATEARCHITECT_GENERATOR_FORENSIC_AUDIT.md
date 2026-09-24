# PLATEARCHITECT — GENERATOR FORENSIC ARCHITECTURE AUDIT

**Scope:** read-only forensic audit of the meal-generation system at https://platearchitect.com
**Audit date:** 2026-09-24 · **Repo state audited:** local working tree `D:\ai-diet-architect` + local D1 snapshot (153 recipes, seeded identically to production seed files) + runtime execution of the real generation code
**Constraints honored:** no code modified, no schema changes, no deploys, no production writes, no secrets read. Production was not contacted.

**Evidence classification legend:** `VERIFIED_FROM_CODE` · `VERIFIED_BY_TEST` (executed in this audit) · `VERIFIED_AT_RUNTIME` (executed live in this audit) · `DOCUMENTED_ONLY` (docs/AGENTS claim, not re-verified) · `INFERRED` · `NOT_VERIFIED`

---

## 1. EXECUTIVE SUMMARY

1. The system is a **Next.js 16 app on Cloudflare Workers**, with a **SQLite-via-D1 database**, a **Prisma WASM client**, and a **two-engine generator**: an instant deterministic recipe-DB builder (`plan-builder.ts`) followed by a poll-driven AI upgrade (GLM-4.6 via z.ai) that replaces the baseline only if it passes an audit quality gate (`VERIFIED_FROM_CODE`).

2. **"Culturally unrealistic output" is a structural property, not a bug in one prompt.** Three independent causes were verified:
   - **The recipe pool is culturally thin outside breakfast.** For a Sri Lankan omnivore fat-loss user, the macro-fit scoring mathematically evicts every Sri Lankan rice-plate from lunch and dinner (the entire "Red Rice & … Curry Plate" family loses on `macroDistance` because the plates are carb-heavy and protein-light vs the NASM protein floor). Runtime test: lunch was **"Ceviche Clásico" 7 days out of 7** (Peruvian ceviche as a Colombo daily lunch), with dinners from Germany, Nigeria, Argentina, Italy. **Zero rice-lunch days out of 7.**
   - **The AI path has no meal-composition rules at all.** The day prompt says "exactly 4 meals: breakfast, lunch, dinner, snack" with local-foods and macro-band rules, but nothing defines what a *snack* is, nothing says sambol/mallung are accompaniments, and nothing requires a rice meal to carry staple+curry(+sambol) structure. `karawala` does not exist anywhere in the recipe database (verified by text search) — every such output is LLM-invented.
   - **The audit engine has no cultural, meal-role, or portion-completeness gates.** All 27 checks are numeric or regex-based (calories, macros, allergens, diet, repetition>2). A culturally absurd but numerically clean plan passes with score 100.

3. **Portions exist but are not engineered.** Every recipe carries ingredient amounts as free-text strings (`"180 g"`, `"2 tbsp"`, `"as needed"`, `"1 can in water"`, `"—"`). The builder scales a meal's *displayed nutrition* by a factor `k ∈ [0.6, 1.4]` but does **not** scale the ingredient amounts; only the post-hoc auto-repair rescales amounts, only in `g`/`ml`, only on days off the ±8% calorie band, capped 0.75–1.35. There is no cooked/raw weight model, no per-ingredient gram derivation, no household-measure system (no ladles/cups/pieces for SL dishes beyond free text).

4. **The Gotukola-snack bug was patched at the data layer, not the engine layer.** `Gotu Kola Sambol` appears in the DB only as a **lunch** ("Gotu Kola Sambol & Chickpea Salad", vegan, 240 kcal). The 2026-09-22 snack reseed (`seed-snacks.sql`) explicitly says "snacks must be actual snacks — fruits / short eats, not gotukola sambol salads", and `verify-health-batch.mjs` asserts "gotukola no longer a snack" — but only for the liked-food picker data. Nothing in the generator or audit prevents the same class of output: the swap-options API still falls back to **all recipes cross-slot** whenever a diet×slot pool has <3 items (omnivore SL snack pool = **1 recipe**), and the AI path is entirely unbounded.

5. **Learning: essentially absent.** The only personalization memory is `likedRecipes` (favorites picker, max 20) and weight/energy/mood check-ins. No disliked meals, no skip/rejection reasons, no consumption tracking, no ratings, no family acceptance. Every regeneration starts from the same 16+8 assessment answers.

6. **Family meal planning: no foundation exists.** There is no Household/HouseholdMember/portion model; `Profile` is 1:1 with `MealPlan`. What *is* reusable: the target calculator per person, the audited recipe pool, and the swap/scaling machinery. A conceptual model is proposed in §11 (not implemented).

7. **The strongest assets worth preserving:** the NASM calculation chain (`nasm.ts` — Mifflin-St Jeor → activity factor → goal adjustment → protein floor/cap with vegan-aware bands), the fail-open baseline-then-upgrade delivery pattern, the fail-closed server-authoritative swap pipeline, the independent audit script (`audit-all-plans.mjs` deliberately re-implements NASM math outside src/lib), and the honest free-tier/paywall gating.

---

## 2. SYSTEM MAP (the real implementation)

### 2.1 Stack

| Layer | Technology | Evidence |
|---|---|---|
| Frontend | Next.js 16.1.1 + React 19, Tailwind 4, zustand, Radix UI, PWA | `package.json` `VERIFIED_FROM_CODE` |
| Backend/runtime | Next.js route handlers on Cloudflare Workers via `@opennextjs/cloudflare` (`runtime = 'nodejs'` per route) | `wrangler.jsonc`, route headers |
| Database | Cloudflare D1 `ai-diet-architect-db` (SQLite dialect, binding `DB`) through `@prisma/adapter-d1`; Prisma `engineType = "client"` (WASM) | `wrangler.jsonc`, `prisma/schema.prisma:1-12`, `src/lib/db.ts` |
| Auth | Custom HMAC cookie sessions (`pa_user`), Google + Facebook OAuth + email signup; Apple removed | `src/lib/social-auth.ts`, `src/app/api/auth/*` |
| AI providers | 1) external OpenAI-compatible API (z.ai, model `glm-4.6`, thinking disabled) when `AI_API_KEY` set → 2) Workers AI binding (fallback model `@cf/meta/llama-3.2-3b-instruct`; vision `@cf/meta/llama-3.2-11b-vision-instruct`) → 3) sandbox z-ai SDK → 4) deterministic DB engine | `src/lib/ai-client.ts:41-46,196-219` |
| Background jobs | **None.** The "background" AI upgrade is a poll-driven state machine advanced by client GETs of `/api/plan` (serverless-correct pattern; Workers cancel floating promises) | `src/lib/plan-upgrade.ts:1-15`, `src/app/api/plan/route.ts:31-46` |
| External APIs | Open-Meteo forecast + geocoding (weather, keyless), Stripe (payments), Resend (email) | `src/lib/weather.ts:28-74`, `src/lib/stripe.ts`, `src/lib/email.ts` |
| Nutrition data | **No external nutrition API.** All nutrition values are static integers stored on each Recipe row | `prisma/schema.prisma:112-132` |
| Food/recipe DB | One flat `Recipe` table (153 rows in the audited local snapshot; production seed files define the same set) | `prisma/d1-seed.sql`, runtime query |
| Vector/RAG | **None. No embeddings, no retrieval.** AI days are generated purely from prompt text | code sweep — no vector libraries in `package.json` |
| Payments coupling | `isPaid` on Profile gates plan delivery (`plan: p.isPaid ? plan : null` + blurred 3-meal preview); checkout/webhook are amount-gated; plan *generation* itself never depends on payment | `src/app/api/plan/route.ts:63-84` |
| Deployment | `npm run cf:build` (opennextjs-cloudflare) → Workers; assets binding; LAUNCH_ENDS_AT var; secrets via `wrangler secret put` | `wrangler.jsonc`, `package.json` |

### 2.2 Environment variables (NAMES ONLY)

Code-referenced (`VERIFIED_FROM_CODE`): `DATABASE_URL`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `AI_EXT_MODEL`, `AI_VISION_MODEL`, `ADMIN_TOKEN`, `RESEND_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `LAUNCH_ENDS_AT`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_APP_NAME`, `NODE_ENV`. (`WEATHER_API_KEY` appears in `.env.example` as optional/unused.)

### 2.3 The REAL pipeline diagram

```
USER INPUT (OnboardingQuestionnaire.tsx — 16 core steps + Deep Scan + cuisinePref + liked-food picker)
  │  POST /api/profile (route.ts)
  ▼
PROFILE ROW (Prisma/D1) ──► computeTargets() [nasm.ts:57-139, DETERMINISTIC]
  │   Mifflin-St Jeor BMR → ×activity factor → ×0.80/×1.10 goal → floor BMR×1.1
  │   → +80 kcal luteal → macro split (pref/goal) → protein floor 1.5-2.0 g/kg,
  │   cap 1.7-2.2 g/kg → keto ≤30 g carbs → vital-signal trims → water 35 ml/kg (+heat bonus)
  ▼
WEATHER (fetchWeatherForCity → Open-Meteo, city geocode, 1 retry) → targets.water += heatWaterBonusL
  ▼
POST /api/generate-plan
  ├── buildNutritionStrategy() [vital-signals.ts, DETERMINISTIC tag boosts]
  ├── buildPlanFromDatabase() [plan-builder.ts, DETERMINISTIC + weighted scoring]
  │     filters: allergen tags, diet rank, keto ≤30 g carbs, halal text regex, cooking time
  │     scoring: country/cuisine affinity + weather tempFit + signal tag boosts + protein density
  │     −10 × per-slot macro distance; usage-aware rotation; liked lock-in; protein/carb top-up passes
  │     portion scale k ∈ [0.6,1.4] (keto envelope; 1.5 protein-anchor override)
  ├── auditBaseline(): autoRepairDays (rescale 0.75–1.35) + runDeterministicAudit (27 checks)
  ├── PERSIST MealPlan.planJson (engine='database')  ← the user sees THIS plan immediately
  └── seed PlanUpgradeState (phase='days')
  ▼
CLIENT POLLS GET /api/plan (GeneratingScreen → Dashboard; unpaid: blurredPreview only)
  ▼ (each poll, after a 45 s reveal delay, advances one ~45 s chunk)
advanceUpgrade() [plan-upgrade.ts]
  ├── phase 'days': generateDayWithAI() ×7  [ai-engine.ts, AI/LLM]
  │     DAY_SYSTEM_PROMPT + buildDayUserPrompt (profile, weather, targets, corrections, signals)
  │     glm-4.6 · temperature 0.8 · maxTokens 4000 · 3 attempts · 2-worker pool · salvage parser
  │     normalizeDay() recomputes totals; slot coerced to enum; unknown → 'lunch'
  ├── phase 'audit': auditAndRepairPlan() [audit-engine.ts]
  │     27 deterministic checks → auto-repair → AI adversarial audit (0.2, 900 tok, fail-open)
  │     → per-day AI correction w/ mandatory corrections → DB-day fallback → final audit
  │     QUALITY GATE: ship only if audit.passed && score ≥ max(baseline score, 70)
  └── persist engine='ai'  (or silently keep DB baseline)
  ▼
FINAL PLAN RENDERED (Dashboard.tsx — kcal/P/C/F chips; ingredients list shows `amount` string as-is;
swap via /api/plan/swap-options + /api/plan/swap — server-authoritative, fail-closed)
```

### 2.4 Component inventory (generation-relevant)

| File | Function/const | Responsibility | Inputs → Outputs |
|---|---|---|---|
| `src/lib/nasm.ts` | `calcBMR` (L29), `computeTargets` (L57), `macroSplit` (L35), `heatWaterBonusL` (L147), `bmi` (L166) | All energy/macro math; safety floors | `OnboardingAnswers` → `MacroTargets` |
| `src/lib/vital-signals.ts` | `signalTargetPlan` (L82), `buildNutritionStrategy` (L126), `strategyTagBoosts` (L104), `strategyPromptBlock` (L347), `applyWaterAdjustment` (L366) | Deep-scan signals → target deltas, tag boosts, prompt block, report panels | `DeepScanAnswers`, weather → `NutritionStrategy` |
| `src/lib/plan-builder.ts` | `passesFilters` (L58), `scoreRecipe` (L77), `loadFilteredRecipes` (L111), `scaleK` (L131), `macroDistance` (L143), `recipeToMeal` (L154), `buildPlanFromDatabase` (L197) | Deterministic 7-day composer from Recipe table | answers, targets, weather, strategy → `PlanResult` (engine `'database'`) |
| `src/lib/ai-engine.ts` | `SYSTEM_PROMPT` (L17), `DAY_SYSTEM_PROMPT` (L176), `buildUserPrompt` (L37), `buildDayUserPrompt` (L194), `generateDayWithAI` (L252), `generatePlanWithAIParallel` (L303), `parseDayJson` (L154), `salvageMeals` (L115), `normalizeDay` (L351) | One-LLM-call-per-day drafting + resilient parsing + normalization | answers/targets/weather → `RawMeal[]` → `DayPlan` |
| `src/lib/audit-engine.ts` | `AUDIT_CHECK_NAMES` (L83, 27 entries), `runDeterministicAudit` (L117), `autoRepairDays` (L332), `rescaleDay` (L302), `mealComplianceIssues` (L56), `AUDITOR_SYSTEM_PROMPT` (L348), `aiAuditPlan` (L394), `auditAndRepairPlan` (L461) | The trust layer: 27 checks, repairs, AI second opinion, corrector | days/answers/targets → `{days, AuditReport}` |
| `src/lib/plan-upgrade.ts` | `freshUpgradeState` (L31), `rehydrateAnswersFromProfile` (L41), `advanceUpgrade` (L107) | Poll-driven upgrade state machine + quality gate + persistence | profile row + plan → mutated persisted plan |
| `src/app/api/profile/route.ts` | `POST` (L18) | Assessment validation (age 14–90, weight 30–300, height 120–230), weather snapshot, target persistence, one-account identity | JSON body → Profile row + targets |
| `src/app/api/generate-plan/route.ts` | `POST` (L49), `auditBaseline` (L29) | Fast baseline build+persist; seeds upgrade; welcome email | `{profileId}` → `{ok, engine, upgrading}` |
| `src/app/api/plan/route.ts` | `GET` (L18) | Plan delivery; paid gating; upgrade advancing per poll | `{profileId}` → plan or blurredPreview |
| `src/app/api/plan/swap/route.ts` | `POST` (L58) (also serves `/swap-options` via same handler — `swap-options/route.ts` re-exports it) | Options: cross-slot ranked candidates. Apply: fail-closed compliance, splice, rescale, week re-audit, persist | `{profileId, day, slot[, recipeId]}` → candidates / updated plan |
| `src/app/api/recipes/liked-candidates/route.ts` | `GET` (L11) | 40-candidate picker catalog, ≤12/slot, diet-compliant | `?diet&country` → candidates |
| `src/lib/countries.ts` | `COUNTRIES` (L16), `findCountry` (L67), `ALLERGENS` (L71) | Country→cuisine-cluster/climate mapping (48 entries; LK → `indian`); 8 allergen ids | — |
| `src/lib/weather.ts` | `fetchWeather` (L28), `fetchWeatherForCity` (L58) | Open-Meteo current temp → band (hot≥32/warm≥24/mild≥15/cold≥3/freezing) → foodStrategy | lat/lon or city → `WeatherSnapshot \| null` |
| `src/lib/coach.ts` | `buildCoachBrief` (L123), `computeStreak` (L22), `photoVerdict` (L195) | Deterministic daily coaching (not meal generation) | check-ins → brief |
| `src/components/ai-diet/Dashboard.tsx` | meal card dialog (~L663-716) | Renders plan: kcal/P/C/F chips; ingredients with `amount` string verbatim; swap sheet | `PlanResult` → UI |
| `src/components/ai-diet/OnboardingQuestionnaire.tsx` | steps 0-24 (L175+), liked picker fetch (L383-389) | 16 core answers + Deep Scan + cuisinePref + liked recipes (max 20, from 40 candidates) | → `OnboardingAnswers` |

---

## 3. COMPLETE MEAL GENERATION PIPELINE (single-request trace)

Where user data enters → final display. Every stage classified. All `VERIFIED_FROM_CODE` unless noted.

| # | Stage | Where | Classification |
|---|---|---|---|
| 1 | User data enters | `OnboardingQuestionnaire.tsx` → `POST /api/profile/route.ts:18-187`; clamps age 14–90, weight 30–300 kg, height 120–230 cm (L70-72); allergy list from 8 fixed ids (`countries.ts:71-80`) | DETERMINISTIC CODE |
| 2 | Calorie requirements | `computeTargets` `nasm.ts:57-76` | DETERMINISTIC CODE |
| 3 | Energy equation | Mifflin-St Jeor `calcBMR` `nasm.ts:29-32`: `10·kg + 6.25·cm − 5·age + 5 (male) / −161 (female)` | HARDCODED RULE (documented as NASM CNC) |
| 4 | Activity multipliers | `ACTIVITY_FACTOR` `nasm.ts:10-16`: sedentary 1.2, 1_2→1.375, 3_4→1.55, 5_6→1.725, athlete 1.9 | HARDCODED RULE |
| 5 | Weight-loss/gain adjustment | `nasm.ts:62-64`: fat_loss ×0.80, muscle_gain ×1.10; long-haul recovery forces maintenance (`nasm.ts:69-70`); hard floor `max(target, BMR×1.1)` (L73); +80 kcal luteal/menstrual (L76) | HARDCODED RULE |
| 6 | Protein target | `nasm.ts:83-97`: % split then floor `1.5 g/kg (vegan) / 1.8 (fat_loss) / 2.0 (gain) / 1.6 (else)` +0.2 g/kg if sleep<6 h or high stress; carbs pay the floor | HARDCODED RULE |
| 7 | Carbohydrate calculation | residual of split `nasm.ts:88-90`; Deep-scan carb trims (PCOS/diabetes −10%, floor 40 g) `nasm.ts:119-125`; keto ≤30 g (L115) | HARDCODED RULE |
| 8 | Fat calculation | residual of split `nasm.ts:89`; protein-ceiling surplus reassigned 60/40 carbs/fat (L107-112) | HARDCODED RULE |
| 9 | Fibre targets | No per-user fiber target is computed. Audit floor only: day fiber ≥18 g (`audit-engine.ts:114,150-151`, "WHO suggests ≥25g" as message text); gut protocol wants 22 g avg (L282-287). Recipes carry a static `fiber` number | PARTIAL (audit-only) |
| 10 | Micronutrient logic | No micronutrient math. Proxies only: recipe tags (`iron_rich`, `probiotic`…), check 21 "plant diversity" regex (L226-229), signal gates 22-27 (omega-3/iron regex counters) | PROXY ONLY |
| 11 | Meals/day logic | Always 4 slots: breakfast 25%, lunch 30%, dinner 30%, snack 15% (`plan-builder.ts:116-117`; prompt rule 3). No per-user meal-count configuration exists | HARDCODED RULE |
| 12 | Snack logic | `mealType='snack'` recipes only; pool may be 1 item (omnivore SL) or 0 (keto SL) → single-repeat or cross-slot borrow (`plan-builder.ts:209-217`); swap fallback to all recipes (`swap/route.ts:44`) | DETERMINISTIC CODE + structural flaw |
| 13 | Meal timing | No clock times. Prompt-level only ("kitchen closes 3 h before sleep", breakfast within 90 min) via `strategyPromptBlock` `vital-signals.ts:347-363` | AI/LLM DECISION (prompt advice) |
| 14 | Food selection | `scoreRecipe` `plan-builder.ts:77-108`: +6 cuisine affinity (LK→`indian` cluster), +10 exact country, weather tempFit +4/+2, tag boosts (goal, cycle, signals), +≤5 protein density ×1.4 on fat-loss/gain; then −10 × `macroDistance` (P .40/C .35/F .25 weights, L143-151); top-6 pool → least-used pick (L248-258) | DETERMINISTIC + WEIGHTED SCORING |
| 15 | Recipe selection per day | 7-day loop `plan-builder.ts:230-331`: liked lock-in (rotate favorites), scored picks, **protein top-up pass** (L265-293: if day protein <90% target, replace lunch/dinner/snack with max `k×protein` candidate, or kOverride=1.5 on dense anchors), **carb top-up pass** (L295-314) | DETERMINISTIC CODE |
| 16 | Portion calculation | `scaleK` `plan-builder.ts:131-140`: `k = clamp(slotBudget/kcal, 0.6, 1.4)`; keto cap `carbBudget/carbs`; `recipeToMeal` L164-187 scales the five nutrition NUMBERS by k; **ingredient amounts are NOT scaled**; protein-pass `kOverride` up to 1.5 | DETERMINISTIC CODE (nutrients only) |
| 17 | Country/cultural filtering | None as a filter. Affinity bonus only; recipes from ANY country stay eligible (`swap/route.ts` options explicitly allow cross-country). SL = `country:'Sri Lanka'` (+10) and `cuisine:'indian'` cluster (`countries.ts:48`) | WEIGHTED BONUS (not a filter) |
| 18 | Dietary preference filtering | `DIET_RANK` `plan-builder.ts:21-28` (vegan⊂vegetarian⊂pescatarian⊂…; keto prefers `keto/omnivore/...`); keto hard `carbs>30` reject (L64) | DETERMINISTIC CODE |
| 19 | Allergy filtering | Tag membership on 8 fixed allergen ids (L60); synonyms only at AUDIT layer (`audit-engine.ts:31-41`) | DETERMINISTIC CODE |
| 20 | Medical/safety filtering | Pre-generation: none beyond deep-scan target adjustments. Post-generation: audit checks 9-11, 19, 22-27 + AI auditor medical checklist (L348-362) | AUDIT-ONLY |
| 21 | Final validation | `runDeterministicAudit` (27 checks, §7) + `aiAuditPlan` (fail-open) + final gate in `plan-upgrade.ts:174-181` | DETERMINISTIC + AI |
| 22 | AI rewriting/explanation | `why` field: DB path = 4 template branches (`plan-builder.ts:166-174`) — DETERMINISTIC; AI path = LLM-generated `why` ≤8 words — AI/LLM. `insight`: AI text or DB template (`plan-builder.ts:335-348`) | MIXED |
| 23 | Plan persistence | `MealPlan` upsert, whole 7-day JSON blob in `planJson` + `auditJson` (`plan-upgrade.ts:86-101`, `generate-plan/route.ts:91-95`) | DATABASE LOOKUP/WRITE |
| 24 | Regeneration/retry | Day level: 3 attempts ×(1.5 s backoff; 5 s on 429) per day, 2 attempts per day across polls (`plan-upgrade.ts:81`), failed day keeps DB baseline. No whole-plan regeneration endpoint; user-facing change = per-slot swap only | DETERMINISTIC CODE |

**Post-generation delivery gate:** unpaid users get `plan: null` + `blurredPreview` (day-1, first 3 meals) — `plan/route.ts:63-84`. Payment never changes generation, only delivery (`DOCUMENTED_ONLY` claim "AI fails open" — code confirms fail-open).

---

## 4. AI PROMPT ARCHITECTURE

All prompts live in `src/lib/ai-engine.ts` and `src/lib/audit-engine.ts`. There are **no other prompts** wired into generation (coach photo analysis uses a vision system prompt in `src/lib/coach.ts`/photolog route; emails are templates, not generation).

### 4.1 `SYSTEM_PROMPT` (full-week variant — currently UNUSED at runtime)

`ai-engine.ts:17-34`. `generatePlanWithAIParallel` exists (L303) but the production path (`plan-upgrade.ts`) calls only `generateDayWithAI`. The week-prompt is dead-in-prod (still exported; used by some test scripts).

Contract: NASM CNC persona; 8 numbered non-negotiables (LOCAL FOODS ONLY; WEATHER SYNCING hot >28 °C; ±5% day macro bands w/ 25/30/30/15 split; ALLERGY SAFETY incl. hidden sources; DIET COMPLIANCE; LIFESTYLE SYNC; TRAINING SYNC; **"PORTIONS: give realistic gram amounts in ingredients for the stated calories"**); output = minified JSON matching an inline TS shape; exactly 7 days × 4 meals.

### 4.2 `DAY_SYSTEM_PROMPT` (production path) — `ai-engine.ts:176-192`

- Persona: "Plate Architect — NASM CNC", ONE day of 7.
- Rules 1-8 mirror the above (±5%, portions rule 8: "realistic gram amounts in ingredients for the stated calories").
- Rule 9: VITAL SIGNALS block is "binding" when present.
- **Rule 10 (COMPACT OUTPUT): max 3 ingredients, max 2 instruction steps ≤7 words, `why` ≤8 words, whole JSON < 1400 characters.** ← This is why AI meals show ≤3 ingredients and near-empty instructions.
- Output shape: `{"meals":[{slot,name,localName,emoji,calories,protein,carbs,fat,fiber,prepMinutes,ingredients:[{item,amount}],instructions,tempFit,why}],"insight"}`; "Exactly 4 meals: breakfast, lunch, dinner, snack."
- **What the model decides with total freedom:** dish identity, ingredient list (≤3), ALL gram amounts, ALL nutrition numbers (the audit later re-checks day totals), meal-role assignment within the 4 slots, `localName`, cuisine/country are left EMPTY by the normalizer (`normalizeDay` sets `cuisine:''`, `country:''` — `ai-engine.ts:374-375`).
- **What deterministic rules exist after it:** totals recomputed (L390-399); slot coerced; then the full audit pipeline (§7). Nothing validates ingredient realism, dish existence, or meal structure.

### 4.3 `buildDayUserPrompt` — `ai-engine.ts:194-242`

Embeds: day N of 7 + `DAY_THEMES[(N-1)%7]` (classic local staples → seafood → plant-forward → street-food → high-protein → comfort → family-style); the 16 profile answers; liked favorites ("Include ONE of these dishes today if macros allow"); cuisinePref (local default, MIXED/WESTERN variants); weather line; `strategyPromptBlock` (VITAL SIGNALS: priorities, limits, timing, thermal, protocols, safety notes); ±5% daily targets; optional `MANDATORY AUDIT CORRECTIONS` list (fed from audit findings, `audit-engine.ts:234-238`); "JSON only."

**Model/settings per call:** `generateDayWithAI` `ai-engine.ts:252-295` — temperature **0.8**, maxTokens **4000**, per-attempt timeout 30 s (upgrade path) / 20 s (parallel path), 3 attempts, 429→5 s backoff, global deadline; parser = `parseDayJson` (fence-strip → first{…last} → repair pass for trailing commas/control chars/unquoted amounts) → `salvageMeals` balanced-brace scan of truncated output (needs ≥3 complete meals).

### 4.4 `AUDITOR_SYSTEM_PROMPT` — `audit-engine.ts:348-362`

Adversarial "CHIEF QUALITY AUDITOR" (20-y clinical dietitian, NASM/ACSM/WHO). Checklist: energy ±8% + sex floors; macro bands; protein 0.8–3.5 g/kg; medical logic per condition (PCOS low-GI, diabetes carb-consistent, cholesterol sat-fat, BP potassium, anemia iron+vitC, thyroid iodine moderation, fatty liver Mediterranean); diet compliance; allergens incl. hidden; balance/variety/portions/cooking time; **"LOCAL FEASIBILITY: foods plausible for the stated country/city"**; signal alignment. Output JSON: `{verdict, score 0-100, issues[≤8]{severity,day,code,message,fix}}`. Temperature **0.2**, maxTokens **900**, timeout 32 s, **fails OPEN** (skipped on error — `audit-engine.ts:394-437`).

**Prompts where the LLM has too much freedom (report requirement):**
1. `DAY_SYSTEM_PROMPT` — dish invention + amounts + meal roles are 100% model-owned; the only numeric verification is day-total bands (±8%/±15%), so a "gotukola sambol snack" or "rice + karawala" passes if day macros land.
2. Auditor "LOCAL FEASIBILITY" is a single checklist word — no definition of meal structure (staple+accompaniment), no dish-ontology, and it fails open.
3. Correction loop (`MANDATORY AUDIT CORRECTIONS`) reuses the same free-form prompt with no constraint that the corrected day keeps local dish formats.

---

## 5. FOOD DATABASE AUDIT

### 5.1 Shape (full schema of the Recipe model, `prisma/schema.prisma:112-132`)

```prisma
model Recipe {
  id           String  @id @default(cuid())
  name         String          // English display name
  localName    String?         // e.g. Sinhala script name
  country      String          // "Sri Lanka" | "Japan" | ... | "Global"
  cuisine      String          // asian|western|african|latin_american|middle_eastern|indian|mediterranean
  mealType     String          // breakfast | lunch | dinner | snack   ← the ONLY meal-role field
  diet         String          // vegan|vegetarian|pescatarian|omnivore|halal|keto  (ONE value)
  calories     Int             // per "serving" (undefined unit; ~one plate)
  protein      Float
  carbs        Float
  fat          Float
  fiber        Float   @default(0)
  prepMinutes  Int     @default(20)
  ingredients  String  @default("[]") // JSON [{item, amount:string}] — amount is FREE TEXT
  instructions String  @default("[]") // JSON string[]
  tags         String  @default("[]") // JSON string[] (allergen/diet-flag/attribute tags)
  emoji        String  @default("🍽️")
  tempFit      String  @default("any") // cooling | warming | any
  createdAt    DateTime @default(now())
}
```

Counts in the audited snapshot (local D1, identical to seed files): **153 recipes; Sri Lanka 72** (breakfast 13, lunch 22, dinner 19, snack 18); next-largest Japan 12, India 6, US 5. By mealType overall: breakfast 27, lunch 43, dinner 57, snack 26.

### 5.2 Answers to the 21 questions

1. **Foods:** there is no `Food` entity at all — ingredients exist only as strings inside recipes. **2. Recipes: 153. 3. Sri Lankan foods:** 72 recipe rows (+ ingredient mentions inside them).
4. **Source:** hand-authored seed scripts — `scripts/seed-sl-recipes.mjs` ("54 daily-use local dishes", owner brief, with self-checked Sinhala codepoints) appended to `prisma/d1-seed.sql`; `scripts/seed-sri-lanka-recipes.js` (8 originals incl. kola kenda); `prisma/d1-seed-sl-append.sql`; `prisma/seed-snacks.sql` (6 snacks, 2026-09-22); older global packs via `scripts/research/recipes-p1.ts/p2.ts`. **No nutrition database source, no license field, no citation anywhere** (`VERIFIED_FROM_CODE` — data is inline literals in seed scripts).
5. **Curated vs AI-generated:** internally curated by/with the owner (recent packs); the older global pack contains hallmark AI-generated items (e.g. "Protein Green Smoothie" with "plant protein 25g", "Seitan & Chickpea Harissa Bowl", "Lupini Bean & Herb Protein Salad") — `INFERRED` from item identity, strongly.
6. **Nutrition fields:** calories/protein/carbs/fat/fiber only. 7. **Portion fields:** none (only the free-text `ingredients[].amount`). 8. **Serving units:** none structured. 9. **Ingredient fields:** `item`, `amount` (string). 10. **Cuisine/country:** yes (7-value cuisine enum-ish; 34 country strings incl. "Global"). 11. **Meal-type:** single `mealType` string. 12. **Snack classification:** `mealType='snack'` only. 13. **Food-group classification:** MISSING. 14. **Allergens:** implicit via tags (`nuts,dairy,gluten,shellfish,fish,soy,egg,sesame` ids from `countries.ts:71-80`) matched in `passesFilters` + synonym regex at audit. 15. **Dietary tags:** `diet` single-value + tag strings like `vegan/high_protein/keto/low_carb`. 16. **Preparation method:** only prose instructions. 17. **Cost:** MISSING. 18. **Availability:** MISSING (only `budget` tag on a few). 19. **Cultural metadata:** `localName`, `country`, thin tags (`classic`,`festive`,`avurudu`,`street_food`,`traditional`,`ayurvedic`). 20. **Recipe relationships:** none (no parent/child, no side-dish links). 21. **Substitution relationships:** none (swap = score-ranked replacement, not semantic equivalence).

### 5.3 Ingredient vs Food vs Dish vs Meal vs Plan

The database distinguishes **NONE** of: INGREDIENT, FOOD, PREPARATION, DISH, RECIPE, MEAL, MEAL PLAN. There is exactly one entity: `Recipe` (a dish-with-ingredients, treated as a Meal when placed in a slot) and one JSON blob: `MealPlan` (a week of Meals). Everything downstream — side dishes, accompaniments, combos — does not exist. A sambol is a recipe ingredient string inside another recipe OR a standalone recipe row with some mealType; there is no "accompaniment/side" role anywhere (`VERIFIED_FROM_CODE`).

### 5.4 Data-quality findings

- **Ambiguous items:** "fish fillet (balaya/balaya-class)", "Maldive fish (optional)" (in a *vegetarian* kiribath row — diet-violation regex misses "Maldive fish"? No: the fish regex includes `\bfish\b`, but "optional" is inside the *ingredient string* of a recipe whose `diet` column says vegetarian — the DIET_VIOLATIONS scan would flag it at audit time for vegetarian users; the DB row is self-inconsistent), "curry leaves, chilli — as needed", amount "—" (fish buns), "1/2" (papaya).
- **Duplicate/overlapping:** the SL pack exists in BOTH `d1-seed.sql` and `d1-seed-sl-append.sql` (idempotent `INSERT OR IGNORE` — safe for DB, but a maintainability hazard); `countries.ts` lists **United Arab Emirates twice** (L17, L38).
- **Cuisine misclassification:** every Sri Lankan recipe is `cuisine:'indian'` — there is no `sri_lankan` cuisine value; SL is distinguished ONLY by `country:'Sri Lanka'`.
- **Unverified nutrition values:** all kcal/P/C/F numbers are hand-entered integers with no source; e.g. "Vegetable Rice & Curry Plate (7 curries)" 610 kcal is an estimate of a household-variable dish.

---

## 6. ACTUAL FORMULAS (verbatim from code)

```
BMR            = round(10·kg + 6.25·cm − 5·age + (male ? +5 : −161))          nasm.ts:29-32
TDEE           = round(BMR × AF)          AF ∈ {1.2, 1.375, 1.55, 1.725, 1.9} nasm.ts:10-16
target         = fat_loss ? round(TDEE·0.80) : muscle_gain ? round(TDEE·1.10) : TDEE
target         = max(target, round(BMR·1.1))            // safety floor         nasm.ts:73
target        += (cyclePhase ∈ {luteal, menstrual}) ? 80 : 0                nasm.ts:76
split          = keto {28/5/67} · low_carb {38/20/42} · high_protein {42/30/28}
                 else goal fat_loss {40/32/28} · gain {30/45/25} · maint {30/40/30}   nasm.ts:35-55
protein(g)     = round(target·p/4); floor = kg·(1.5 vegan | 1.8 fat_loss | 2.0 gain | 1.6)
                 + kg·0.2 if sleep<6h ∨ stress high;  cap = kg·(1.7 vegan | 2.0 gain | 2.2 else) + same bump
                 floor paid from carbs; cap surplus → 60% carbs / 40% fat             nasm.ts:83-112
carbs(g)       = round(target·c/4), min 30 if keto, −10% if PCOS/diabetes (min 40), fat absorbs  nasm.ts:115-125
water(L)       = round(kg·0.035) + signalWater (+0.3 alcohol / +0.2 smoker / +0.3 runs_hot)
                 + heatBonus(temp): ≥35°→1.5, ≥33°→1.0, ≥31°→0.7, ≥29°→0.4           nasm.ts:127-130,147-154

slotBudget     = share·target;  shares = B .25 / L .30 / D .30 / S .15               plan-builder.ts:117
k(meal)        = clamp(slotBudget / max(120, r.kcal), 0.6, 1.4)
                 keto: k = min(k, clamp(share·30·0.8 / r.carbs, 0.5, ∞))            plan-builder.ts:131-140
score(r)       = 6·affinity·localWeight + 10·(country match)·localWeight + 4 tempFit
                 + 2 cooling/hot + 2 warming/cold + 2 high_protein(goal) + 2 iron(cycle/stress)
                 + Σ signalTagBoosts + min(5, 10·protein/max(80,kcal))·(1.4 if loss/gain)
                 − 10 · macroDistance                                                plan-builder.ts:77-108,252
macroDistance  = .40·|P·k−bP|/bP + .35·|C·k−bC|/bC + .25·|F·k−bF|/bF,
                 bP = max(8, share·targetP), bC = max(8, share·targetC), bF = max(6, share·targetF)  plan-builder.ts:143-151
repair k       = clamp(target / dayTotalkcal, 0.75, 1.35), applied if |1−k| ≥ .03     audit-engine.ts:302-326
audit score    = clamp(100 − 12·critical − 6·major − 2·minor, 35, 100)                audit-engine.ts:449-454
ship gate(AI)  = audit.passed ∧ score ≥ max(baselineScore, 70)                        plan-upgrade.ts:174-181
```

## 7. SRI LANKAN GENERATION ANALYSIS

**How a meal "becomes Sri Lankan":** exclusively via two scoring numbers — `r.country === a.country → +10` and `r.cuisine ∈ affinity('indian') → +6` (full weight when `cuisinePref='local'`, ×0.5 mixed, ×0 western) — `plan-builder.ts:84-92`. There is no SL cuisine value (`countries.ts:48` maps LK → `cuisine:'indian'`), no cultural rules, no meal-structure logic anywhere in src.

1. **Is SL culture tags only?** Tags + country/cuisine strings. No composition semantics.
2. **Meal-composition rules?** **NONE.** `VERIFIED_FROM_CODE` — no file in src references sambol/mallung/curry roles. The only cultural logic in the entire repo is the *offline diagnostic* `scripts/audit-recipe-slots.mjs` (regex flags like "sambols/condiments as snacks") and the data-level snack reseed.
3. **Does the engine know sambol/mallung are sides?** **NO.** They appear only as ingredient strings inside some recipes ("Serve with red rice and a mallum") or as dish-name components ("Grilled Fish with Pol Sambol (Low-Carb)").
4. **Snack vs accompaniment?** No distinction exists; "snack" is whatever row has `mealType='snack'`.
5. **Typical SL breakfast/lunch/dinner structures?** Encoded *implicitly and partially* in the seed data itself (e.g. "Red Rice & X Curry Plate" rows bundle staple+curry in one row; breakfast rows bundle hopper+sambol). The engine cannot compose or verify such structure.
6. **Vegetable/protein/staple requirement?** No. Only numeric macro bands.
7. **Is "rice + karawala" allowed as a complete meal?** In the DB path, the closest row is `slk-018 "Red Rice & Sprats Curry Plate"` (a composed plate with 80 g dried sprats + 180 g rice). "Karawala" itself appears **nowhere** in the DB (text search across prisma/ and scripts/: zero hits). Any user-visible "rice + karawala" output came from the **AI engine**, which is allowed to emit any string as a meal.
8. **What prevents culturally nonsensical combinations?** Nothing deterministic. Only: the AI auditor's single "LOCAL FEASIBILITY" checklist line (fail-open, ≤8 findings, no structure definition) and the score-70 quality gate.
9. **Duplicate/rice-repeat prevention?** `REPETITION` check flags a dish name >2×/week as **minor warning** — it does not block. Runtime test showed "Ceviche Clásico" lunch 7×/7 shipped (see §16): the protein top-up pass (`plan-builder.ts:265-293`) deterministically overrides rotation toward the max `k×protein` candidate, and the repetition gate never feeds back into selection.
10. **Snack selection rules?** Pool = `mealType='snack'` ∩ diet ∩ allergies ∩ cooking-time. SL pools: vegan 8, vegetarian 6, pescatarian 3, **omnivore 1** ("Chicken Rolls"), keto 0. Empty → borrow breakfast pool first (`BORROW_FROM`, `plan-builder.ts:121-126`); <3 in swap-options → **any recipe cross-slot** (`swap/route.ts:44`).
11. **Portion units for SL dishes?** Free-text strings: "180 g", "6 pieces", "3 hoppers", "2 tbsp", "1/2 cup", "as needed", "to taste". No structured units.
12. **Local household measures?** Not supported structurally (no unit column, no converter). "Ladle/cup/piece" appear only as prose.
13. **Sinhala/Tamil aliases?** Sinhala `localName` strings exist on the SL pack (codepoint-guarded seed). Not used by any search/match logic (display only). Tamil: none found. The audit allergen/diet regexes are English-only — a Sinhala-named ingredient would be invisible to them (mitigated by names being English in `name`/`ingredients.item`).

**Data spot-checks (from the audited DB):**

| Search term | Result |
|---|---|
| "gotukola" | Only in seed-file *comments* ("snacks must be actual snacks … not gotukola sambol salads") |
| "gotu kola" | 2 rows: `Gotu Kola Sambol & Chickpea Salad` (**mealType=lunch**, vegan, 240 kcal, P12); ingredient "gotu kola / moringa leaves" in `Kola Kenda Herbal Porridge Bowl` (breakfast) |
| "sambol" | 30 rows mention it (pol sambol / katta sambol / seeni sambol as components: Kiribath w/ Lunu Miris, hoppers, "Pol & Seeni Sambol Sandwich" snack, etc.) |
| "karawala" | **0 hits anywhere** (prisma/, scripts/) |
| "dried fish" | 0 rows; closest: "dried sprats" (`slk-018`), "Maldive fish (optional)" (`slk-004`, in a row tagged `diet='vegetarian'` — self-inconsistent data, would fire a CRITICAL diet violation at audit if selected) |

## 8. ROOT CAUSE — "Gotukola sambol as a standalone snack"

**Trace (three contributing paths):**

1. **Historical data path (origin of the complaint):** before 2026-09-22 the SL snack rows included gotukola-sambol-class salads. `prisma/seed-snacks.sql:1-3` documents the owner fix: *"snacks must be actual snacks — fruits / short eats, not gotukola sambol salads"*. The fix replaced snack DATA only — no validator was added, so the class of error remains reproducible. `VERIFIED_FROM_CODE` (comment) + git-less repo, so old rows `NOT_VERIFIED` directly.
2. **Live DB path (still reachable):** `Gotu Kola Sambol & Chickpea Salad` is a **lunch** row. It lands in the snack slot whenever (a) the user requests a snack swap and the diet×slot pool has <3 items → `swap/route.ts:44` `const pool = exact.length >= 3 ? exact : recipes;` ranks ALL 152 eligible recipes for the snack slot (omnivore SL snack pool = 1 → fallback fires), or (b) an empty snack pool triggers `BORROW_FROM.snack = ['breakfast','lunch','dinner']` (`plan-builder.ts:121-126`). The swap apply path checks only allergens/diet (`mealComplianceIssues`) — no meal-role check. `VERIFIED_FROM_CODE`.
3. **AI path (unbounded):** `DAY_SYSTEM_PROMPT` assigns slots but never defines what a snack is; GLM-4.6 at temperature 0.8 invents dishes freely; "Gotukola sambol" as a snack violates nothing in the 27 checks. The one guard that mentions it — `verify-health-batch.mjs` assertion "gotukola no longer a snack" — tests only the **liked-candidates picker API**, not generation. `VERIFIED_FROM_CODE`.

**Fix-shape implication (not implemented):** this requires a meal-role/ontology gate (side-dish vs standalone), not more prompt text or another data reseed.

## 9. PORTION-SYSTEM ANALYSIS

1-9. **Gram quantities:** derived only implicitly — nutrition numbers are scaled by `k`, ingredient strings mostly carry base-recipe amounts. **Cooked vs raw:** not modeled anywhere (e.g. rice "180 g" cooked in some rows, "raw red rice 180 g" in others — inconsistent basis). **Household measures:** free text only; no cups/tablespoons/ladles/pieces/slices system. **Serving ranges/min/max:** no per-serving range; the only realism bounds are meal-level (`calories > 0`, `≤45% of day`) and k-clamps. **10-11. Min/max realistic serving:** none defined.
12-14. **Calorie/protein/meal-level matching:** yes — `scaleK` + `macroDistance` + two top-up passes (§3 #14-16). **15. Daily balancing:** via audit bands ±8%/±15% + auto-repair. **16. Rounding:** `Math.round` everywhere; amounts `max(5, round(x·k))` in repair. **17-18. Portion/recipe scaling:** nutrition-only in the builder; repair rescales `^(\d+(\.\d+)?)\s?(g|ml|grams?|millilitres?)$` amounts ONLY (`audit-engine.ts:312-315`). Everything else ("2 tbsp", "1 can", "6 pieces", "as needed", "1/2") never scales.

**Why a user can receive "Rice + karawala" with no grams/cups/serving:** (a) AI-path meals carry ≤3 ingredients with whatever amounts the model wrote (rule 10 asks for grams but nothing validates); `normalizeDay` accepts empty amounts (`amount: String(x.amount ?? '')` → `''`, rendered as a blank column — `ai-engine.ts:360-366`, `Dashboard.tsx:696-699`). (b) DB-path meals DO show amounts, but they are base-recipe text that does not correspond to the displayed (k-scaled) kcal except on repaired days. **Verdict: portions exist internally but are neither engineered nor consistently displayed; for AI days they can be missing entirely.** `VERIFIED_FROM_CODE` + `VERIFIED_AT_RUNTIME` (day-2+ samples show unscaled amounts next to scaled macros).

## 10. MEAL VALIDATION — what the 27 checks ACTUALLY are

`AUDIT_CHECK_NAMES` `audit-engine.ts:83-112` (21 base + 6 signal gates). Severity/behavior `VERIFIED_FROM_CODE`:

| # | Check (name in code) | Rule (file:line) | Failure | Hard? |
|---|---|---|---|---|
| 1 | Plan coverage | `days.length !== 7` (L132) | critical | blocks AI ship; baseline still delivers |
| 2 | Meal completeness | `meals.length < 3` (L135) | major | gate |
| 3 | Slot integrity | breakfast/lunch/dinner present (L136-139) | major | gate |
| 4 | Daily calorie band | ±8% (L143-144) | major | gate + auto-repair first |
| 5 | Protein band | ≥90% target (L145) | major | gate |
| 6 | Carbohydrate band | ±15% (L146-147) | minor | warning |
| 7 | Fat band | ±15% (L148-149) | minor | warning |
| 8 | Fiber floor | ≥18 g/day if >0 (L150-151) | minor | warning |
| 9 | Safe calorie floor | <1200 F / 1500 M (L171-172) | critical | gate + auto-repair |
| 10 | Protein floor | <0.8 g/kg (L173-174) | major | gate |
| 11 | Protein ceiling | >3.5 g/kg (L175-176) | major | gate |
| 12 | Macro-energy consistency | |4P+4C+9F − kcal|/kcal ≤15% (L153-155) | minor | warning |
| 13 | Portion realism | meal kcal ≤0 major; >45% of day minor (L157-161) | mixed | gate/warning |
| 14 | Cooking-time feasibility | prep > cookingTime·2+10 (L163-166) | minor | warning |
| 15 | Allergen scan | synonym regexes over name+localName+ingredients (L180-189) | critical | gate (swap: hard 422) |
| 16 | Diet-compliance scan | violation regexes (L192-200) | critical | gate (swap: hard 422) |
| 17 | Keto carb cap | >50 g/day (L203-208) | major | gate |
| 18 | Hydration sanity | water ∉ [0.5×, 2×] kg·0.035 (L211-212) | minor | warning |
| 19 | Target safety vs BMR | target < BMR×1.05 (L215-217) | critical | gate |
| 20 | Variety scan | name >2×/week (L220-223) | minor | **warning only** |
| 21 | Micronutrient proxy | plant-forward meals ≥ max(6, 30%) (L226-229) | minor | warning |
| 22-27 | Signal gates | omega-3 <2 meals (mood), iron <3 (anemia/fatigue), thermal spicy/warming caps, dinner ≤40% (reflux), fiber avg ≥22 g (gut), deficit guard ≥BMR×1.3 (long-haul) (L231-295) | minor×5, major×1 | warnings (gate only for deficit) |

**Explicitly NOT checked (absent from code):** cultural validity, meal-role correctness, portion completeness (grams present), food availability, ingredient compatibility, budget, cooking difficulty beyond minutes, leftovers, family suitability, micronutrients (beyond regex proxies), maximum repetition *enforcement* (minor only), cooked/raw consistency.

**Repair path:** `autoRepairDays` rescales off-band/below-floor days (k∈[0.75,1.35], g/ml amounts only) → AI auditor (fail-open) → per-day AI correction (≤5 corrections/day, budget 45 s) → DB-day fallback → final deterministic audit → score = clamp(100−12C−6M−2m, 35, 100); AI-score averaged in when present. **Ship gate exists only for the AI upgrade** (score ≥ max(baseline,70) + `passed`); the DB baseline ships regardless of its own audit result (fail-open by design — "plans always deliver"). `VERIFIED_FROM_CODE`.

## 11. PLAN REGENERATION / LEARNING

| Signal | Stored? | Where |
|---|---|---|
| Liked meals | YES | `Profile.likedRecipes` JSON[] (max 20; picker from 40 candidates) |
| Disliked meals | **MISSING** | — (swap implicitly rejects one dish at a time; not persisted) |
| Meal swaps | Not as feedback | only as mutations inside `planJson.audit.repairs` strings |
| Regenerations | **MISSING** (no counter, no reason capture) | — |
| Skipped meals / ratings / rejection reasons / consumption | **MISSING** | — |
| Ingredient dislikes / shopping constraints / budget | **MISSING** | — |
| Family acceptance | **MISSING** | — |
| Weight / energy / mood | YES | `CheckIn` (date-unique per profile): weightKg, energy 1-5, mood enum, note |
| Plate photos | YES | `PhotoLog`: image + vision AI estimate (kcal/P/C/F) + verdict line |
| Does generation personalize over time? | **NO.** `computeTargets` reads only static assessment answers; `GoalProgress` *displays* weight trend (NASM 0.25-1%/wk band) but nothing feeds back into generation. Every regeneration = same profile inputs + same pool + new rotation/AI randomness | `VERIFIED_FROM_CODE` |

## 12. FAMILY MEAL PLANNING READINESS

**Existing schema cannot support households without migration.** `Profile` is a singleton user with 1:1 `MealPlan` (`profileId @unique`), 1:1 `Payment`. There is no Household/HouseholdMember/shared-plan/membership table (`VERIFIED_FROM_CODE`, full schema reviewed §5.1 + `prisma/schema.prisma`).

| Requirement | Status |
|---|---|
| Household / Members | MISSING — new tables + relations |
| Individual calorie/protein targets | PARTIAL — `computeTargets()` is a pure function of answers; reusable per member as-is |
| Individual allergies/dislikes/goals | PARTIAL — allergy filter is per-`OnboardingAnswers`; dislikes don't exist |
| Individual portions | MISSING — meal-level scaling exists (`k`) but there is no per-member serving model |
| Shared recipes | READY — Recipe pool is global already |
| Shared grocery list | MISSING (no grocery layer at all — §13) |
| Cooking quantities / leftovers / voting / schedules | MISSING |

**Proposed conceptual data model (NOT implemented):** `Household(id, country, city, cuisinePref, cookingTime)` ← `HouseholdMember(id, householdId, profileId?, name, age, gender, weightKg, heightCm, goal, diet, allergies[], dislikedRecipeIds[], targetsJson, mealTimes[])` → `HouseholdPlan(id, householdId, weekStart, planJson)` where each `Meal` gains `components[]` (dish role: staple/main/side/sambol/beverage) and `servings{memberId → portion g | fraction}` plus `sharedDishIds[]`; a `GroceryLine(householdPlanId, foodItem, totalGram, memberSplits)` layer aggregates scaled recipes. Reuse: `nasm.computeTargets`, `passesFilters` per member (intersection for shared dishes), `recipeToMeal` scaling, audit engine per member.

## 13. GROCERY / PANTRY / LEFTOVERS

**MISSING entirely.** Repo-wide search for grocery/shopping/pantry/inventory/leftover in `src/`: zero hits. `/api/export` is GDPR data portability (profile+plan+checkins+payments JSON), not a shopping list. Ingredient aggregation happens nowhere; quantities in a plan are per-meal recipe strings, never summed, never scaled into purchase quantities. Budget logic: absent (only a `budget` tag on ~4 recipes influences nothing — tags are used only by audit-recipe-slots diagnostics; `scoreRecipe` ignores it). `VERIFIED_FROM_CODE`.

## 14. SAFETY

| Safeguard | Status | Evidence |
|---|---|---|
| Min calorie floors (1200 F / 1500 M) | IMPLEMENTED | audit checks 9 + repair; `nasm.ts:73` BMR×1.1 target floor |
| Max deficit rule | PARTIAL — fixed 20% deficit; no BMI-based cap; long-haul override to maintenance | `nasm.ts:62-70` |
| Age restrictions | PARTIAL — input clamp 14-90 only; no pediatric nutrition logic | `profile/route.ts:70` |
| Pregnancy / breastfeeding | **MISSING** — no field, no rule, no exclusion | schema + code sweep |
| Eating-disorder safeguards | **MISSING** | — |
| Underweight handling | **MISSING** — 30 kg input clamp only; no BMI-floor logic on targets | — |
| Allergy enforcement | IMPLEMENTED (8 allergens; synonym regex; critical, fail-closed on swap) | `audit-engine.ts:31-41,180-189`, swap 422 |
| Medical-condition rules | PARTIAL — Deep Scan conditions drive prompt text + signal gates + red-flag strings ("consult your doctor"); no hard exclusions | `vital-signals.ts:274-286` |
| Medication considerations | **MISSING** | — |
| High-risk users (child/elderly/pregnant) | **MISSING** | — |
| Liability posture | Disclaimer page + export + "not medical advice" red flags | `src/app/disclaimer/page.tsx`, `redFlags` |

## 15. DATA QUALITY / NUTRITION ACCURACY

**Origin:** 100% static, hand-authored literals in seed scripts (§5.2 #4). **No external source, no license tracking, no citation** — the words "USDA", "food composition", "source" appear nowhere in prisma/ seed data. SL values are owner/consultant estimates of household dishes (`DOCUMENTED_ONLY` in seed comments: "meals people actually cook").

- **Matching:** none — no fuzzy food matching because there is no food layer. **Fallback:** AI days invent numbers; audit checks only day totals.
- **Missing foods:** entire SL staples absent as components (e.g. no plain "red rice" side recipe, no mallum rows — they exist only embedded in plate rows).
- **Duplicates:** SL pack duplicated across two SQL files (idempotent by id); two identical-meaning global rows possible via "Global" country bucket (4 rows).
- **Incorrect/ambiguous names:** "balaya/balaya-class" fish; "King Coconut & Curd Power Cup"; "fish fillet (balaya/balaya-class) 180 g" for a *keto* row at 8 g carbs (plausible); `slk-004` vegetarian row containing "Maldive fish (optional)" — **internally contradictory data** that fires a CRITICAL `DIET_VIOLATION` if the row is ever selected for a vegetarian (audit regex includes `\bfish\b` over ingredients) — i.e., the data can *cause* the audit to fail plans built from it.
- **AI-generated nutrition values:** all AI-day meal numbers are unverified model outputs; the only defense is day-total banding. Unverified values reach users whenever day totals land in-band.
- **Missing portion sizes:** AI days (≤3 ingredients, amounts optional); DB days partial (free-text units).
- **How SL nutrition values are produced today:** human-entered estimates per dish row (e.g. "Red Rice & Kadala Curry Plate" 575 kcal / 19 P / 90 C / 14 F / fiber 11), no per-ingredient nutrition math exists in the system.

---

## 16. TESTING (nutrition-generation related)

**There is no unit/integration test framework.** `package.json` has no jest/vitest/playwright-test runner; `tests/` contains only shell scripts for runtime builds; `src` has zero `*.test.ts` files. All verification lives in **live audit scripts** (`scripts/*.mjs`) that run against the deployed site or D1:

| Script | What it actually checks | Type |
|---|---|---|
| `scripts/audit-recipe-slots.mjs` | Regex scan of every Recipe row for slot-role violations: sambols/condiments as snacks, sweets as non-snacks, >650 kcal breakfasts, <8 g-protein salad mains. Runs against `--remote` D1 (read-only). **This is the only cultural/slot logic in the repo — and it is a manual diagnostic, not a generation gate.** | data audit |
| `scripts/audit-all-plans.mjs` | Independent NASM/ACSM re-implementation (BMR/AF/splits/floors/caps recomputed from published constants, deliberately NOT importing src/lib) re-checking every stored plan + diet/allergen regexes. Reads `.audit-profiles.json`/`.audit-plans.json` dumps (refreshed via `dump-for-audit.mjs`). | E2E audit |
| `scripts/verify-health-batch.mjs` | Live: heat-water bonus math vs Open-Meteo temp; HEAT PROTOCOL note; **"gotukola no longer a snack"** (liked-candidates API only); /lk links | E2E live |
| `scripts/check-omnivore.mjs` | Mints a live SL omnivore profile, walks profile→generate→checkout, verifies targets honesty, ±8% bands, ≥90% protein days, variety count, audit score (AGENTS notes: STALE re demo grant) | E2E live |
| `scripts/verify-diet-regression.mjs` | Fresh vegan + omnivore-high-protein plans post-deploy; settles upgrades; reports engine | E2E live |
| `scripts/e2e-swap.mjs` | Liked-foods lock-in + audited swap (AGENTS: STALE — pre-fail-closed assumptions) | E2E live |
| `scripts/e2e-live.mjs` | Funnel walk health→profile→plan→scarcity→checkout→export (10 asserts) | E2E live |
| `scripts/test-day-latency.ts`, `test-parse-fail.ts`, `test-parser-offline.ts`, `test-truncation.ts`, `test-concurrency.ts` | Parser/salvage + AI-latency probes (ad-hoc, not CI-wired) | dev probes |
| `scripts/run-all-audits.mjs` | Sequential runner for the 15-suite release gate | harness |

**Required-test-case checklist (brief §13):**

- "Gotukola sambol cannot be a standalone snack" → **PARTIAL**: exists only as a liked-candidates data assertion in `verify-health-batch.mjs`; MISSING as a generation/audit invariant.
- "Rice-based lunch requires complete meal structure" → **MISSING**.
- "Portion quantities must be present" → **MISSING**.
- "Allergy food can never appear" → **PRESENT**: deterministic audit check 15 (critical) + fail-closed swap 422 (`VERIFIED_BY_TEST` historically via `run-all-audits` release gate; re-verified below in spirit by the runtime audit run).
- "Calories within tolerance" → **PRESENT** (check 4, ±8%) — `VERIFIED_AT_RUNTIME` this audit (fired correctly).
- "Protein within tolerance" → **PRESENT** (check 5, ≥90%) — `VERIFIED_AT_RUNTIME` (fired on 6 of 7 days for persona A and all 7 for C).
- "Repeated foods below threshold" → **PARTIAL**: warning-only check 20 — `VERIFIED_AT_RUNTIME` (fired while the 7×-ceviche plan still shipped).

## 17. SAMPLE GENERATION TEST (executed, read-only)

**Method:** executed the REAL pipeline code (`nasm.ts`, `vital-signals.ts`, `plan-builder.ts`, `audit-engine.ts` — byte-identical function bodies; the only change was stubbing the Prisma `db` boundary to a read-only JSON dump of the local D1's 153 recipes, which mirrors the seed files exactly) via Node type-stripping. No network, no AI calls, no production contact, no writes outside the OS temp dir. This tests the **database-baseline path** — the plan every user receives instantly (AI upgrade only replaces it on quality-gate success, and per AGENTS ~4 min later, if at all). AI-day behavior is assessed from prompt/audit code (§4, §8), not fabricated.

**Personas:** A) SL weight-loss F42 78 kg/158 cm, fat_loss, omnivore, Colombo, high stress · B) SL maintenance M35 72 kg/172 cm, omnivore, Kandy · C) SL vegetarian F28 60 kg/163 cm, fat_loss, Colombo.

**Slot-pool diagnosis (candidates after diet/allergy/cooking filters):**

| Diet | Total | breakfast | lunch | dinner | snack |
|---|---|---|---|---|---|
| omnivore | 152 | 27 | 43 | 56 | **26** (SL-only omnivore snack: **1**) |
| vegetarian | 88 | 24 | 30 | 14 | 20 |
| vegan | 63 | 13 | 27 | 10 | 13 |

### Plan A — SL fat-loss omnivore · target 1537 kcal, P156 · audit score **50, FAILED** (still ships as baseline)

| Day | Meals (slot:dish kcal/P) | Issue | Severity | Root cause |
|---|---|---|---|---|
| 1 | B:Kola Kenda 349/15 · L:**Ceviche Clásico** 407/48 · D:Ambul Thiyal 572/63 · S:Tuna Egg Lettuce-Wrap 210/19 | lunch is Peruvian ceviche in Colombo | major | macro-distance evicts SL rice plates; protein pass overrides rotation |
| 2 | B:Mung Eta Kenda · L:**Ceviche Clásico** 448/53 · D:Suya Skewers (Nigeria) · S:Protein Green Smoothie | ceviche repeat #2; protein-powder smoothie as "local" | major | top-up pass forces max-k×protein dish; no local-feasibility gate |
| 3 | B:Bread+Pol Sambol+Egg · L:**Ceviche Clásico** · D:Italian Caprese Chicken | ceviche repeat #3 | major | same |
| 4 | B:Egg Hoppers+Seeni Sambol · L:**Ceviche Clásico** · D:Ambul Thiyal · S:Lupini Bean Salad | ceviche #4; lupini beans not an SL market staple | major | same + AI-origin global pack rows |
| 5-7 | L:**Ceviche Clásico** every day (448/53); REPETITION flags fired (minor) | **7× same lunch; 0/7 rice lunches for a rice-culture user** | critical (cultural, ungated) | protein top-up (plan-builder.ts:265-293) deterministically re-picks ceviche; repetition check is warning-only; REPETITION minor never blocks |
| all | Audit: 6× PROTEIN_BAND major (129-140 g vs 156 g), CARB/FAT band minors, REPETITION minors | plan FAILED audit yet is delivered instantly | structural | baseline delivery is fail-open by design; no cultural gate exists |

### Plan B — SL maintenance omnivore · target 2519 kcal, P158 · audit score **80, passed** (5 repairs)

| Day | Meals | Issue | Severity | Root cause |
|---|---|---|---|---|
| 1 | B:Bread+Pol Sambol+Egg · L:Grilled Chicken Cobb Salad (incl. bacon) · D:German Turkey Rouladen · S:Tuna Boats | non-local mains; bacon in an SL household plan | major | same scoring math; higher kcal budget fits western plates better |
| 2-7 | SL breakfasts (Mung Wadei, Egg Hoppers, Kola Kenda, Pol Roti ✓) + world-tour mains (Salmon Bento, Ceviche, Steak+Chimichurri, Bandeja Paisa, Seitan Harissa, Souvlaki) | breakfasts culturally right, lunches/dinners not | major | SL breakfast pool survives scoring; SL lunch pool (vegan-heavy rice plates) still loses on protein distance |
| all | CARB_BAND minors (125-243 g vs 270 g target) ×7; FAT_BAND minors ×6 | target internally near-unreachable from pool | minor | pool carb ceiling (rice plates capped by k) vs high target |
| 4,7 | "Tuna Egg Lettuce-Wrap Boats" 3× | repetition warning only | minor | warning-only gate |

### Plan C — SL vegetarian fat-loss · target 1450 kcal, P132 · audit score **38, FAILED** (7× PROTEIN_BAND major)

| Day | Meals | Issue | Severity | Root cause |
|---|---|---|---|---|
| 1-7 | Lunch alternates **Seitan & Broccoli Stir-Fry (4×) / Seitan & Chickpea Harissa Bowl (3×)**; dinners Tempeh Kottu/Egg Hoppers/Paneer Tikka; snacks Protein Green Smoothie/Yogurt Parfait/Lupini Salad | seitan + protein powder presented as SL vegetarian food; protein 76-91 g vs 132 g target all week; carbs +23-36% over band | major | vegetarian SL pool lacks high-protein anchors (known gap, AGENTS); top-up pass latches onto the only dense dishes; audit warns, delivery proceeds |
| all | REPETITION minors ×3 dishes | still ships | major | warning-only |

**Cross-cutting runtime findings:**
- **Portions:** DB meals display ingredient amounts, but only repaired days have amounts consistent with scaled kcal (day 1 of Plan A was rescaled 384→349 kcal AND 170 g→154 g fish — repair works when it fires; days 2-7 show base amounts beside scaled macros). Non-metric units ("1 can", "2 tbsp", "as needed") never scale.
- **Audit correctness:** the 27-check engine itself behaved exactly as coded (bands, floors, repetition) — `VERIFIED_BY_TEST` this run.
- **What did NOT happen:** no dish existed that violated allergens/diet; the failures are cultural-structural, not numeric.

**AI-path note (not executed):** the sample covers the deterministic baseline; AI days (glm-4.6, temp 0.8) are the path where "Gotukola sambol snack" / "rice + karawala" actually arise; code analysis in §4/§8 shows nothing in prompt or audit prevents them, and the score-70 gate keys on numeric/regex checks only.

## 18. TOP 20 ARCHITECTURE WEAKNESSES (ranked)

| # | Rank | Problem | User impact | Root cause | Files | Risk of changing |
|---|---|---|---|---|---|---|
| 1 | CRITICAL | No meal/composition ontology: side-dish, staple, accompaniment, standalone roles don't exist | Sambol-class items land as snacks/meals; "rice+karawala" passes | Data model has one flat Recipe + mealType string | schema, plan-builder, audit-engine | Medium — additive tables; swap/audit must learn roles |
| 2 | CRITICAL | AI days have unrestricted dish/portion freedom; only day-total bands validate | Culturally absurd meals reach users when numerically clean | Prompt-centric design; audit lacks cultural gates | ai-engine, audit-engine | Low — add deterministic validators pre-audit |
| 3 | CRITICAL | Macro-fit scoring evicts the entire local cuisine for high-protein targets | SL users get ceviche/world-tour plans; trust collapse | `−10×macroDistance` dwarfs +16 local bonus; protein pass then re-picks globally | plan-builder.ts:77-108,265-293 | Medium — needs cuisine-aware budgets + per-slot local quotas |
| 4 | CRITICAL | Protein top-up pass defeats rotation (deterministic daily repetition) | 7× same lunch | ranked-by-gain override has no usage penalty | plan-builder.ts:265-293 | Low |
| 5 | CRITICAL | Baseline ships regardless of audit result (fail-open delivery) | Failed-score plans (38-50) delivered instantly | "Plans always deliver" promise implemented literally | generate-plan/route.ts:84-95 | High — changes the core product promise |
| 6 | HIGH | No portion engineering: nutrition scaled, ingredient text not; mixed units unscaleable | "Missing exact portion sizes"; kcal users can't cook to | amount is display-string; no unit system, no cooked/raw basis | schema, recipeToMeal, rescaleDay | Medium — data migration to structured amounts |
| 7 | HIGH | Repetition gate is warning-only and post-hoc | Monotonous weeks | check 20 minor; no selection-time penalty beyond top-6 | audit-engine.ts:220-223 | Low |
| 8 | HIGH | Diet×slot pools can be empty/tiny (SL omnivore snack=1; keto SL≈3 dinners) | 4-dinner keto days; single-snack weeks; cross-slot borrow passes wrong roles | pool construction + BORROW_FROM heuristics | plan-builder.ts:209-217,121-126 | Medium |
| 9 | HIGH | Swap-options cross-slot fallback offers any dish for any slot when pool<3 | "Gotu Kola Sambol" offered as snack | `exact.length>=3 ? exact : recipes` | swap/route.ts:44 | Low |
| 10 | HIGH | No learning loop: no dislikes/skips/ratings/consumption | Personalization never improves; regenerations repeat mistakes | only likedRecipes + check-ins exist | schema | Medium — additive |
| 11 | HIGH | Nutrition values are unaudited hand-entered integers | Accuracy unknowable; can't defend claims | no source column, no provenance, no food layer | seed scripts | High — dataset program needed |
| 12 | HIGH | Vegetarian-tagged data contains fish ("Maldive fish (optional)") | CRITICAL audit failure whenever row selected for vegetarians | data entry vs regex audit conflict | slk-004 + audit-engine.ts:45 | Low (data fix) |
| 13 | MEDIUM | AI meals: ≤3 ingredients, ≤2 steps (compact rule), empty amounts accepted | Uncookable meals; blank amount column | COMPACT OUTPUT rule + normalizer accepts '' | ai-engine.ts:188,360-366; Dashboard render | Low |
| 14 | MEDIUM | cuisine:'indian' for Sri Lanka; 7-cluster cuisine model | SL distinctiveness diluted; affinity math coarse | countries.ts mapping | countries.ts:48 | Low |
| 15 | MEDIUM | Weather hot-band mismatch: prompt says hot >28 °C, weather band hot ≥32 °C | Inconsistent cooling emphasis | two definitions of "hot" | ai-engine.ts:21 vs weather.ts:16-22 | Low |
| 16 | MEDIUM | Fiber: no target computed; audit floor 18 g below its own cited WHO 25 g | Sub-fiber plans pass | floor constant + message text disagree | audit-engine.ts:114,151 | Low |
| 17 | MEDIUM | micronutrients via name-regex proxies (iron/omega-3 by dish-text) | False confidence both directions | no food-nutrient data | audit-engine.ts:243-256 | High (needs dataset) |
| 18 | MEDIUM | Safety gaps: pregnancy, ED, underweight, medication absent; age clamp only | High-risk users get deficit plans | out of original scope | profile route, nasm.ts | Low (rules) + product decision |
| 19 | LOW | Grocery layer absent while plans imply shopping | Manual work for users | never built | — | New layer |
| 20 | LOW | Repo hygiene: seed-all.mjs hardcodes `/home/z/my-project` (broken here) and still seeds fake scarcity counters 376/91 (contradicts the "real zeros" reset); docs referenced in AGENTS (MASTER_PLAN/FEATURES/ARCHITECTURE/SCIENCE/DATA_SOURCES) absent from docs/; handover .docx not in repo root | Re-running seeds reintroduces fake counters; onboarding an architect is harder | sandbox-era scripts left in place | scripts/seed-all.mjs, docs/ | Low |

## 19. WHAT IS ALREADY GOOD (preserve — evolution, not rewrite)

1. **NASM target chain** (`nasm.ts`): clean, testable, source-cited, vegan-aware protein floor/cap, heat + cycle + recovery adjustments. Future family-per-member targets reuse it as-is.
2. **Baseline-then-upgrade delivery** (`generate-plan` + `plan-upgrade.ts`): serverless-correct poll-driven state machine with locks, budgets, and fail-open delivery — genuinely good distributed design. Keep the pattern; tighten the gate inputs (cultural/portion gates belong in the same pipeline).
3. **AI-upgrade quality gate** (`plan-upgrade.ts:174-181`): "AI must beat the audited baseline" is the right shape (measured evidence in comments: score-35 AI plans were shipping over score-80 baselines before it).
4. **Fail-closed server-authoritative swaps**: allergen/diet fail-closed 422 + week re-audit + persistence (`swap/route.ts`) — the model for how ALL plan mutations should behave.
5. **Deterministic-first philosophy**: instant DB plan means zero hard dependency on AI availability; parser salvage paths are thoughtful (truncated-JSON brace walker).
6. **Independent audit script** (`audit-all-plans.mjs`): re-implements the standards rather than importing the engine — exactly the right verification stance; extend it instead of replacing it.
7. **Data honesty infrastructure**: real counters, launch-window server truth, GDPR export, one-account email normalization — orthogonal to food but foundational trust assets.
8. **The SL recipe pack itself**: 72 curated, culturally genuine dishes with Sinhala names and household formats (plate-style staple+curry rows) — a seed corpus a cultural engine can be built ON (they already encode plate structure in a single row; the redesign should decompose rather than discard).
9. **27-check deterministic audit**: fast, free, unfoolable numeric layer — keep as the inner ring; add cultural/portion rings around it.

## 20. MIGRATION-RISK MAP (estimates only — nothing implemented)

| Change | Schema | New service/engine | Notes |
|---|---|---|---|
| Slot-role validator (side/condiment can't be standalone) | NO SCHEMA CHANGE (tags suffice short-term) | NEW VALIDATION LAYER | ship before anything else; kills gotukola-class bugs in all paths |
| Portion completeness gate (meal must show ≥1 scaled amount) | NO SCHEMA CHANGE | NEW VALIDATION LAYER | repair already rescales g/ml; extend units |
| Structured ingredient units (gram + household) | SMALL (ingredients JSON → `{item, grams, household}`) | conversion helpers | dataset backfill is the real cost |
| Per-cuisine slot quotas / local-first selection | NO SCHEMA CHANGE | plan-builder scoring change | fixes #3/#4; A/B via audit-all-plans |
| Meal = composed components (staple+main+sambol) | MAJOR (MealComponent tables + decomposition of plate rows) | NEW DETERMINISTIC ENGINE (compositor) | the cultural core of the redesign |
| Household / members / shared meals / per-member portions | MAJOR (§12 model) | targets reuse; swap per household plan | additive; no breakage of solo flow |
| Learning loop (dislikes/skips/ratings → generation) | SMALL-MEDIUM (feedback tables) | weighting hook in plan-builder + prompt block | additive |
| Verified nutrition dataset (per-ingredient, sourced) | MAJOR (Food entity) | NEW DATASET + matching service | the long pole; gates every accuracy claim |
| Grocery aggregation from scaled recipes | SMALL (derived, no storage needed initially) | aggregation function + UI | needs structured amounts first |
| Safety expansions (pregnancy/ED/underweight) | NO SCHEMA CHANGE (flags exist? pregnancy MISSING → SMALL) | target-adjust rules + exclusions | legal review required |
| Replace per-day AI freedom with AI-as-editor (model edits a composed deterministic day) | NO SCHEMA CHANGE | NEW AI PROMPT | flips the freedom ratio; audit engine unchanged |

## 21. FILE / MODULE REFERENCE APPENDIX

| Area | Files |
|---|---|
| Target math | `src/lib/nasm.ts` · `src/lib/vital-signals.ts` (target plan, water) |
| Deterministic generator | `src/lib/plan-builder.ts` (filters, scoring, slots, scale, compose) |
| AI generator | `src/lib/ai-engine.ts` (prompts, parser, normalizer) · `src/lib/ai-client.ts` (providers) |
| Upgrade state machine | `src/lib/plan-upgrade.ts` · `src/app/api/plan/route.ts` (poll driver) |
| Audit | `src/lib/audit-engine.ts` (27 checks, repair, AI auditor, corrector) |
| APIs | `src/app/api/profile/route.ts` · `generate-plan/route.ts` · `plan/route.ts` · `plan/swap/route.ts` (+`swap-options` re-export) · `recipes/liked-candidates/route.ts` · `checkin/route.ts` · `photolog/route.ts` · `export/route.ts` |
| Data | `prisma/schema.prisma` · `prisma/d1-schema.sql` · `prisma/d1-seed.sql` · `prisma/d1-seed-sl-append.sql` · `prisma/seed-snacks.sql` · `scripts/seed-sl-recipes.mjs` · `scripts/seed-sri-lanka-recipes.js` · `scripts/research/recipes-p1.ts`/`p2.ts`/`seed.ts` |
| Client | `src/components/ai-diet/OnboardingQuestionnaire.tsx` · `GeneratingScreen.tsx` · `Dashboard.tsx` (meal cards + SwapSheet) · `FreeDashboard.tsx` · `src/lib/store.ts` |
| Tests/audits | `scripts/run-all-audits.mjs` + 15 suites (§16 table) · `scripts/audit-recipe-slots.mjs` · `scripts/audit-all-plans.mjs` · `scripts/dump-for-audit.mjs` |
| Weather/culture | `src/lib/weather.ts` · `src/lib/countries.ts` · `src/lib/coach.ts` (not generation) |

---

## DATA THE EXTERNAL ARCHITECT NEEDS MOST (30 findings)

1. Two-engine architecture: instant deterministic baseline (always delivered) + poll-driven AI upgrade gated at `score ≥ max(baseline,70)` — any redesign must preserve instant delivery.
2. The 27 "gates" are real but entirely numeric/regex; zero cultural, meal-role, portion-completeness, availability, or budget checks exist.
3. Baseline audit result does NOT block delivery — failed-score (38-50) plans ship by design.
4. One flat `Recipe` table is the entire food model: no Food/Ingredient/Meal entities, no side-dish/accompaniment roles, no substitutions.
5. 153 recipes total; SL=72 (b13/l22/d19/s18). SL omnivore snack pool = **1**; SL keto ≈ 3 dinner plates. Pool sparsity drives cross-slot borrowing.
6. `Gotu Kola Sambol & Chickpea Salad` exists as a LUNCH row; the gotukola-snack fix (2026-09-22) was data-only; the class of bug remains reachable via AI path, empty-pool borrow, and swap cross-slot fallback (`swap/route.ts:44`).
7. "Karawala" appears nowhere in data — all such meals are LLM-invented; AI meal identity/amounts/roles are 100% model-owned.
8. `DAY_SYSTEM_PROMPT` rule 10 caps AI meals at 3 ingredients / 2 short steps / <1400 chars — uncookability is prompt-mandated.
9. AI `normalizeDay` accepts empty amounts (`''`) and unknown slots default to lunch; cuisine/country are blanked to `''`.
10. Repetition check is warning-only; runtime-verified 7×-identical lunch shipped because the protein top-up pass deterministically re-picks the max k×protein dish and overrides rotation.
11. Macro-distance scoring (−10×dist) mathematically evicts SL rice-plate lunches for fat-loss/high-protein targets (runtime-verified: 0/7 rice lunches, ceviche 7×).
12. Portion system: k∈[0.6,1.4] (keto envelope; 1.5 anchor override) scales NUMBERS only; amounts rescaled only by repair (0.75-1.35, g/ml regex only, off-band days only); non-metric units never scale; no cooked/raw basis.
13. Fiber has no computed target; audit floor is 18 g while its own message cites WHO ≥25 g.
14. Micronutrients are name-regex proxies (iron/omega-3/plant-diversity) — no nutrient data exists.
15. All nutrition values are hand-entered integers in seed scripts with no source/license/provenance fields; some are internally contradictory (vegetarian row containing fish → CRITICAL audit failure when selected).
16. Sri Lanka is `cuisine:'indian'` + `country:'Sri Lanka'` (+10/+6 scoring bonus); there is no SL cuisine identity in the model.
17. Allergies: 8 fixed ids, tag filter at build + synonym-regex audit; fail-closed on swaps; English-only regexes.
18. Diet ranks are nested inclusivity lists; keto also hard-filters carbs>30 g at build and caps 50 g at audit.
19. Swaps: server-authoritative, fail-closed 422 on compliance, splice→rescale→full-week re-audit→persist. This is the mutation pattern to generalize.
20. likedRecipes (≤20 of 40 candidates) is the ONLY preference memory; check-ins store weight/energy/mood but feed nothing back into generation.
21. No grocery/pantry/leftover/budget layer exists anywhere.
22. No Household concept; Profile:MealPlan is 1:1; family planning needs a MAJOR migration (conceptual model in §12).
23. Safety implemented: 1200/1500 floors, BMR×1.1, protein 0.8-3.5 g/kg, deficit guard for long-haul, red-flag strings. Missing: pregnancy, breastfeeding, ED, underweight, medication, child/elderly logic (age clamp 14-90 only).
24. AI providers cascade: external z.ai glm-4.6 (thinking off) → Workers AI llama-3.2-3b → sandbox SDK → deterministic engine. Vision: llama-3.2-11b / glm-4.5v. Concurrency capped at 2 (measured 429s).
25. The week-level AI path (`SYSTEM_PROMPT`, `generatePlanWithAIParallel`) is unused in production; per-day prompts are the only live path.
26. Weather: Open-Meteo city-geocoded, bands hot≥32/warm≥24/mild≥15/cold≥3; prompt text says hot >28 °C — definitions disagree.
27. `audit-recipe-slots.mjs` (sambol-as-snack regex diagnostics) and `audit-all-plans.mjs` (independent NASM recompute) already exist — the cultural validator and independent verifier skeletons for the redesign.
28. No unit tests, no CI test framework; release gate = 15 live audit suites run manually (`run-all-audits.mjs`); two are flagged STALE (e2e-swap, check-omnivore) in workspace docs.
29. Paid gating affects delivery only (`isPaid` → full plan vs 3-meal blurred preview), never generation.
30. Runtime execution of the real engine (this audit, sandboxed) is reproducible: the pipeline is pure over `{recipes dump, answers, targets, weather}` — an excellent property for building a deterministic cultural compositor with golden tests.

*Audit performed read-only. Local D1 snapshot: 153 recipes. Runtime evidence reproducible via the temp-dir harness (deleted after audit; method documented in §17). No secrets were read, exposed, or transmitted.*
