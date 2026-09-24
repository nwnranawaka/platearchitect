# CHANGELOG

## 2026-09-24 — feature/nutrition-engine-v2-phase1 (NOT deployed)
### Phase 0 — continuity
- Git baseline established: checkpoint commit `13bc8c6` (tag `checkpoint-pre-phase-1-20260924`) snapshots the entire production system, previously uncommitted since 2026-09-07. Secrets and sandbox junk excluded.
- Docs set created (ARCHITECT_PROTOCOL, PROJECT_STATE, NUTRITION_ENGINE_V2, CULTURAL_ENGINE, PORTION_ENGINE, FOOD_DATA_PROVENANCE, FAMILY_ARCHITECT, MIGRATION_PLAN, TEST_MATRIX, KNOWN_ISSUES, CHANGELOG, CURRENT_CHECKPOINT, decisions/ADR-0001..0006).
- Read-only local D1 snapshot: `backups/local-d1-recipes-snapshot-2026-09-24.json` (153 recipes).
- Baseline verification: tsc clean · eslint clean · cf:build exit 0.

### Phase 1 — production hardening (all code-level, no schema, no DB writes)
- **Meal roles** (`src/lib/meal-roles.ts`): 10 roles, deterministic classifier over existing recipe data, per-recipe override table, SRI LANKA backfill via classifier (no DB writes).
- **Hard slot/role validator**: `slotRoleIssues()` in meal-roles.ts; wired into plan-builder selection, swap options/apply, and the audit engine (new check `MEAL_ROLE_VALIDITY`).
- **Cross-slot fallback removed** (`swap/route.ts`): options are exact-slot only; explicit `no_valid_candidates` state; apply fail-closed on role violations (422).
- **Culture hard filter** (`src/lib/culture.ts` + plan-builder): `cuisinePref=local` + SL ⇒ Sri Lanka recipes only; MIXED ⇒ ≤1 international meal/day; western unchanged; non-SL markets unchanged.
- **Repetition**: selection-time usage exclusion (max 2 uses/week/recipe) incl. protein top-up pass; usage-aware rotation with profile-derived rotation salt for safe-retry diversity.
- **AI production freedom removed** (`ai-engine.ts` `selectDayCandidatesWithAI` + `plan-upgrade.ts`): AI receives server-filtered candidate IDs per slot and returns picks; unknown IDs rejected → audited DB day retained. Free-text AI dishes can no longer enter production plans. Legacy free-text generator retained only as non-shipping draft utility behind `AI_FREE_TEXT_DRAFTS` (default off).
- **Portion completeness** (audit check `PORTION_COMPLETENESS`): all-blank ingredient amounts ⇒ major finding (blocks AI ship; visible on baseline).
- **Safe-ship gate** (`generate-plan/route.ts`): safety-critical failures (allergen/diet/calorie-floor/target-safety/protein-safety) block the baseline; deterministic safe-retry ladder (rotation salt re-run ×2) before fallback; repair notes logged. Quality-band majors stay visible, never silently shipped as "passed" (ADR-0005).
- **Vegetarian fish-text guard** (`plan-builder.ts`): fish-text recipes excluded for vegetarian/pescatarian? (pescatarian allows fish — vegetarian only) profiles pre-selection — mitigates K2 without DB edits.
- **Tests** (`tests/`, `npm test`): node:test golden suite — cases 1-10 of the mandatory regression list implemented; 11-12 deferred (documented, not faked).
- Copy: "27 gates" references updated to reflect 29 gates where present in code/UI strings (17 phrase + 4 Sinhala replacements).
- **Pre-existing bug found by the new test suite and fixed**: audit allergen synonym lookup keyed by map keys (peanut/tree nuts/eggs) while users carry ids (nuts/egg) — the synonym engine (satay→peanut etc.) never ran for nut/egg allergies. Canonical id→keys union now used in both audit scans and swap compliance (tests assert satay is caught).
- **Pre-existing data bug documented (K11)**: rows rc_t15_seitan_01/02 carry double-encoded tags in D1; test harness decodes defensively; data fix deferred (frozen).
- Verification (local only, no deploy): npm test **41/41 PASS** · tsc --noEmit clean · eslint src clean · npm run cf:build exit 0.

### Not done (frozen by safety override)
Production deploy · production D1 writes · schema migrations · live audit suites (production-touching) · nasm.ts formula changes.
