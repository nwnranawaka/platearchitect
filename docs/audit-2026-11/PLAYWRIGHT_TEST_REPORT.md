# PLAYWRIGHT_TEST_REPORT.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`

## 1. Tooling state
Playwright **library** (^1.63, chromium) is the repo standard — 13 ad-hoc scripts (audit-mobile, verify-responsive-v31, verify-launch-offer, verify-ads-journey, …). `@playwright/test` runner is NOT installed; per repo convention this engagement extended the script pattern (zero new deps) rather than introducing a runner.

## 2. Executed this engagement (against live production)

| Suite | Scope | Result |
|---|---|---|
| `scripts/verify-launch-offer.mjs` (Playwright 390×844 + API) | Expired-mode fail-closed: popup suppression on / and /lk, 410 checkout refusal, no session minted, price truth රු14,900/$45.43/4543¢ | **8/8 PASS** |
| `scripts/audit-links-payments.mjs` | 26 checks: geo routing, auth surface, admin gating, bank details on /lk, Stripe-side amount verification of minted cs_live sessions, health recipes=171 | **26/26 PASS** |
| `scripts/verify-lk.mjs` | /lk 200, Sinhala content, hreflang+canonical, CTA preset, LK checkout mint | **PASS** |
| `scripts/measure-perf.mjs` (NEW) | Chromium + CDP slow-4G throttling; LCP/FCP/CLS/TTFB on / and /lk, mobile 390×844 + desktop 1440, 2 rounds each — **0 JS errors everywhere; CLS 0.000 everywhere** (numbers in PERFORMANCE_REPORT.md) | **PASS** |
| Lighthouse (headless Chrome, mobile, slow-4G) | / and /lk | **a11y 100 · best-practices 100 · SEO 100 · perf 52-54** |

## 3. Hermetic suites added (node:test, real engine + stubbed boundary)
- `tests/vulnerable-populations.test.mjs` — 8 cases (pregnancy/breastfeeding/minor/underweight/kidney guards + kidney clean-week audit).
- `tests/payment-lifecycle.test.mjs` — 7 cases (signature, idempotency, amount gate, activation dedupe, refund/cancel revocation, receipt-once).
- `tests/campaign-window.test.mjs` — 5 cases (window boundaries, sold-out, env fallback, garbage timestamps, override precedence).
- Total suite: **85/85 PASS** (was 65).

## 4. Required post-deploy Playwright pass (checklist §4)
`audit-mobile.mjs` (iPhone 390×844 + Android 360×800: overflow, ≥36px tap targets, 16px inputs, admin-gated screens) · `verify-responsive-v31.mjs` (320→1920 EN/SI) · `verify-ads-journey.mjs` (purge after) · `verify-launch-offer.mjs` in ARMED mode after the owner sets the window · `verify-mobile-app.mjs`.

## 5. Gaps → recommendations
- Port the 3 new hermetic suites' contracts into `@playwright/test` when a runner is introduced (specs map 1:1).
- Accessibility: Lighthouse a11y = 100 both pages; add axe-core to the mobile script for component-level a11y in CI.
- CI: no GitHub workflows exist; `run-all-audits` remains a manual release gate (deliberate for a solo-operator product).
- Synthetic test users: all data-creating scripts use `@example.*`/`example.lk` patterns with documented purge SQL — never live payment credentials.
