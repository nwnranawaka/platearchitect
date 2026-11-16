# VERIFIED_ISSUES_AND_FIXES.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`
Format per protocol: Evidence → Root cause → Affected files → Actual fix → Test evidence → Remaining limitations.

---

## A. Security & payments (P0/P1)

### A1. Account takeover via unverified email binding — P0
- **Evidence**: `POST /api/auth/email` minted `n.` pending cookies for ANY email (pre-fix `src/app/api/auth/email/route.ts:14-24`); `GET /api/auth/me` upgraded any pending session whose email matched ANY profile and returned the full profile payload (pre-fix `src/app/api/auth/me/route.ts:22-44`). Reproduction: mint cookie for any known email → `GET /api/auth/me` → bound + data.
- **Root cause**: the "returning-user login" convenience bound on email-string equality with no proof of mailbox possession and no provider check.
- **Files**: `src/lib/social-auth.ts` (pending blob `verified` flag; SIGNING_KEY aligned), `src/lib/auth-codes.ts` (NEW: deterministic 6-digit HMAC code, 2×10-min windows, constant-time compare), `src/app/api/auth/email/route.ts` (code challenge on existing profile), `src/app/api/auth/verify/route.ts` (NEW), `src/app/api/auth/me/route.ts` (provider-aware bind), `src/app/api/profile/route.ts` (mailbox-verified bind), `src/components/ai-diet/AccountGate.tsx` (code step UI), `src/lib/email.ts` (`authCodeEmail`), `src/lib/email-normalize.ts` (`EMAIL_RE`).
- **Fix semantics**: google/facebook pending sessions bind (provider-verified email); email-native sessions bind ONLY after the 6-digit code AND only onto profiles with `authProvider ∈ {email, null}` — no takeover of social-verified accounts; new-email registration flow unchanged.
- **Test evidence**: hermetic suites green; tsc/eslint clean. Post-deploy: `audit-auth-flow.mjs` must be re-run (social + email paths live).
- **Limitations**: email enumeration remains possible via `codeRequired` (accepted trade-off, documented); codes are deterministic from SESSION_SECRET — rotating the secret invalidates outstanding codes (safe direction); if Resend cannot deliver, returning email-native users are locked out of the email path by design (social login unaffected).

### A2. Cross-user health-data IDOR — P0
- **Evidence**: 10 routes trusted client `profileId` (list in PLATEARCHITECT_FULL_AUDIT.md §3 P0-2); `/api/export` docstring even noted "also reachable by zcode support workflows".
- **Root cause**: V3.1 added `sessionOwnsProfile` to only 5 new routes; the older data routes were never retrofitted.
- **Files**: `plan/route.ts`, `plan/swap/route.ts` (covers `/swap-options` re-export), `checkin/route.ts`, `export/route.ts`, `photolog/route.ts`, `plate/log/route.ts`, `plate/save/route.ts`, `generate-plan/route.ts`, `checkout/route.ts`, `email/event/route.ts`; helper `boundSessionOwnsProfile` added to `src/lib/social-auth.ts`.
- **Fix**: mismatched bound session → 403; export + photos additionally require a BOUND session (anonymous → 403).
- **Test evidence**: route-level; `scripts/e2e-live.mjs` modernized to mint+carry the session so the funnel walk stays honest. Post-deploy: re-run e2e-live.
- **Limitations**: anonymous calls to non-crown-jewel routes remain possible with an unguessable cuid (existing documented pattern) — flagged as a candidate for full session-required hardening later.

### A3. Git-tracked credentials/PII dumps — P0
- **Evidence**: `git ls-files` listed `.dev.vars`, `.env`, `.audit-profiles.json` (1 row / 0 real-email rows — verified by count only), `.audit-plans.json`.
- **Fix**: untracked + gitignored; junk files deleted. **Remaining**: ADMIN_TOKEN rotation (tracked-era value treated as compromised), optional `git filter-repo` history scrub (owner decision; deployment history preserved on Cloudflare).

### A4. Subscription/refund lifecycle — P1
- **Evidence**: webhook handled only checkout.session.completed / invoice.paid / customer.subscription.deleted; the deleted-subscription case read `sub.metadata.profileId` which checkout never set on the subscription → cancellations were no-ops; no `charge.refunded` case at all → refunded users kept `isPaid=true` forever.
- **Files**: `src/lib/stripe-webhook.ts` (NEW core), `src/app/api/stripe/webhook/route.ts` (thin route), `src/lib/stripe.ts` (`subscription_data[metadata]`), `prisma/schema.prisma` (`Payment.paymentIntentId`, `Payment.method`, status enum comment), `prisma/migration-2026-11-audit.sql`.
- **Fix**: payment_intent captured → `charge.refunded` resolves the Payment row → status `refunded` + `isPaid=false`; cancellations resolve via subscription metadata → `cancelled` + revoke; policy = refund/cancel REVOKE (7-day money-back), stated in-code and in docs.
- **Test evidence**: `tests/payment-lifecycle.test.mjs` (7 cases incl. duplicate webhook idempotency, amount-gate rejection, refund revocation, cancel revocation).
- **Limitations**: partial refunds revoke fully (policy choice, documented); Stripe dashboard webhook config must ADD the `charge.refunded` event (activation checklist step).

### A5. Rate limiting + admin login — P1
- **Evidence**: only `/api/track` (60/min/IP in-isolate) + `/api/support` (D1) had limits; `admin/login` used `token === process.env.ADMIN_TOKEN`.
- **Files**: `src/lib/rate-limit.ts` (NEW), auth/email, auth/verify, profile, generate-plan, photolog, checkout, `api/admin/login/route.ts` (constant-time + 5/15 min/IP).
- **Limitation**: in-isolate memory limits = N × isolates effective ceiling (documented in-code); D1-backed limiter specified as fast-follow if abuse is observed.

### A6. XSS hardening + CSP — P1
- **Evidence**: `src/app/api/email/unsubscribe/route.ts:26` interpolated the token-borne email raw; `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` accepted `<>"`; zero CSP anywhere.
- **Fix**: escape + strict EMAIL_RE + CSP (`default-src 'self'`, inline allowed for Next hydration, fbq script origin, frame-ancestors 'self', object-src 'none', base-uri 'self') + COOP same-origin-allow-popups (Stripe/OAuth popups stay functional).
- **Test evidence**: build green; live header check is a post-deploy checklist item (`verify-headers.mjs`).

## B. Campaign (P1-8/9) + Phase-3 defects — see PLATEARCHITECT_FULL_AUDIT.md §3 tables
Each of the 14 Phase-3 items and the two campaign items is listed there with file references; all are verified by code review + build + (where applicable) the audit-meta test. The `/lk` campaign card and window boundaries additionally have dedicated tests (`tests/campaign-window.test.mjs`, 5 cases).

## C. Engine & claims (Phase 4) — see NUTRITION_ENGINE_VALIDATION.md

## D. Remaining limitations (global)
1. Wrangler auth on this machine lacks the deploy account (Cloudflare 7403) — blocks remote migration/deploy/remote-verify until the owner re-auths.
2. Resend DNS verification unverified; email flows (receipts, codes, welcome) fail-closed until confirmed.
3. ADMIN_TOKEN rotation outstanding (P0-3 follow-through).
4. Stale audit scripts (verify-admin, e2e-swap, check-omnivore) unchanged — flagged, not trusted.
5. Unused deps + z-ai fallback removal proposed, not executed (bundle-risk-free follow-up; requires install+build cycle).
6. Throttled-mobile LCP (~6 s slow-4G on cinematic hero) — srcset/AVIF pipeline is the P2 lever (PERFORMANCE_REPORT.md).
