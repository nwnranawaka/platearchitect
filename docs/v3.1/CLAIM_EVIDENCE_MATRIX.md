# CLAIM_EVIDENCE_MATRIX — every public claim → behavior → evidence
Verified against production d324c81b (2026-10-27). Live-uncached checks
(`verify-responsive-v31`, `verify-landing-sections`, `scan-sinhala`, harness suites).

| Claim (surface) | Behavior | Evidence | Status |
|---|---|---|---|
| "29 checks/gates" (EN+SI landing, metadata, dashboard) | `AUDIT_CHECK_NAMES.length = 29`, audit-meta test-enforced | tests/audit-meta.test.mjs; live HTML | VERIFIED |
| "7-day plan" | PlanResult.days = 7 everywhere | e2e-live 10/10; persona matrix | VERIFIED |
| "~4 minutes" assessment | 16 core + 8 optional scan; V3.1 adds an honest 16-question skip (~2 min) | recorder walks; quick-intake button | VERIFIED (advertised as "~", quick path now real) |
| Weather-synced picks | Open-Meteo city geocode → tempFit scoring | verify-health-batch 6/6 | VERIFIED |
| "AI-audited" / audit engine | 29 deterministic gates + adversarial AI pass (fails open) | audit-engine.ts; CASE 5–9 tests | VERIFIED |
| "No AI clinical review" wording (post-V3) | softened EN+SI ("adversarial review") | verify-sinhala-pref; claim scan | VERIFIED |
| Honest scarcity counters | real paid counts only | verify-lk; counters 0/500, 0/100 | VERIFIED |
| Visitor demo "illustrative only" | neutral 2000 kcal reference, disclaimed, no profile | verify-landing-sections (disclaimer check) | VERIFIED |
| Smart Plate portions "household measures" | engine household units (හැඳිය/කෝප්පය/ladle) | smart-plate tests 16/16 | VERIFIED |
| "T3 = curated estimate, never lab-verified" | provenance tiers shipped per component; UI says "curated estimate (±20%)" | foods.ts; plate result UI | VERIFIED |
| Founder pricing $9.99/$299 | pricing.ts; amount-gated webhook+verify | audit-links-payments 26/26; verify-payments | VERIFIED |
| 48h offer copy | window expired → API active:false, checkout 410 fail-closed, popups suppressed | verify-launch-offer 8/8 (expired mode) | VERIFIED (mode-aware suite) |
| PWA / mobile-first | manifest, bottom tabs, ≥44px targets, 16px inputs | audit-mobile 0 issues; responsive 36/36 | VERIFIED |
| Recipe/food counts | 171 recipes (153 + 18 V3.1 protein rows) | /api/health recipes:171 | VERIFIED (landing says no absolute number) |

## Claims intentionally NOT made
- No "clinically proven / doctor-reviewed / medical" claims anywhere (removed V3, re-verified V3.1).
- No fabricated testimonials, no invented audit passes; the V3.1 demo video shows a
  real maintenance-goal plan whose audit genuinely passes.
- No "fully verified" wording on any plan with failed checks (three-state banner).
