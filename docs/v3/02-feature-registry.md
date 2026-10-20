# 02 — Feature Registry (verified 2026-10-21)

| Feature | Status | Proof |
|---|---|---|
| 24-question assessment + 8-signal Deep Scan | ✅ live | OnboardingQuestionnaire.tsx (1197 ln); verify-gate-live 8/8, e2e-live 10/10 |
| Accounts: Google/Facebook OAuth + email | ✅ live | social-auth.ts; audit-auth-flow 13/13, verify-social-dialogs 10/10 |
| Plan generation (DB baseline → AI upgrade, quality-gated) | ✅ live | plan-builder.ts + plan-upgrade.ts; e2e-live walks generate→plan |
| 29-gate audit + auto-repair | ✅ live | audit-engine.ts AUDIT_CHECK_NAMES (deployed copy says 27 — drift P1-2) |
| Meal swap w/ fail-closed re-audit | ✅ live | /api/plan/swap; mealComplianceIssues |
| Free tier + paywall | ✅ live | FreeDashboard + StripePaywall; verify-free-tier 9/9 |
| Stripe checkout (monthly/lifetime/runner/launch), amount-gated | ✅ live | audit-links-payments 26/26; verify-payments exit 0 |
| Webhook entitlements (HMAC, fails closed) | ✅ live | /api/stripe/webhook |
| Daily coach, check-ins, streaks | ✅ live | CoachTab.tsx, /api/checkin |
| Weather-adapted plans (Open-Meteo city-level) | ✅ live | weather.ts; verify-health-batch 6/6 |
| Photo log (AI vision, optional) | ✅ live | /api/photolog |
| Admin cockpit | ✅ live | /admin (verified in code + manual reports) |
| Campaign analytics + geo country | ✅ live | /api/track + pa_geo_cc |
| Email flows (Resend) | ⚠️ code live; sending fails until domain TXT published (verified absent 2026-09-16) | email.ts |
| Sinhala surfaces (/lk, /jog, founder-48) | ✅ live | verify-sinhala-pref, verify-lk exit 0 |
| Scarcity honesty + 48h window machinery | ✅ live (window expired by design) | verify-launch-offer failures = stale expectation, see 01 |
| Mobile-first UI (bottom tabs, splash, PWA) | ✅ live | audit-mobile exit 0 |
| **Smart Plate (multi-curry builder)** | ❌ missing | V3 Phase 3 |
| Household measures → grams math on arbitrary combos | ❌ missing | V3 Phase 3 |
| Bilingual food search w/ synonyms | ❌ partial (liked-candidates picker only) | V3 Phase 3 |
| Family Kitchen | ❌ missing (spec exists docs/FAMILY_ARCHITECT.md) | V3 Phase 4 |
| Public how-it-works video | ❌ missing | V3 Phase 7 |
| Planned-vs-consumed meal semantics | ❌ missing (swap ≠ log) | V3 Phase 3D |

# 03 — User Journey & Friction (browser-verified)
1. `/` (EN, fresh) → long single-page landing → CTA "Architect My Plan" → AccountGate (signup BEFORE
   assessment) → 24 questions (~16 core + 8 deep-scan, auto-advance, skippable deep-scan) → liked-foods
   picker (40 candidates, pick ≤20) → generating theater (min 11s, AI grace 33s, cap 50s) → paywall
   (blurred day-1 teaser) → free dashboard or checkout → dashboard (6 tabs, mobile bottom bar).
2. **Friction found:** (a) stale-storage ghost paywall (P0-1) intercepts returning visitors;
   (b) 24-question wall with no quick-intake mode (V3: quick mode); (c) paywall appears BEFORE any
   value beyond teaser (kept by business design; free dashboard exit exists); (d) no "Build My Plate"
   entry — flagship gap; (e) onboarding has no language switch (Sinhala strip only for /lk arrivals).
3. Swap loop verified by e2e-live: view day → swap options → apply → re-audit.

# 04 — Security & Payments Risk
- Verified: webhook HMAC + amount gating; sessions HMAC-signed; admin HMAC cookie 12h; rate limit on
  /api/track and /api/support; security headers in middleware; secrets as Workers secrets only.
- Risks: (R1) session key = ADMIN_TOKEN w/ 'dev-only' fallback (P1-4 → SESSION_SECRET); (R2) tracked
  .env file (audit contents before any commit; no secrets observed in .env beyond local defaults —
  verified 2026-10-21); (R3) /api/plan?profileId= returns profile+plan w/o auth (known design:
  profileId is an unguessable cuid; still flagged — V3 keeps, documented); (R4) support endpoint
  stores free-text (rendered escaped in cockpit — verified pattern).
- Payments: untouched in V3 except copy; amounts re-verified via audit-links-payments post-deploy.

# 05 — Nutrition Data Audit
- Recipe macro data: seeded tuples (91 base + 56 SL + 6 snacks), provenance = curated estimates
  (docs/FOOD_DATA_PROVENANCE.md); audit gates check consistency, not external truth.
- V3 Smart Plate introduces per-100g-cooked component data with explicit provenance tiers:
  T1 = SLFDB-published values where available, T2 = USDA-FDC analog mapping (documented), T3 =
  curated estimate range (flagged, wide). No value labeled "verified" without T1/T2 source rows.
  Sources consulted: foodcompositiondb.lk (SL), USDA FDC SR Legacy (public domain), FAO recipe-yield
  methodology. License note: USDA FDC public-domain OK; SLFDB values entered as derived references
  with citation, not bulk copy.
- Known data bugs (v2 branch K11): rc_t15_seitan_01/02 double-encoded tags (fix in Phase 2 batch).

# 06 — Gap Backlog (ranked)
P0: stale-view ghost paywall. P1: claims alignment (gate count, medical wording, 24-signal label);
SESSION_SECRET; seitan tag fix. P2: junk files; dead /api stub; unused deps; stale scripts
(e2e-swap, check-omnivore, verify-admin); GOAL_LINE dead keys. V3 features: Smart Plate (Phase 3),
Family Kitchen (Phase 4), quick onboarding + IA (Phase 5), videos (Phase 7).

# 07 — Architecture Map
see 01 §Stack + agent inventory (routes/api/libs tables archived in artifacts/v3/audit/).
Boundary rule for V3: client UI → /api/plate/* → deterministic engine (src/lib/smart-plate/*) →
D1 (additive tables). LLM used only for parsing free text ("What's cooking at home?") into component
IDs (ADR-0003 selector pattern reused); arithmetic never from the LLM.
