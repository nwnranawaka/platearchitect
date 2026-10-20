# 08 — Smart Plate Spec (as built)
- **Components**: 31 curated Sri Lankan foods across 7 categories (staple, protein_main,
  pulse_curry, veg_curry, leafy_side, sambol, extra) — `src/lib/smart-plate/foods.ts`.
  Per-100 g EDIBLE COOKED macros; kcal ALWAYS derived 4P+4C+9F; bilingual names/aliases;
  household units calibrated to grams (හැඳිය 90 g etc.); per-meal bounds; prep variants
  (thick/thin coconut milk, dry-fry) as fat multipliers; allergen + diet exclusions;
  provenance tiers (T1-slfdb / T2-usda / T3-curation) with references.
- **Optimizer** (`engine.ts`): pure, deterministic, no I/O. Pipeline: hard validation
  (dupes/NaN/unknown) → allergen/diet hard-gate (422 with reasons) → seed typicals →
  density-weighted protein anchoring with a 1.15× slot-energy ceiling → energy projection
  (grow staple→protein→veg / shrink sambol→staple→…, 15 g household steps) → fiber nudge →
  verdict (fits ≤±10% kcal & ≥−15% protein / adjust ≤±25% / review) + honest confidence
  (estimate when any T3 present) + assumptions + warnings. Locked foods are never moved.
- **NLU** (`nlu.ts`): deterministic bilingual alias matcher (containment + token overlap,
  score ≥45), unknowns surfaced — never guessed. Sinhala sentence verified:
  "අද බත්, පරිප්පු, මාළු කරි, බෝංචි, පොල් සම්බෝල තියෙනවා" → all 5 components, 0 unknown.
- **APIs**: `/api/plate/foods` (catalog), `/api/plate/parse`, `/api/plate/calculate`
  (personalized when profileId, neutral-labeled otherwise), `/api/plate/save` (+GET/DELETE),
  `/api/plate/log` (+GET), `/api/plan/replace` (splice → autoRepair → FULL week audit →
  fail-closed on criticals → persist planJson+auditJson). Arithmetic is server-side only.
- **UI**: `SmartPlate.tsx` dashboard tab "Build Plate" — slot picker, Build + "What's
  Cooking at Home?" modes, gram steppers, variant selects, per-component locks, bilingual
  result cards with household measures + reasons, Save/Replace/Log actions, saved-plate chips.
- **Semantics**: planned meals (planJson, audited) vs actually-eaten (MealLog) are separate
  stores; a log never mutates a plan.
- **Tests**: 16 unit tests (`tests/smart-plate.test.mjs`): canonical plate fit, macro-energy
  recon ≤0.5%, determinism byte-identical, allergen/diet hard-gates, vegan plate, input
  guards, locks, variants, Sinhala corruption guard, slot-valid role classification, honesty
  of estimate confidence.

# 09 — Food provenance & safety
Tiers: T1 SLFDB published (derived reference), T2 USDA FDC analog (public domain),
T3 curated estimate (±20%, flagged in-product). No value labeled "verified" without T1/T2.
No bulk dataset redistribution; per-value references in `foods.ts`. Safety: allergen and
diet hard-gates run at calculate AND at plan/replace (same synonym engine family as the
audit). General-wellness disclaimers on every plate result (EN+SI).

# 10 — Household & permissions
Family Kitchen V1: Household + HouseholdMember tables (additive, unique(householdId,
profileId), 6-adult cap). Invite-code join (household id), leave. "plates" action scales ONE
shared menu per adult via the Smart Plate engine with per-member targets+constraints;
consolidated shopping list. Flagged dark in production (`FAMILY_KITCHEN_ENABLED` absent →
503 + hidden tab); enabled only in .dev.vars. Child profiles out of scope (V1 adults-only).

# 11 — API & schema contracts
Additive migrations applied remote+local with pre-migration export
(`backups/d1-pre-v3-2026-10-21.sql`): PlateSave, MealLog, Household, HouseholdMember.
All new routes validate + bound inputs (1–12 components, 0<g≤1200, slot enums);
/api/profile gained enum guards (activity/diet/goal/sleep) closing the NaN-targets hole.
Contracts live in route files; regression: tests/audit-meta + smart-plate suites.

# 12 — UX / onboarding / website
Landing: new "How It Works" section (real 1:23 recording, EN/SI sources, captions +
transcript fallback, click-to-play) + visitor plate demo (illustrative, disclaimed).
/lk gets both in Sinhala. No pricing/entitlement changes. Quick-intake onboarding mode and
in-flow language switch remain backlog (documented in 17).

# 13 — Test plan & results (2026-10-21)
- `npm test`: 60/60 PASS (44 engine/audit + 16 smart-plate).
- `npx tsc --noEmit` clean; `npx eslint src` clean; `npm run cf:build` clean.
- `scripts/verify-landing-sections.mjs`: 10/10 vs LOCAL and vs PRODUCTION.
- Production plate flow: parse/calculate/replace/re-audit/save/log/snack-reject all green
  (throwaway profile purged; 2 real profiles preserved).
- Post-deploy `run-all-audits.mjs`: see 16-release-evidence.md.

# 14 — Video storyboard & fidelity
Deliverables in `artifacts/v3/video/` (mirrored to `public/media/`):
onboarding_full_mobile_qa.mp4 (3:53, 390×844, H.264) — REAL full QA walkthrough:
landing → signup → all 24 questions → generating → paywall (declined) → free dashboard →
[edit cut: LOCAL-ONLY test entitlement grant] → dashboard → Build Plate → calculate →
adjust → save → replace planned lunch → persistence re-check.
how-it-works_{16x9,9x16}_{en,si}.mp4 (1:23, 1920×1080 / 1080×1920, H.264 30fps,
burned captions) + captions_{en,si}.srt + .vtt + poster.webp — assembled from REAL app
recordings (title/outro cards generated; no fake UI). Recording method: Playwright chromium
screencast (webm) → ffmpeg 9.0.2 (libx264). Fidelity notes: footage captured from the local
build of THIS deploy (identical bundle); one edit cut as marked; no audio track (captions
by design); Sinhala caption font Nirmala UI. Provenance: recorder scripts
`scripts/record-v3-onboarding-qa.mjs`, `scripts/record-v3-demo.mjs`,
`scripts/build-v3-videos.mjs` — reproducible.

# 15 — Deployment & rollback
Deployed 2026-10-21 via `npm run cf:deploy`: Worker `ai-diet-architect`,
**Version bbfaaa16-a05f-4221-a712-edc76f103a36**. Rollback: `npx wrangler rollback`
restores the previous Worker code; D1 changes are ADDITIVE-ONLY (PlateSave/MealLog/
Household/HouseholdMember + Profile enum-guards code) — data rollback not required and
NOT provided by wrangler rollback (documented). Secrets: SESSION_SECRET added (dual-verify
keeps existing ADMIN_TOKEN-signed sessions valid). Pre-deploy D1 export taken.

# 16 — Release evidence
- Health: ok, recipes 153, stripe live (post-deploy, 2026-10-20T22:38Z).
- Landing sections 10/10 vs production; media 200s (poster/vtt/mp4 range).
- Smart Plate prod: parse ✓ calculate ✓ (617 kcal canonical), replace ✓ re-audit 26/29
  (pre-existing protein-band majors — see 17), save/log ✓, snack-slot 400 ✓.
- Family flag: production DARK (enabled:false) ✓.
- Full audit harness: results in artifacts/v3/audit/run-all-audits-postdeploy-2026-10-21.log.

# 17 — Known issues & next actions
1. SL recipe pool protein depth: fresh 172 g-protein-target plans carry PROTEIN_BAND majors
   (pre-existing; plate replaces don't worsen). Next: seed higher-protein SL rows.
2. verify-launch-offer expects an ARMED window — fails-by-design when expired (stale
   expectation, not a product defect). Next: add an "expired-window" assertion mode.
3. Local wrangler dev on Windows: flaky workerd native crash on generate-plan + external
   D1 writes invisible until restart (miniflare caches) — local-env only.
4. LK legend/claims: vegetarian fish semantics follow existing app policy (excludes fish).
5. Family Kitchen production enablement = owner decision (flag + pricing).
6. Quick-intake onboarding mode + in-flow language switch — backlog.
7. AI-assisted free-text dish parsing (LLM → validated IDs) — deterministic engine shipped;
   LLM assist optional next.
