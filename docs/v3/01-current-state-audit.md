# 01 — Current-State Audit (evidence-based, 2026-10-21)

## Verified directly (live)
| Fact | Evidence |
|---|---|
| Production healthy | `GET /api/health` → `ok:true, database:ok, recipes:153, stripe:"live"` (2026-10-20T19:31Z) |
| Routes 200 | `/lk /jog /lk/founder-48 /admin /privacy /terms /disclaimer /api/health` all 200; `/` → 302 `/lk` from LK IPs (geo rule, by design), `?geo=global` → 200 |
| D1 | profiles=2, paid=1 (google-auth, granted), paid Payment rows=0, plans=2, recipes=153, CampaignEvents=31 |
| Live audit suites | run-all-audits executed 2026-10-21: see §below (9 first suites green at time of writing; full result in `artifacts/v3/audit/`) |
| Honest scarcity | counters render 0/500 and 0/100 (real paid counts) |
| Fresh landing renders | after storage clear, H1 = "The last nutrition plan…" with full marketing sections |

## Stack (code-verified)
Next.js 16 App Router + React 19 + OpenNext (`@opennextjs/cloudflare`) on Workers; Prisma 6 driver-adapter D1
(binding `DB`, db `b23f811a-5221-441e-a750-170cfb2516b6`); Stripe hand-rolled REST + HMAC webhook;
auth = HMAC cookie `pa_user` (pending/bound) with Google/Facebook OAuth (PKCE) + email; AI = z.ai
external primary (secret) with Workers AI binding fallback; email = Resend; weather = Open-Meteo.

## Defects found (severity-ranked)
### P0
1. **Stale persisted view strands returning visitors on a ghost paywall** — `src/app/page.tsx` +
   `src/lib/store.ts`. Repro (live-verified 2026-10-21): a localStorage blob written by a pre-2026-09-22
   build (which persisted `view`) rehydrates with `view:'paywall'` + demo profile ("Alex Carter"); the
   session-restore effect removes the dead pid but never resets `view`/`profile` when nothing restores,
   so a fresh/returning visitor sees "Alex, your plan is Ready" paywall instead of the landing.
   Fix (Phase 2): filter rehydration to partialized keys (custom `merge`) + terminal `reset()` when no
   cookie session and no valid local pid. Regression: Playwright test seeding a stale blob.
### P1
2. **Audit-count drift**: working tree = 29 gates (`AUDIT_CHECK_NAMES`), deployed copy says "27" in
   hero/FAQ/perks; FreeDashboard already says 29. → single source constant used in copy.
3. **Overreaching medical claims**: "adversarial clinical dietitian", "AI clinical review",
   "Reads your body like a clinician", "toxin load" wording on landing + paywall perks. Master-prompt
   §1C explicitly requires defensible language. → reworded in Phase 2 (kept honest: "independent AI
   quality review", "exposures & recovery load").
4. **Session signing key = `ADMIN_TOKEN` with silent `'dev-only'` fallback** (`social-auth.ts`).
   → Phase 2: dedicated `SESSION_SECRET` secret with ADMIN_TOKEN fallback (deploy sets secret; no
   user-visible change; existing cookies keep validating through fallback path if secret absent).
5. **"The 24-signal assessment"** mislabels 16 core questions + 8 signals as 24 signals. → copy fix.
### P2
6. Junk committed files (`b`, `Open`, `m[0]))]`, `{console.log('…`, `*.webm`, logs) — remove.
7. Dead `/api` stub route; `next-auth`, `next-intl`, `@tanstack/react-query`, `docx`, `recharts`,
   `@dnd-kit/*` etc. unused — note only (removal deferred; bundle unaffected by unused deps).
8. `e2e-swap.mjs`/`check-omnivore.mjs` stale (pre-fail-closed demo grants) — documented, not trusted.
9. GOAL_LINE dead keys (`maintain`/`energy`) in Dashboard.

## Feature registry summary (all verified in code; details in 02-feature-registry.md)
Working end-to-end: assessment (24Q + Deep Scan), account gate (Google/FB/email), plan generation
(DB baseline + poll-driven AI upgrade with quality gate), 29-gate audit + repair, swap with re-audit,
free tier + paywall (live Stripe, amount-gated), coach/check-in, weather adaptation, photo log
(vision, optional), admin cockpit, campaign events + geo, email flows (Resend), support inbox,
scarcity/launch-offer machinery, /lk + /jog + founder-48 marketing surfaces, PWA.

**Missing (V3 scope):** multi-component plate builder (Smart Plate), household units portion math on
arbitrary combinations, bilingual food search, family/household plans, onboarding "quick intake" mode,
public how-it-works video, meal-vs-plan consumption semantics on the plate level.
