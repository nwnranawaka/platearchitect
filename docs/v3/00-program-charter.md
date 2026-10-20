# V3 Program Charter — PlateArchitect

**Started:** 2026-10-21 · **Branch (baseline):** `feature/nutrition-engine-v2-phase1` @ `00ee3a180e`
**Live baseline:** https://platearchitect.com (Workers, last deploy 2026-09-22 series) · `/api/health` ok, recipes 153, stripe live.

## User outcome
Choose familiar (Sri Lankan) foods, receive practical verified portion guidance for a realistic
multi-curry plate, integrate it into the personalized plan, and remain in control of preferences.

## Business outcome
Increase assessment completion, first-meal creation, plan engagement, demo→purchase conversion and
retention — without compromising safety, honesty of claims, or the existing payment surface.

## Non-goals
- No generative medical diagnosis; no therapeutic-diet automation without review.
- No pretense that photo analysis measures hidden ingredients exactly.
- No pricing changes, no entitlement changes, no new legal entities (owner-gated).
- No infrastructure rebuild. No "optimizing for AI-agent count".

## Success metrics & instrumentation (existing = kept, new = added in V3)
Existing events (CampaignEvent via `/api/track`, allowlisted): `page_view, cta_click, offer_view,
whatsapp_click, assessment_start, assessment_complete, stripe_checkout_start, founder_activation`.
V3 adds: `plate_builder_started, plate_suggested, plate_edited, plate_saved, plate_replaced_meal,
meal_logged` (same allowlist pipeline, no PII in props).
**Baselines from data (2026-10-21):** 31 CampaignEvents total, 2 profiles, 1 paid (granted),
0 paid Payment rows. Funnel baselines are effectively zero-traffic — recorded per-event, not invented.

## Exit gates (release blockers)
1. `npx tsc --noEmit` clean, `npx eslint src` clean, `npm test` green.
2. `npm run cf:build` succeeds; new unit/integration tests for the plate engine green.
3. Non-destructive live audit suites re-run green post-deploy (`scripts/run-all-audits.mjs`).
4. Nutrition QA: numeric invariants + allergen hard-constraint tests 100% (no known misses).
5. Payment regression: checkout amounts unchanged; no live charges performed as tests.
6. Mobile: plate UI usable at 390×844 (tap targets ≥44px, 16px inputs) — audit-mobile re-run.
7. Video deliverables exist as real MP4 files (ffprobe-verified) and play on the site.
8. Synthetic-user privacy: demo fixtures only; no real PII in artifacts committed.

## Known uncertainties & access boundaries
- **No git binary on this machine** — V3 uses isomorphic-git via `.zscripts/gitx.mjs`; commits are real
  git objects; no push remote configured (repo has no remote).
- **ffmpeg absent** — full build downloaded to `.tools/` (gitignored) for H.264 encode; Playwright's
  bundled ffmpeg is VP8-only.
- Owner-approval gates respected: no price/entitlement/schema-destructive changes, no live charges,
  no new legal commitments. AI (z.ai) key exists as Workers secret; never in repo.
- Production D1 is tiny (2 profiles). Backups taken before migrations (`wrangler d1 export`).
