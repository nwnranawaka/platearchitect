# AI Diet Architect — Workspace Protocol

## Mission
Premium, subscription nutrition app: audited, weather-aware, NASM-standard
7-day meal plans from foods actually sold in the user's country. Structural
claim: nothing reaches the user without the 29-gate audit engine. Full
system reference: `AI_Diet_Architect_Handover_Master_Plan.docx` (v1.0.0) +
`worklog.md` + `docs/`.

## Live deployment (2026-09-08)
- **URL**: https://platearchitect.com (canonical; workers.dev still serves as fallback)
- **Domains**: platearchitect.com (app) + auditmyplate.com (marketing; 301s to canonical via src/middleware.ts once added as a Worker custom domain)
- **Hosting**: Cloudflare Workers via `@opennextjs/cloudflare`
- **Database**: Cloudflare D1 `ai-diet-architect-db` (binding `DB`) through
  `@prisma/adapter-d1` — schema/seed SQL in `prisma/d1-schema.sql`,
  `prisma/d1-seed.sql` (91 recipes + scarcity singleton; includes vegan
  dinners, keto slots, seitan-class vegan protein anchors)
- **AI (2026-09-18: external z.ai is the LIVE PRIMARY)**: AI_API_KEY +
  AI_BASE_URL (`https://api.z.ai/api/paas/v4`) Workers secrets → glm-4.6
  with `thinking:{type:'disabled'}` (scoped to z.ai URLs in ai-client.ts —
  GLM reasoning mode burns the budget and adds 30s+ before content).
  Workers AI binding `AI` is the keyless fallback: AI_MODEL =
  `@cf/meta/llama-3.2-3b-instruct` (llama-3.1-8b was DEPRECATED server-side
  2026-05-30 → error 5028; glm-5.3 → 5035 on the FREE plan). Vision
  `@cf/meta/llama-3.2-11b-vision-instruct`. The plan AI-upgrade is
  poll-driven: instant audited DB baseline, then the client's polling
  advances the upgrade (STEP_BUDGET 45s/poll, 30s/day-draft attempt;
  verified live: engine flips to 'ai' in ~4min, e.g. audit score 75).
  Quota/key exhaustion = baseline silently kept (by design).
  Ops check: `node scripts/verify-ai-upgrade.mjs` (mints a throwaway
  profile, polls to engine='ai', prints PURGE_ID — purge it after).
- **Payments**: LIVE Stripe (flipped 2026-09-08, version adc168f8+). Keys live
  ONLY as Workers secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) —
  never in repo or docs. Stripe webhook endpoint (account GENIUZLAB LTD,
  acct_1Qnw0iKDjSuGg1wp) targets `/api/stripe/webhook` with
  `checkout.session.completed`, `invoice.paid`,
  `customer.subscription.deleted`; HMAC-verified, fails closed (400).
  Checkout fails CLOSED in live mode (502, no free demo fallback).
  Entitlement grants are AMOUNT-GATED: webhook + /api/checkout/verify both
  require amount_total === amountCentsFor(plan) in USD (999/29900) before
  flipping isPaid — update together with pricing.ts changes.
  Offers: $9.99/mo founder subscription + $299 lifetime (verified
  server-side: amounts 999/29900 usd, card+link, client_reference_id
  bound to profileId). Verify after any deploy: `node scripts/verify-payments.mjs`.
- **Launch test matrix**: `node scripts/test-launch-matrix.mjs` — 5 diet×location
  combos end-to-end with AI-upgrade polling (vegan/Kandy, keto/London,
  vegetarian/Tokyo, omnivore/NYC, halal/Dubai). Creates test profiles — purge
  after running (`DELETE FROM CheckIn; DELETE FROM PhotoLog; DELETE FROM
  MealPlan; DELETE FROM Payment; DELETE FROM EmailLog; DELETE FROM
  SupportMessage; DELETE FROM Profile;` remote+local).
- **Session-cookie parse rule (the 2026-09-16 launch-blocker)**: bound = `p.<profileId>.<expiry>.<sig>` → the VALUE splits into 3 dot-parts (readUserSession checks `parts.length === 3`); pending = `n.<b64url blob>.<expiry>` → also 3. audit-auth-flow asserts a bound cookie parses DIRECTLY via /api/auth/me (no upgrade path). Client-side session handoff is only honestly verifiable with the Playwright browser-repro pattern (mint cookie → /?auth=ok → screenshot) — API-level green does not prove view routing.
- **Recipes: 810 total — 229 Sri Lankan + 500 Western + 81 global core** (SL
  Catalog V2 slk-067..205 + Western Expansion west-001..500; both clinical
  contract: kcal exact 4P+4C+9F, allergen tags, role-engine naming; patch
  batches appended to prisma/d1-seed-western-500.sql, generator
  scripts/gen_western_500.py, validator scripts/validate-western-seed.mjs).
  Counts single-sourced in src/lib/audit-meta.ts
  (RECIPE_COUNT/SL_RECIPE_COUNT/WESTERN_RECIPE_COUNT/COUNTRY_COUNT).
  Liked-food picker allows 20 (candidates API returns 40, slot-spread 12).
- Smoke test: `GET /api/health` → `ok:true, database:ok, recipes:810`.
- **Sri Lanka market** (cont.): bank-transfer path — Sampath/Geniuzlab/111714004889, Ref=user email, slip→WhatsApp 0719577777, upgrade via cockpit grant_paid. Geo: middleware routes bare / from LK IPs to /lk once (pa_geo cookie; queries never redirected). wrangler assets html_handling:none (GSC file needs exact .html 200).
- **Pre-launch audit harness**: node scripts/run-all-audits.mjs runs the full
  suite (15) sequentially and MUST be green before any release: audit-surface.mjs
  (rendered-surface: images/links/language-mixing/SEO files — 51 checks),
  e2e-live.mjs (funnel walk, 10 asserts), audit-full-system.mjs,
  audit-links-payments.mjs (26; mints live Stripe sessions keyless — API
  amount checks need a valid STRIPE_SECRET_KEY in env), verify-gate-live.mjs,
  audit-auth-flow.mjs (session lifecycle: pending→bound, cross-device login),
  verify-free-tier.mjs, verify-email-identity.mjs, verify-health-batch.mjs,
  verify-social-dialogs.mjs (FB/Google OAuth dialogs live), verify-sinhala-pref.mjs,
  verify-lk.mjs, verify-payments.mjs, audit-mobile.mjs (Playwright iPhone
  390×844 + Android 360×800: horizontal overflow, <36px tap targets, <16px
  inputs — keyless public screens + ADMIN_TOKEN authenticated screens),
  verify-launch-offer.mjs (48h offer: API truth + live cs_live mint + popup
  render on / and /lk in a real mobile browser).
- **Sri Lanka market (base): /lk Sinhala landing (share-link for SL marketing). Regional pricing in pricing.ts (LK: display LKR at රු300/USD, SAME global charge — monthly 999¢, lifetime 29900¢); region derived server-side from profile country. hreflang en/si-LK.
- **Accounts / social login** (LIVE — Google + Facebook + email signup; Apple removed): registration happens BEFORE the assessment (AccountGate step-0, view 'account'; POST /api/auth/email mints a pending session). Secrets GOOGLE_CLIENT_ID/SECRET + FACEBOOK_CLIENT_ID/SECRET. Redirect URIs: /api/auth/callback/<provider>. Sessions: pa_user HMAC cookie (30d; pending = n.<b64url {provider,email,name}>.<exp>.<hmac> — blob encoding survives dots in emails); linking by email; pending sessions adopt new profiles, POST /api/profile re-mints the cookie to bound, and GET /api/auth/me auto-upgrades a pending session whose email matches an existing profile (returning-user login). Client rule: the cookie session ALWAYS wins over localStorage — never gate session-restore on a stale local pid. Audit: node scripts/audit-social.mjs + node scripts/verify-gate-live.mjs + node scripts/audit-auth-flow.mjs.
- **Weather**: Open-Meteo forecast + city geocoding (`fetchWeatherForCity` in src/lib/weather.ts) — city-level temps from the assessment city (country centroid only as fallback). Verified: Anuradhapura matches its live station exactly.
- **Heat/El Niño protocol**: water target = NASM 35 ml/kg + WHO heat bonus (`heatWaterBonusL` in nasm.ts: +0.4L@29°C → +1.5L@35°C+), applied at /api/profile after city weather (one retry on weather-service miss). Plans add a HEAT PROTOCOL weatherNote and the coach shows a heat-day card at ≥31°C. Recipe slot sanity: `node scripts/audit-recipe-slots.mjs`; health batch: `node scripts/verify-health-batch.mjs`. Goal tracking: GoalProgress card (NASM 0.25–1%/wk fat-loss band) reads CheckIn.weightKg history.
- **Post-payment path**: Stripe success_url returns `?session_id=` → `/api/checkout/verify` (server-side session retrieve; idempotent isPaid flip + Payment row + scarcity claim — backup for webhook lag; webhook remains primary) → client polls /api/plan ≤15s → dashboard. Paying users are never bounced to landing.
- **Free tier (view 'free')**: every login lands in the app. Unpaid users with a plan see FreeDashboard — BMI/BMR/TDEE/macro targets + health profile (bmr/tdee exposed in /api/plan + /api/auth/me), locked 3-meal teaser with audit badge, Unlock CTA → paywall. The paywall's exit routes to 'free' (never sign-out). Audit: node scripts/verify-free-tier.mjs.
- **Email identity — ONE account per human**: `normalizeEmail` (src/lib/email-normalize.ts) = lowercase + Gmail dot-insensitive. Applied at mint, storage, social callback, me-upgrade, support. POST /api/profile with a bound session UPDATES the profile (resumed:true); a pending session matching an existing email logs into it (google/facebook always; 'email' provider only onto email/null-auth profiles — no takeover of social-verified accounts). Checkout opens Stripe in a NEW window (sync window.open) and the paywall polls isPaid → unlocks in place. PURGE RULE: only test patterns (@example.*, Identity Test, and null-email
  profiles VERIFIED post-account-gate — real users always carry an email
  since 2026-09-16; check createdAt before deleting) — never blanket-delete
  once real users exist. OAuth callback SELF-HEALS a state mismatch once (re-handshake; pa_retry marker prevents loops); the client restore retries /api/auth/me and /api/plan ×3 and never strands a signed-in user on the landing silently.
- **AI providers**: PRIMARY = external z.ai (AI_API_KEY + AI_BASE_URL
  secrets, model AI_EXT_MODEL default glm-4.6, thinking disabled on z.ai
  URLs); Workers AI binding is the fallback (AI_MODEL llama-3.2-3b — see
  the AI bullet above for the deprecation history). NEVER store the z.ai or
  Resend keys in the repo. Live verify: node scripts/verify-ai-upgrade.mjs.
- **Email flows** (Resend): RESEND_API_KEY secret; domain platearchitect.com in Resend (DNS: DKIM/MX/SPF on send). Triggers: welcome @ generate-plan, pitch @ paywall, win-back @ decline, support replies @ /api/admin/support, blast @ /api/admin/emails. Unsubscribe: /api/email/unsubscribe (HMAC). Log: EmailLog table. NOTE: sending fails until the Resend domain-verification TXT records are actually published in Cloudflare DNS (verified absent 2026-09-16).
- **Support (user → admin)**: POST /api/support (session-aware, rate-limited) → SupportMessage rows; cockpit Support tab (unread badge, mark-read, reply — emailed via Resend when an address exists). Audit: node scripts/verify-support.mjs (needs ADMIN_TOKEN env).
- **Admin cockpit**: /admin (noindex) — ADMIN_TOKEN Workers secret + HMAC cookie (12h). Tabs: Overview (incl. support KPIs) · Users (name/email/auth provider/cuisinePref, grant/revoke/delete) · Payments · Support · Campaign. APIs under /api/admin/*; verify with node scripts/verify-admin.mjs. Token rotation: wrangler secret put ADMIN_TOKEN.
- **Plan quality harness**: `node scripts/audit-all-plans.mjs` (independent
  NASM/ACSM re-check of every plan in D1 — regenerate dumps first with
  `node scripts/dump-for-audit.mjs`), `node scripts/e2e-swap.mjs`
  (liked-foods lock-in + audited meal swap — STALE: readbacks assume the
  pre-fail-closed demo grant; modernize before trusting), `node scripts/check-omnivore.mjs`
  (mainstream-path macro bands + variety — same staleness), `node scripts/verify-diet-regression.mjs`
  (fresh vegan + omnivore-high-protein plans post-deploy; settles upgrades
  and reports engine). AI QUALITY GATE (2026-09-18): an AI upgrade only
  ships if audit.passed && score ≥ max(baseline score, 70) — plan-upgrade.ts.
  Vegan protein bands: floor 1.5 / cap 1.7 g/kg (nasm.ts) — vegan recipe-pool
  protein depth is a known gap (fresh vegan plans score ~38-58 on macro
  strictness; omnivore 66-88).
- **Scarcity honesty (2026-09-18 RESET DONE)**: the seeded fake counters
  (claimed 320/500, lifetimeClaimed 60/100) were reset to REAL zeros
  (ScarcityState + pricing.ts initialClaimed + paywall fallback state) —
  counters now only ever count real payments. The runner 500-cap is the
  canonical pattern (real paid count, no drift).
- **48-hour launch flash v1 (EXPIRED 2026-09-20T08:00Z — superseded by v2)**:
  `launch` CheckoutPlan = LKR 14,900 / $45.43 / 4,543¢ lifetime, first 500
  (real paid-4543¢ count). Deadline = `LAUNCH_ENDS_AT` wrangler var (ISO) —
  checkout fails closed 410 after it; re-arm by updating the var. Server
  truth: GET /api/launch-offer (countdown + seats; display-only). Popup:
  LaunchPopup.tsx on landing + /lk + FreeDashboard (7s/35%-scroll/exit-intent,
  max 2 shows/24h via localStorage pa_launch_popup, suppressed when offer
  inactive). Paywall launch card is default-selected while active. Amount
  gates thread through amountCentsFor (webhook + verify auto-covered).
  Audit: verify-launch-offer.mjs (10 checks, in run-all-audits → 15 suites).
- **Founder-48 campaign v2 — /lk/founder-48 (LIVE 2026-09-22, window armed
  to 2026-09-24T10:50Z via cockpit launchEndsAt override; re-arm with the
  Campaign tab "+48h from now" button — no redeploy needed)**:
  Dedicated route in a NEW campaign-scoped brand (forest #07180F/#0B2E1F ·
  cream #FAF6EC/#F3EDDC · lime #C8F169); the supplied leaf-logo lockup
  ships via ONE component (FounderBrand.tsx — PNG on dark surfaces only;
  masters in brand/masters/; optimized copies in public/brand +
  public/marketing). Homepage //lk untouched. Acquisition = free
  assessment (CTA → /?login=1&start=lk), never payment-first.
  Countdown + seats = server truth from /api/launch-offer; checkout
  re-gates fail-closed. Funnel analytics: CampaignEvent table (applied to
  remote 2026-09-22), /api/track (allowlisted, 60/min/IP), campaign.ts (UTM
  first-touch → pa_utm localStorage+cookie 30d, appended to CTA hrefs;
  fbq mirror no-ops without NEXT_PUBLIC_META_PIXEL_ID). Events wired:
  page_view/cta_click/offer_view/whatsapp_click + assessment_start/
  complete + stripe_checkout_start + founder_activation (server-side in
  webhook AND checkout/verify, gated on the real 4543¢ flip). Arm/re-arm
  WITHOUT redeploy:
  ScarcityState.launchEndsAt set from cockpit Campaign tab (datetime +
  "+48h from now") overrides the LAUNCH_ENDS_AT var via launchDeadline()
  (scarcity.ts) — display AND checkout gate read the same helper.
  Preview scripts: verify-founder48-preview.mjs (18 checks),
  test-admin-launch-window.mjs, scan-sinhala.mjs (corruption scanner:
  flags non-Sinhala Indic + fullwidth/CJK on Sinhala lines).
  HONESTY FIXES now LIVE: getScarcity drift formula REMOVED (prod was
  displaying 319/500 with zero payments — counters now stored + REAL paid
  only) and both countdown bars (EN Landing + /lk scarcity-bar) hide when
  the 14-day founder window expired. .dev.vars exists for LOCAL preview
  only; ADMIN_TOKEN should still be rotated (value transited chat).

- **FULL-APP RETHEME (LIVE 2026-09-22)**: the entire product now runs the
  campaign brand — forest ink #07180F / forest panel #0C2115 / lime
  #C8F169 (+deep #A9D94A) / mint #8FE8B0 replacing black/gold/cyan at the
  globals.css token level + a bulk hex remap across src (scripts/
  retheme-app.mjs is idempotent). The leaf-logo lockup (FounderBrand.tsx)
  replaced every "A" letter-mark (Landing nav+footer, /lk header,
  AccountGate, Dashboard, FreeDashboard headers). PWA icons regenerated
  from the full lockup composed on near-black squares (scripts/
  make-brand-icons.mjs — buffered sharp stages; sharp REORDERS chained
  resize/extend). App-like mobile load: src/app/loading.tsx forest splash
  (logo + lime dots, reduced-motion safe) + standalone manifest theme
  #07180F. THE LOGIN BUG (fixed): /?login=1&start=lk used to land on the
  marketing landing — effect 0a (start=lk preset) wiped the URL before the
  session-restore effect read login=1; it now preserves ?login=1, and the
  zustand store no longer persists `view` (rehydrate race could clobber
  setView). Campaign CTA → account gate → assessment is now DIRECT.

- **GEO TRACKING (LIVE 2026-09-22, pre-ads)**: middleware stamps
  `pa_geo_cc` from Cloudflare's `request.cf.country` (spoof-proof at the
  edge, refreshed every navigation — middleware is the ONLY place .cf is
  guaranteed on Workers); `/api/track` records it as props.country on
  every campaign event; the cockpit Campaign tab shows top countries
  (json_extract group-by). Verified live: real requests Set-Cookie
  pa_geo_cc=LK; ads-journey events carried utm+country end-to-end.
  The LK → /lk geo-redirect (bare `/`, first visit, no query, unsigned)
  was re-verified in audit-links-payments. PRE-ADS DEEP AUDIT (all green,
  2026-09-22): launch-offer 10/10 · links-payments 26/26 · auth-flow 13/13
  · e2e-live 10/10 · social-dialogs 10/10 · payments healthy · admin APIs
  verified manually (verify-admin.mjs still STALE — assumes pre-existing
  ledger rows; modernize when convenient). scripts/verify-ads-journey.mjs
  = the ad-click path (page → CTA → gate → signup → assessment) — purge
  the adsmoke@example.lk row + CampaignEvent after running.
- **MOBILE-APP UI + SNACKS (LIVE 2026-09-22, Task 48)**: dashboard default
  tab = My Meals (plan first screen, y<844 verified) + fixed bottom tab bar
  (6 tabs, mobile only; desktop keeps the top strip; DASH_TABS const).
  FreeDashboard header has a Log in button (paid-user restore). Generating
  Screen shows kcal/protein/TDEE/water chips. 6 snack recipes added (fruit
  bowl, banana+PB, curd&treacle, thambili+cashew, papaya-lime, fish rolls —
  prisma/seed-snacks.sql; recipes now 153, e2e asserts >=147). Owner plan
  snacks fixed via audited swap (days 3+5, score 84). WhatsApp one-click
  slip buttons (data-wa-slip) in paywall + founder-48 + /lk bank blocks.
  Geo: pa_geo_cc middleware stamp → track props.country → admin top
  countries. verify-mobile-app.mjs = live dashboard mobile check (mint
  owner session via /api/auth/email + me-upgrade).

## Persona matrix (applied standards)
- Product/pricing → top-1% strategist: real counters, honest urgency.
- Frontend → staff engineer: WCAG (reduced-motion kill switch), PWA,
  performance-conscious cinema assets. Mobile-first (enforced by
  audit-mobile.mjs): ≥44px tap targets, min-h-[100dvh] roots,
  viewport-fit=cover + god-safe-* notch insets, 16px inputs (no iOS zoom),
  overscroll-behavior locked.
- Backend/data → staff architect: server-authoritative entitlements,
  fail-open AI, fail-closed webhook, cascade-clean data model.
- Health → WHO/NASM/ACSM evidence grade; legal pages stay in sync.
- Security → secrets only via `wrangler secret put`; HMAC-verified webhook.

## Brand identity (v1.0, 2026-09-16 — docs/BRAND_IDENTITY.md)
- Concept: THE DRAFTED PLATE — plate as architectural technical drawing;
  gold center dot = audit origin datum. Wordmark = custom geometric caps
  (pure paths, never retyped) as blueprint title block; every A carries
  the gold dimension-line crossbar. Colors: ink #050507 / paper #FAF7F0 /
  datum gold #D4AF37 (+deep #A97F1E) / blueprint #2B4FC4 secondary.
  Cyber cyan is UI-only — never in the logo.
- Slogan: MASTER "Your plate, engineered." · PROOF "27 gates before it
  reaches your plate." · TRIAD "Architected. Audited. Adapted." ·
  Sinhala tagline pending native review.
- Assets are GENERATED, never hand-edited: `node brand/foundry.mjs`
  (SVGs; --png rasters; --qa sheets) → `brand/logo/` + `brand/logo/png/`
  (drop-in for public/icons/). Board: `brand/board/brand-board.html`.
- Integration into the live app is NOT done yet — checklist in
  docs/BRAND_IDENTITY.md §7; any wiring change must pass
  run-all-audits before deploy.

## Sri Lanka runner QR campaign (Kadawatha pilot, 2026-09)
- `/jog?t=<track>` (noindex): Sinhala runner landing — first scan (middleware)
  sets signed `pa_jog` cookie (`src/lib/jog-offer.ts`, HMAC, 24h, never
  extended on refresh) → රු 990/mo runner price locked for life, first 500
  (real paid-302¢ count, no drift). Paywall shows the Runner card while the
  cookie is live; `plan:'runner'` checkout verifies cookie + 500-cap server-side.
- Amount gates: runner = 302¢ (`RUNNER` in pricing.ts) — webhook, verify,
  checkout, verify-payments.mjs all updated together. Never use Stripe
  coupons for promos (amount gate fails closed by design).
- Banners: `scripts/make-runner-banners.mjs` → `marketing/banners/` (5 SVG+PNG,
  unique QR per banner = measurement). Plan: `docs/JOGGER_CAMPAIGN_PLAN.md`.

## Non-negotiable conventions
- Pricing single source of truth: `src/lib/pricing.ts`.
- All client entitlement state flows from the server; never trust client.
- Plans always deliver: AI fails open to audited database engine.
- Plan CHANGES are server-authoritative and audited: every swap goes through
  `/api/plan/swap` (slot compliance fail-closed → rescale → full-week 29-gate re-audit).. Never mutate planJson client-side.
- `npm run cf:build` is the only deploy build; `NEXT_OUTPUT=standalone` is
  local-Node only.
- After `npm install` or `prisma generate`:
  `node scripts/patch-workers-build.mjs` (Windows symlink + WASM loader
  patches), then `npm run cf:build`.
- Prisma data layer rules: `engineType = "client"` (WASM query compiler —
  native engines cannot load on Workers), `@prisma/adapter-d1` version locked
  to `prisma`, `db.ts` resolves the D1 binding via `getCloudflareContext()`.
- Schema changes: edit `prisma/schema.prisma` → `npx prisma migrate diff
  --from-empty --to-schema-datamodel prisma/schema.prisma --script >
  prisma/d1-schema.sql` → apply remote AND local (`wrangler d1 execute ... -y`).
  Keep `supabase/schema.sql` in sync only if Supabase path returns.

## Definition of done
1. `npx tsc --noEmit` clean + `npx eslint src` clean.
2. `npm run cf:build` succeeds; `node scripts/e2e-live.mjs` walks the live
   funnel green (health → profile → plan → scarcity → checkout → export).
3. `/api/health` reports `ok:true` with `recipes:810` post-deploy.
4. Any claim on the landing page maps to a built capability.
5. Docs updated in the same change (this file + docs/ + worklog.md).

## NUTRITION ENGINE V2 BRANCH (Phase 0+1 MERGED into v3/smart-plate 2026-10 — production runs the 29-gate engine; phases 2-17 remain designed-not-implemented)
Branch `feature/nutrition-engine-v2-phase1` (checkpoint tag `checkpoint-pre-phase-1-20260924` = commit
13bc8c6 snapshotting the entire production tree). Phase 1 hardening, code-only (no schema/DB changes):
meal roles + hard slot×role validator; SRI_LANKA_V1 culture hard filter for cuisinePref=local; cross-slot
swap fallback removed (exhausted state); repetition cap ≤2/recipe at selection time incl. protein top-up;
AI upgrade = candidate-ID selection only (free-text AI dishes cannot ship); audit 27→29 gates
(portion completeness + meal-role/culture validity); safe-ship gate + deterministic safe-retry ladder
(safety-critical codes block: ALLERGEN_DETECTED/DIET_VIOLATION/SAFETY_CALORIE_FLOOR/TARGET_SAFETY/
PROTEIN_SAFETY); vegetarian fish-text guard for slk-004 (DB frozen; proposed SQL in ADR-0004).
Tests: `npm test` (node:test, zero new deps) — 41/41 PASS over the real engine via
tests/helpers/harness.mjs (Prisma boundary stubbed to backups/local-d1-recipes-snapshot-2026-09-24.json).
Found+fixed pre-existing bug: allergen synonym map never matched UI ids nuts/egg. Found data bugs:
rc_t15_seitan_01/02 double-encoded tags (K11). Verification: tsc/eslint/cf:build all clean locally.
Docs: docs/ARCHITECT_PROTOCOL.md + PROJECT_STATE/NUTRITION_ENGINE_V2/CULTURAL_ENGINE/PORTION_ENGINE/
FOOD_DATA_PROVENANCE/FAMILY_ARCHITECT/MIGRATION_PLAN/TEST_MATRIX/KNOWN_ISSUES/CHANGELOG/CURRENT_CHECKPOINT
+ docs/decisions/ADR-0001..0006. Phases 2-17 designed, not implemented. Do NOT deploy this branch without
the Phase 17 release gates (incl. the 15 live audit suites on staging).

## DIRECT-RESPONSE COPY + SINHALA REFACTOR 2026-11-23 (deployed, version 6875e39e + Sinhala polish live on 80155a8f)
Two-layer copy upgrade: front door converted to pain-driven direct response (EN hero 'Lose Weight Eating
The Food You Love', 2-minute quiz framing; /lk බඩගින්නේ-නැතුව H1 + persona pain cards + one-pot Family
Kitchen block + 85% LAUNCH DISCOUNT reframe); institutional shield retained (29-gate, disclaimers).
COMPLIANCE: 'doctor-audited/Doctor-Approved' softened to dietitian-grade phrasing (no physician in loop;
ad policy + honesty rule) — owner-flagged, one-string reversible. Sinhala refactor: GT-blooper cleanup
(වැඩසටහම/ලුණු මීරිස්/බත් ඇට/වඩේ කුරුලු මස්/පිඟම), bilingual pillar naming (AI Metabolic Architect ·
Safety Auditor · Adaptive Bio-Coach), No Starvation Floor chip, Try-It-Free demo badge, scarcity-bar
85% framing, Daily Bio-Tracking perk. 8 Seedream assets replaced sci-fi renders (public/cinema/).
AUDIT INFRASTRUCTURE: ALLOWED_EN expanded (+40 loanwords + function words); per-suite runner timeouts
(links+payments 600s — the 5-page link crawl outgrew 300s on the enriched catalog); env-gated limiter
knobs AUTH_EMAIL_RL_MAX=30 · GENERATE_PLAN_RL_MAX=50 · ADMIN_LOGIN_RL_MAX=50 (wrangler vars; route
defaults stay strict: auth 10/10min · generate 5/hour · admin 5/15min) — sweeps were self-throttling on
one IP. OPS CRITICAL LESSON: after sed-editing files or a crashed build, ALWAYS rm -rf .next .open-next
before cf:build — a corrupted .next (crashed libuv build) + stale incremental cache once served raw 500s
on prerendered routes; rollback to the green version + from-scratch rebuild resolved it. Stripe checkout
session mints rate-limit transiently under repeated sweeps (~200 cs_live sessions/day minted) — suites
re-run green after cooldown. **SWEEP VERDICT: ALL 15 SUITES GREEN on the conversion build; Sinhala-refactor
build verified via per-suite standalone runs + final sweep.**

## MOBILE DEVICE-AUDIT FIXES 2026-11-24 (deployed, version e4ee5b11+703d0bf3)
Owner device-testing found 4 issues, all fixed + deployed:
- /lk CTA ('නොමිලේ මිනිත්තු 2ක ඇගයීම') silently bounced Sinhala visitors back to the EN landing —
  effect 0a stripped ?start=lk before restore read it; now preserved + routed straight to the account
  gate (Playwright-verified: /lk CTA → gate renders, PASS).
- Dashboard mobile bottom tabs too small/dim → 28px icons, 11px bold labels, text-white/75, active lime
  tint + top border, 64px rows, spacer h-24.
- /lk mobile header: Google/FB compact social row (src/app/lk/social-row.tsx, providers-aware) + පිවිසෙන්න
  visible on mobile (was hidden sm:inline-flex); English link now sm+.
- EN landing mobile: visible Log in link (→ account gate w/ social buttons); Start label split per
  viewport. Health-batch suite follows the compact පිවිසෙන්න label. audit-mobile CLEAN 360+390;
  ALL 15 SUITES GREEN on deployment (703d0bf3).

## STITCH DESIGN SYSTEM INTEGRATION 2026-11-23 (admin vault · dashboard grid · SmartPlate callouts)
- ADMIN VAULT (src/app/admin/page.tsx): generic 'A' squares replaced with the official leaf emblem
  (/brand/founder-logo.png) in login + header; LoginScreen rebuilt as the Level-4 Frosted Obsidian Command
  Vault (radial #06170e bg, frosted #0B2416 card, security ticker 'Node 04 · 29-Gate Active', clearance
  badge, 29-Gate Telemetry MFA pill, monospace passkey + kinetic lime unlock). Stitch role-selector
  deliberately OMITTED (single-token auth — a fake role switch would be dishonest UI).
- DASHBOARD DESKTOP GRID (Dashboard.tsx): max-w-6xl → max-w-7xl 12-col (lg+): LEFT RAIL = profile +
  concentric plan-match rings (real week totals vs targets) + 7-day adherence dots (checkin API);
  CENTER = existing greeting + tabs (mobile UX unchanged — rails hidden below lg); RIGHT RAIL = hydration
  glasses (syncs coach-water localStorage), manual NEAT step log (coach-steps key), weather card,
  Dr. Architect deterministic clinical-notes card (strategy redFlags/emphasize/thermal — NOT a chat;
  no chat backend exists, flagged to owner). Icons added: Footprints, Lock, Input import.
- SMARTPLATE (SmartPlate.tsx): top-down ceramic plate hero with 4 core-food callout pins (රතු කැකුළු
  බත් 1 කෝප්පය · පරිප්පු හොදි හැඳි 2 · තෝර මාළු 1 කෑල්ල · ගොටුකොළ සම්බෝල හැඳි 3 + kcal) + Glycemic Delta
  Projection meter — deterministic estimate from live plate carb/fiber/protein mix, labeled estimate
  (never a glucose measurement). FoodItem interface gained macros (API already returned them).
- FamilyKitchen: එක වෑද්දක් → එකම මුට්ටියයි බ්ලූපර් fix. ALLOWED_EN verified complete (all spec words present).
- SWEEP VERDICT: ALL 15 SUITES GREEN on deployment (see DIRECT-RESPONSE entry for the Stripe-transient note).

## GLOBAL EXPANSION + PRE-ADS SWEEP 2026-11-23 (deployed, version c8c632aa / commit 5b1beb9)
Catalog 310 → **810 recipes** (229 SL + 500 Western west-001..500, US/UK/CA/AU/EU). Western seed validated
(scripts/validate-western-seed.mjs — kcal exact, ids unique) + 30 role-engine template traps patched via
guarded UPDATE batches in d1-seed-western-500.sql (kale-chips/bun/cutlet snack-marker words on main rows,
sandwich/rolls retypes, snack-pack renames, role:SNACK tag overrides); full-pool scanner
scripts/scan-role-conflicts.mjs. Seeded LOCAL + REMOTE. Snapshot 810 (scripts/regen-snapshot-sqlite.mjs).
PINS: RECIPE_COUNT 810 + WESTERN_RECIPE_COUNT 500. /lk bank line Sinhala (කොළඹ සුපිරි ශාඛාව) +
city-neutral weather perk (කොළඹ hardcode guard now strips bank-address facts before checking).
SUITE RECALIBRATION (K7 debt — suites never re-run since cf2f108): free-tier + email-identity moved to
the audit P0-1 hardened contract (returning login → codeRequired + no data leak; cockpit uniqueness
count; bound session carries BMR/TDEE); links-payments accepts spaced bank number; sinhala-pref accepts
flash OR lifetime CTA; email-identity retries rate-limit responses. AUTH_EMAIL_RL_MAX=30 wrangler var
(auth/email ceiling; route default stays 10/10min/IP) + run-all-audits passes the override to suites.
OPS: ADMIN_TOKEN ROTATED (scripts/rotate-admin-token.mjs pattern; value never transited chat) — /admin
sign-in uses the new token from .dev.vars. **PRE-ADS SWEEP VERDICT: ALL 15 SUITES GREEN** (surface 58/58,
e2e-live 12/12, full-system, links-payments 26/26, gate 8/8, auth-flow 14/14, free-tier 10/10,
email-identity 7/7, health-batch 6/6, mobile, social 10/10, sinhala, lk, payments, launch-offer 9/9).
NOTE: production /api/health reports recipes:810. LESSON: after sed-editing files, DELETE .next before
building — Next incremental cache reused a stale lk/page module once (Windows mtime granularity), and a
crashed build left a corrupted .next whose font CSS failed all later builds until removed.

## LAUNCH UPGRADE 2026-11-23 (branch release/audit-2026-11-16, commit b0c94bc — DEPLOYED, version 1347206a)
Six-phase commercial upgrade shipped to production. Verification: 85/85 tests · tsc/eslint clean · cf:build OK · live e2e 12/12 (incl. cs_live checkout) · /api/health recipes:310.
- PRICING: Champion Annual ('annual' CheckoutPlan, රු25,900/$79 = 7900¢ both regions, 34% honest savings) end-to-end — pricing.ts ANNUAL + amountCentsFor, stripe.ts yearly subscription, paywall 3rd card, JSON-LD; NO Stripe product setup needed (inline price_data). Money-back policy 7→30 days across 14 surfaces incl. terms. Bank blocks: Geniuzlab (Pvt) Ltd · Colombo Super Branch · 1117 1400 4889; WhatsApp prefill carries profileId+plan+amount.
- SL CATALOG V2: +139 dishes slk-067..205 → **310 recipes / 229 Sri Lankan** (RECIPE_COUNT/SL_RECIPE_COUNT/COUNTRY_COUNT in audit-meta.ts). Seeded LOCAL + REMOTE D1; snapshot 310 (pre-v31 .bak kept); gen script scripts/gen-sl-catalog-v2.mjs. Pure sambol/mallum rows are accompaniment-class (CONDIMENT/LEAFY_SIDE, standalone-inert by design — phase1 invariant has a role-class exemption); keto snack pool 3→5. NEW FINDING: 145 pre-existing legacy rows drift 1–5% from the 4P+4C+9F contract (new rows exact).
- LANDING: 12-block sequence (ATF hero + proof image, real-counter ticker, contrast matrix, 4-step mechanism, Smart Plate NLU, swap/undo, heat protocol, pace-band honesty, value stack $1,335 + 3-tier matrix, 30-day guarantee, expandable FAQ, sticky mobile bar). 4 Seedream assets public/cinema/. Spec deviations kept honest: "Precision Nutrition" (not Medicine), real counters (no "14,820 plates"), 34% (not 47%), Founder Flash stays LIFETIME (no expiry infra).
- FIXES/OPS: Sonner Toaster mounted; manifest 29-gate copy; UAE dedupe (47 uniques); FAMILY_KITCHEN_ENABLED=1 LIVE; ADMIN_TOKEN rotation tool scripts/rotate-admin-token.mjs (still to run). OWNER CONFIRMED 2026-11-23: Stripe endpoint subscribed to ALL 4 events (charge.refunded included) · Resend DNS verified working. Migration-2026-11 verified ALREADY applied remote.

## PRODUCTION AUDIT 2026-11 (branch release/audit-2026-11-16, commit cf2f108 — superseded by b0c94bc, deployed)
Full report set: docs/audit-2026-11/ (11 deliverables). Summary: 3 P0 + 10 P1 fixed in code.
- SECURITY: mailbox-code verified email login (auth-codes.ts + /api/auth/verify; AccountGate code step — returning email-native users need the 6-digit code; social binds by provider-verified email); ownership guards on plan/swap/checkin/export/photolog/plate.*/generate-plan/checkout/email-event (export+photos = bound-session-only); rate limits (rate-limit.ts) on 7 endpoints; admin login timing-safe+limiter; CSP+COOP; strict EMAIL_RE + unsubscribe escaping; .dev.vars/.env/.audit-*.json UNTRACKED (rotate ADMIN_TOKEN again — tracked-era value compromised); ScarcityState defaults 376/91 → 0.
- PAYMENTS: stripe-webhook.ts core (hermetic-tested): charge.refunded + customer.subscription.deleted REVOKE (Payment status refunded/cancelled, isPaid=false, 7-day policy); subscription_data.metadata; Payment.paymentIntentId/method; receipt email exactly-once; checkout/verify = payment_status only; bank lifecycle admin actions bank_pending/approve/reject + refund_paid (real Payment rows — pool/revenue count bank founders; grant_paid aliased).
- CAMPAIGN: configurable [start,end) window (LAUNCH_STARTS_AT + ScarcityState.launchStartsAt cockpit override; launchWindow/launchOfferState single source gates display AND checkout); /lk server-rendered launch card (රු14,900 only while live, Colombo deadline disclosed); founder-48 scheduled state; LaunchPopup anchor = LK_LIFETIME.lkr; cockpit gains START field + "Launch now · +48h". NOT ACTIVATED — owner arms via FOUNDER_CAMPAIGN_ACTIVATION_GUIDE.md.
- PHASE-3/4: all 14 listed defects fixed (seats-'9' flicker, 27→29 legal/meta/email, සති 7→දින 7, /lk lang=si + localized OG, #assessment-cta anchors, 1:23/under-90s video copy, 4-min canonical, /lk demo+calculator before pricing, sticky CTA, claims cleanup, RECIPE_COUNT=171 single source); vulnerable-population guards in nasm.ts (pregnancy/breastfeeding/minor/BMI<17.5/kidney → maintenance-only, no keto, conservative protein caps; kidney_disease ConditionSign + pregnancy question + explicit consent checkbox → Profile.consentAt).
- TESTS 85/85 (new: vulnerable-populations 8, payment-lifecycle 7, campaign-window 5; helpers/server-lib.mjs). e2e-live.mjs now carries session cookies. Build: OPENNEXT_DISABLE_DEV_BINDINGS=1 npm run cf:build (needed when wrangler auth lacks the deploy account — Cloudflare 7403 observed 2026-11-16; wrangler auth RECOVERED 2026-11-23, remote D1 ops work). Resend DNS verified by owner 2026-11-23 — email flows live. Stripe webhook endpoint subscribed to all 4 events incl. charge.refunded (owner-confirmed 2026-11-23). D1 migration prisma/migration-2026-11-audit.sql verified applied REMOTE (2026-11-23).
