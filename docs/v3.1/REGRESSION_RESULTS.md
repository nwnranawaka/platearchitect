# REGRESSION_RESULTS — V3.1 (2026-10-27, deploy d324c81b)

## Unit / engine (offline, real code via harness)
`npm test` → **65/65 PASS** (44 V3 baseline + 5 V3.1 nutrition-gate tests + updated
goldens). Includes: 35% energy-cap across 5 diets × 3 goals; clean-pass maintenance
persona; 0 blocking findings all personas; 18 anchor rows macro-consistent+local;
audit-meta count sync; store P0-1 guards.
`tsc --noEmit` clean · `eslint src` clean · `npm run cf:build` clean.

## Mode-aware launch-offer suite
`node scripts/verify-launch-offer.mjs` (production, expired window) → **8/8 PASS**:
API active:false, checkout refuses (410), no session minted, popups suppressed on / and
/lk, price truth intact. (Replaces the stale "window must be armed" expectation that
caused the earlier 3/8.)

## Responsive matrix (V3.1)
`node scripts/verify-responsive-v31.mjs https://platearchitect.com` → **36/36 PASS**:
320/375/390/768/1280/1920 × EN/SI — zero horizontal overflow, tap targets (36px touch /
24px WCAG 2.5.8 pointer), inputs ≥16px. Fixes shipped: 320px hero/pricing/CTA overflow,
/lk login target, nav targets. (Pre-fix: 28/36.)

## Landing sections (V3.1 media)
`verify-landing-sections.mjs` → **10/10 PASS** (v31 player, poster, VTT track,
lazy preload, demo + disclaimer).

## Production flows
- health: ok, recipes **171**, stripe live, 141 ms.
- Smart Plate: parse (Sinhala sentence → 5 ids) ✓; calculate 617 kcal canonical ✓;
  **replace → 27/29 (maintenance persona, majors disclosed) → UNDO restored prior meal ✓
  → empty-stack 404 ✓** (throwaway profile purged; 2 real customers untouched).
- Ownership guards: anonymous unguessable-id path preserved; bound-session mismatch → 403
  (unit-level; live minting needs credentials we do not create).

## Full 15-suite harness
`run-all-audits.mjs` against production — see `artifacts/v3/audit/run-all-audits-v31.log`
(archived post-run). Suites unchanged from V3 baseline except verify-launch-offer
(mode-aware) and audit-mobile/responsive (now covered by the stricter V3.1 matrix).

## Test artifacts
Logs: `artifacts/v3/audit/` · video verification: `.zscripts/verify-v31-videos.mjs`
(12/12 OK) · manifest with SHA-256: `artifacts/v3/video/MANIFEST_v31.json`.
