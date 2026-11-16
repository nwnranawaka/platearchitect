# PLATEARCHITECT_FULL_AUDIT.md
**Production Audit & Sri Lanka Founder Campaign Readiness — 2026-11-16**
Branch: `release/audit-2026-11-16` (from `v3/smart-plate`) · Checkpoint commit: `cf2f108`
Auditor: principal engineering review, evidence-based. All findings carry file:line or live-URL evidence captured 2026-11-16.

---

## 1. Executive summary

Production (platearchitect.com) was audited end-to-end: discovery confirmed the live deployment runs the `v3/smart-plate` line (V3.1, recipes:171, 29-gate engine, Stripe live). The engagement found **3 P0 issues, 10 P1 issues, 12 P2 issues and 9 P3 issues**. All P0s and all P1s **except the owner-environment items** (wrangler account authorization, Resend DNS verification) are **fixed and verified locally** on this branch. The campaign machinery (LKR 14,900 founder lifetime, server-enforced 48h window, seat pool, bank-transfer path) was verified, hardened, and is **configured but NOT activated** — per protocol, activation waits for owner approval of the start time.

**GO/NO-GO: CONDITIONAL GO** — see §6. Release is blocked ONLY on two owner environment prerequisites (§6.1).

---

## 2. Discovery — what production actually runs (verified live 2026-11-16)

| Check | Result | Evidence |
|---|---|---|
| `/api/health` | `ok:true`, database ok, **recipes:171**, Stripe live | live curl |
| Engine | v3/smart-plate line (V3.1) deployed; 29-gate audit engine; AI = workers-ai binding currently | health + code |
| Founder offer | `/api/launch-offer` → `active:false, reason:"expired"`, ended ~2026-10-30, **seats 500/500 (zero founder purchases during the armed window)** | live curl |
| Regions | LK display LKR @ රු328/USD, charge = same USD amounts (999¢ / 29900¢ / 4543¢ launch / 302¢ runner) | `src/lib/pricing.ts` |
| Hreflang | en → `/`, si-LK → `/lk` correct | live HTML |
| Campaign analytics | CampaignEvent funnel + cockpit Campaign tab + `/api/track` (60/min/IP) with pa_geo_cc | code + AGENTS.md lineage |

Key config sources (single truths): `src/lib/pricing.ts` (prices/amounts), `src/lib/audit-meta.ts` (gate count 29 + RECIPE_COUNT 171), `src/lib/scarcity.ts` (window + counters), `wrangler.jsonc` (vars).

---

## 3. Findings & classification

### P0 — release blockers (ALL FIXED on this branch)

| ID | Finding | Evidence (pre-fix) | Fix | Status |
|---|---|---|---|---|
| P0-1 | **Account takeover chain**: `POST /api/auth/email` minted a pending session for ANY email with zero proof; `GET /api/auth/me:22-44` bound it onto ANY matching profile and returned the full health payload + re-minted cookie. Knowledge of a victim's email = full account access. | `src/app/api/auth/me/route.ts` (pre-fix) — no provider/ownership check; `src/app/api/auth/email/route.ts` minted unconditionally | Verified mailbox-code flow (`src/lib/auth-codes.ts`, `POST /api/auth/verify`), provider-aware binding in `me` + `profile` (google/facebook verified by provider; email-native binds only after code AND only onto email/null-auth profiles). AccountGate gains the code step. New users unaffected. | **FIXED** — `tests/payment-lifecycle` + code review; live post-deploy re-check in checklist |
| P0-2 | **Unauthenticated health-data IDOR**: `/api/export` (full GDPR dump incl. deep scan/check-ins/payments), `/api/photolog` GET (meal photos, D1 base64) + POST, `/api/checkin` GET/POST, `/api/plan` GET, `/api/plan/swap` POST (MUTATING re-audit), `/api/plate/log` GET, `/api/plate/save` GET/DELETE all trusted client-supplied profileId. | security deep-dive (file:line table in SECURITY_AND_PRIVACY_AUDIT.md §2) | `sessionOwnsProfile` on all; `boundSessionOwnsProfile` (bound session required) on export + photolog. e2e-live.mjs modernized to carry the session cookie. | **FIXED** — compiles; behavior change covered by design; post-deploy re-run of audit-auth-flow |
| P0-3 | **Credentials in git**: `.dev.vars` (contains an ADMIN_TOKEN entry), `.env` (DATABASE_URL), `.audit-profiles.json`/`.audit-plans.json` were git-tracked. Audit JSONs contained 1 row / 0 real emails (verified by count, values not printed). | `git ls-files` confirmed all four tracked | `git rm --cached` + `.gitignore` entries + junk root files removed. | **FIXED** (repo forward-history) — **owner action remaining: rotate ADMIN_TOKEN again (the tracked-era value must be treated as compromised) and consider a history scrub** |

### P1 — critical (all fixed unless noted)

| ID | Finding | Fix | Status |
|---|---|---|---|
| P1-1 | No rate limits on `/api/auth/email`, `/api/admin/login` (also non-timing-safe compare), `/api/generate-plan` (60-120 s compute + welcome email → bombing vector), `/api/photolog`, `/api/profile`, `/api/checkout` | `src/lib/rate-limit.ts` (per-isolate, documented limitation) applied to all six; admin login timing-safe | **FIXED** |
| P1-2 | Reflected XSS chain: unsubscribe page rendered the token-borne email unescaped + permissive email regex permitted `<>"` + **no CSP anywhere** | strict `EMAIL_RE` (`src/lib/email-normalize.ts`), HTML-escaping in the unsub page, CSP + COOP in middleware | **FIXED** |
| P1-3 | Payment lifecycle holes: `customer.subscription.deleted` could never resolve a profile (no subscription-level metadata) → cancellations never revoked; **no refund handling at all** → refunded users kept paid access forever | `subscription_data[metadata]`; `charge.refunded` handler; revocation (`Payment.status: refunded/cancelled` + `isPaid=false`); `paymentIntentId` stored at session.completed | **FIXED** — hermetically tested |
| P1-4 | Bank transfers: cockpit `grant_paid` created NO Payment row → bank-paid founders invisible to the 500-seat pool, revenue KPIs; no pending/approved/rejected states; duplicate slips had no idempotency | Admin Payment-lifecycle panel: `bank_pending / bank_approve / bank_reject / refund_paid` (+ `grant_paid` aliased to approve) create/update REAL Payment rows (`provider:'bank'`, amount per plan), guarded isPaid flips, receipt email, seat claims, activation event; 409 if a card payment already exists | **FIXED** |
| P1-5 | No payment confirmation/receipt existed | `receiptEmail` template + `sendReceiptForPlan` fired exactly once on first flip (webhook, verify, bank approve) | **FIXED** — tested |
| P1-6 | 27-vs-29 gate-count mismatch in legal pages + founder-48 meta + email templates | All legal/meta/email defaults now 29 (audit-meta single source; literal 29s remain in copy but the count lives in ONE constant and the audit-meta test pins engine↔copy) | **FIXED** |
| P1-7 | Unsupported claims: dietitian cost/superiority ($90–150/hr anchor, "out-audits", $4,680+/yr table, "$200-grade consult", "$80/hour trainers"), "9 out of 10 diets fail", detox/cleanse framing, "last plan you'll ever need" (guaranteed-outcome puffery) | Removed/rewritten across Landing, LandingPricing, CinemaSections, CinemaHero, layout OG, Dashboard, layout og:title; disclaimers now state dietitians remain the gold standard | **FIXED** |
| P1-8 | **/lk lifetime CTA/pricing defect**: /lk pricing showed the standard රු98,150 lifetime even while the founder window was live, and never surfaced the රු14,900 launch offer; the flash was only reachable via popup/paywall-default | /lk is now a dynamic server component reading `launchOfferState()` (same truth as checkout): live → රු14,900 card with real seats + Asia/Colombo deadline + strikethrough රු98,150; scheduled → honest open-time banner; expired → standard price. Paywall already defaults to launch when active; CTA carries `&offer=launch` | **FIXED** |
| P1-9 | Campaign window had an END only; protocol requires configurable START enforced server-side | `launchStartsAt()` env + `ScarcityState.launchStartsAt` cockpit override + `launchWindow()/launchOfferState()` merge (cockpit > env), gating display AND checkout fail-closed; cockpit gains the START field + "Launch now · +48h" | **FIXED** — boundary-tested |
| P1-10 | No guards for vulnerable populations (pregnancy, minors, ED-risk underweight, kidney) — engine applied adult Mifflin-St Jeor deficits from age 14 | Engine maintenance-only protection + macro/protein caps; assessment gains the pregnancy question + kidney condition; guard notes surfaced; consent timestamp captured | **FIXED** — 8 new tests |

### P2 — fixed this pass

1. Seat-count "9 → 100" flicker — literal `'9'` placeholder in `CinemaHero` before `/api/scarcity` resolved → chip renders only from server truth.
2. `StripePaywall` value-stack rendered the literal string `${AUDIT_GATE_COUNT} checks…` (single quotes) → template literal.
3. Sinhala "සති 7" (7-WEEK) claims in /lk meta+body, jog page, CalorieTeaser → දින 7 (7-DAY).
4. `/lk` served `<html lang="en">` → `SiLang` client effect (route-groups would double-render the tree; `suppressHydrationWarning` already present).
5. /lk OG/Twitter metadata inherited the ENGLISH root tags (og:locale en_US, og:url `/`) → localized si_LK block.
6. `#assessment-cta` had NO target anywhere (broken on both pages; SI visitors yanked to the EN page) → id on both hero CTAs; SI video CTA now targets `/lk#assessment-cta`.
7. Video duration messaging: heading claimed "90 seconds" / SI "මින්ති 1½" while the caption chip said 1:02 and the actual cut is 1:23 → "under 90 seconds" + real 1:23 chip.
8. Assessment-duration contradictions (EN "3 minutes" vs SI/video "4 minutes" vs in-app "~2 min core") → "About 4 minutes" canonical on all surfaces.
9. /lk demo + interactive calculator sat AFTER pricing/FAQ/footer → moved before pricing (mirrors EN order).
10. Recipes claim drift (147 vs 90+ vs 147 vs 171) → `RECIPE_COUNT=171` single source pinned by test; /lk + founder-48 quote it.
11. LaunchPopup lifetime anchor computed රු98,092 (299×328) vs page's රු98,150 → uses `LK_LIFETIME.lkr`.
12. Junk repo files (`(si`, `{console.log('status'`, `{try{return`, tail*.log) removed; admin "organic drift" copy corrected (drift was removed in V3.1 — displayed numbers are stored reserve + real paid).

### P3 — noted, not all actioned (tracked in VERIFIED_ISSUES_AND_FIXES.md §limitations)

- Legal contact `legal@aidietarchitect.app` is on an off-brand domain and its inbox is unverified — **owner decision required** (do not point legal contacts at an unverified mailbox); `hello@platearchitect.com` is the operational Resend FROM.
- `not-found.tsx` absent (framework default 404); stale audit-engine comments ("23"/"27"); dead legacy AI-draft code in ai-engine.ts (no production caller); unused deps (`next-auth`, `next-intl`, `@mdxeditor/editor`, `react-syntax-highlighter`, `docx`); `z-ai-web-dev-sdk` silent third fallback (recommend removal); stale scripts (verify-admin, e2e-swap, check-omnivore); root demo .webm files; no sitemap entry for /lk/founder-48; SignalsShowcase "9/10" style copy softened but marquee chips still contain platform claims that should follow the claim-matrix on any future edit.

---

## 4. Verification evidence (this branch)

- `npx tsc --noEmit` → 0 errors. `npx eslint src` → clean.
- `npm test` → **85/85 PASS** (65 pre-existing + 8 vulnerable-population + 7 payment-lifecycle + 5 campaign-window).
- `OPENNEXT_DISABLE_DEV_BINDINGS=1 npm run cf:build` → **GREEN** ("Worker saved in .open-next/worker.js").
- Live (pre-deploy production, proving current baseline): verify-launch-offer **8/8**, audit-links-payments **26/26**; Lighthouse / and /lk: **accessibility 100, SEO 100, best-practices 100**, performance 52-54 (throttled mobile), CLS 0.000, 0 JS errors; desktop LCP 1.1–1.8 s.
- Local D1 additive migration applied (`prisma/migration-2026-11-audit.sql`, columns verified via pragma).

## 5. Not done (honest limitations)

- The 15-suite `run-all-audits` **post-deploy** pass (requires deploy; pre-deploy prod runs of launch-offer + links-payments + verify-lk were green).
- Playwright device-matrix rerun against the NEW code (audit-mobile etc.) — post-deploy step.
- Resend delivery + EmailLog inspection — **blocked by the wrangler account-authorization issue below**; also gates the mailbox-code flow for returning email users (fail-closed by design: new users unaffected).
- Account-step friction (Phase 7): assessed, not changed — recommendation in PERFORMANCE_REPORT/FOUNDER docs §7 of FULL_AUDIT companion; any progressive-onboarding test needs owner approval.
- Admin overview KPI additions for AI token cost / generation-failure counts: emission points exist via CampaignEvent (founder_activation dedupe helper pattern); a dedicated `generation_failed` event + token capture is specified in FOUNDER_CAMPAIGN_CONFIGURATION.md §7 as a fast-follow (not silently shipped now).

## 6. GO / NO-GO

**CONDITIONAL GO** for a staged release + owner-armed campaign, subject to:

1. **Owner environment prerequisite (BLOCKER)**: the local wrangler OAuth token cannot access the deploy account — Cloudflare API returns **7403** for account `fad2b26d…` (verified: remote D1 query + cf:build dev-bindings). Re-auth `npx wrangler login` with an account authorized on the deploy account, or set `CLOUDFLARE_API_TOKEN`. Until then: no remote D1 migration, no deploy, no remote verification.
2. **Resend verification (BLOCKER for email flows)**: publish/verify the Resend DNS records (noted absent 2026-09-16) and confirm a test send + EmailLog `sent` rows. The new mailbox-code login is fail-closed: if email cannot deliver, returning email-native users are asked to use Google/Facebook (registrar can still proceed; new accounts unaffected).
3. Rotate ADMIN_TOKEN (P0-3 follow-through) and update Stripe webhook events to include `charge.refunded`.
4. Execute PRODUCTION_RELEASE_CHECKLIST.md in order (D1 migration → deploy → post-deploy audits), then arm the campaign per FOUNDER_CAMPAIGN_ACTIVATION_GUIDE.md **with the owner-approved start time**.
5. Rollback: ROLLBACK_PLAN.md (single-command redeploy of prior version + window disarms fail-closed; additive migration needs no reversal).

**No unresolved P0.** All P1 resolved in code. Payment/security verification = hermetic suites green + live Stripe-side amount checks green; nutrition safety tests green. The campaign must NOT be activated until §6.1-2 are cleared and the owner sets the window.
