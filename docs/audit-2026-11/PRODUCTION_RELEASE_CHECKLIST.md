# PRODUCTION_RELEASE_CHECKLIST.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`
Execute IN ORDER. Steps marked **[OWNER]** require the project owner. Do not skip a red gate.

## 0. Preconditions (BLOCKERS — clear before anything else)
- [ ] **[OWNER]** Wrangler auth: `npx wrangler login` with an account authorized on the deploy account (current token gets Cloudflare **7403** on `fad2b26d…`), or export `CLOUDFLARE_API_TOKEN`. Verify: `npx wrangler d1 execute ai-diet-architect-db --remote --command "SELECT 1" -y` succeeds.
- [ ] **[OWNER]** Resend: confirm platearchitect.com DNS records are published and sending works (Sep-2026 note said records were absent). Verify: trigger one welcome email from a local preview or check EmailLog `sent` rows. Email flows (receipts, login codes) fail-closed until this is true.
- [ ] **[OWNER]** Rotate ADMIN_TOKEN again (the pre-audit `.dev.vars` was git-tracked): `wrangler secret put ADMIN_TOKEN`, update `.secrets/admin-token.txt`.
- [ ] Local gates green on this branch: `npx tsc --noEmit` ✅ · `npx eslint src` ✅ · `npm test` **85/85** ✅ · `OPENNEXT_DISABLE_DEV_BINDINGS=1 npm run cf:build` ✅ (already verified — re-run if any file changed since `cf2f108`).

## 1. Stripe configuration (before deploy)
- [ ] Stripe Dashboard → Developers → Webhooks → endpoint `/api/stripe/webhook`: ADD event **`charge.refunded`** (keep `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`).
- [ ] Optional but recommended: create a Stripe TEST-mode key + preview deployment to run one sandbox card payment end-to-end (never test against LIVE keys).

## 2. Database migration (BEFORE deploy — additive, no destructive ops)
- [ ] Apply to remote: `npx wrangler d1 execute ai-diet-architect-db --remote --file prisma/migration-2026-11-audit.sql -y`
      (adds Profile.consentAt, Profile.pregnancy, ScarcityState.launchStartsAt, Payment.paymentIntentId, Payment.method — all nullable; "duplicate column" errors = already applied, treat as success)
- [ ] Verify: `pragma_table_info` checks for the five columns (command in migration file header).
- [ ] Local D1 already migrated (verified 2026-11-16).

## 3. Deploy
- [ ] `OPENNEXT_DISABLE_DEV_BINDINGS=1 npm run cf:build`
- [ ] `npm run cf:deploy`
- [ ] No campaign window armed during deploy (it currently is NOT — /api/launch-offer returns `active:false`).

## 4. Post-deploy verification (the 15-suite gate + targeted)
- [ ] `GET /api/health` → `ok:true, recipes:171, stripe:live`.
- [ ] `node scripts/e2e-live.mjs` (now session-carrying) → all PASS incl. GDPR export; purge the created `e2e-*@example.lk` profile after.
- [ ] `node scripts/run-all-audits.mjs` → 15 suites green (includes launch-offer expired-mode 8/8, links-payments 26/26, auth-flow **now exercising the mailbox-code path**, free-tier, mobile, sinhala, lk, payments).
- [ ] `node scripts/verify-headers.mjs` → CSP/COOP present.
- [ ] Manual smoke: / → CTA → account gate (try an EXISTING email → code arrives) → assessment (pregnancy question visible; consent checkbox required) → plan → paywall (standard offers, no popup) → bank WhatsApp block.
- [ ] Purge any test rows per purge rules (only `@example.*` / Identity Test patterns).

## 5. Ops activation trail (ONLY after owner approves the start time)
- [ ] Follow FOUNDER_CAMPAIGN_ACTIVATION_GUIDE.md (cockpit: start + end = start+48h, Asia/Colombo).
- [ ] Immediately after arming: `verify-launch-offer.mjs` in ACTIVE mode (9-check) + founder-48 page + /lk card show රු14,900 with the disclosed deadline.
- [ ] Monitor: cockpit Campaign funnel + Overview revenue; WhatsApp slips → Users drawer approvals (creates real Payment rows).

## 6. Definition-of-done re-check (AGENTS.md)
- [x] tsc/eslint clean · [x] cf:build succeeds · [x] e2e-live green (pre-deploy prod = old code; re-run post-deploy) · [x] /api/health recipes:171 · [x] landing claims map to built capabilities (claims audit §P1-7) · [x] docs updated (this set + AGENTS.md + worklog).

## 7. Rollback trigger criteria
Any of: health not ok post-deploy · auth-flow failures on the new login path · checkout amount-gate rejections for standard offers · CSP breaking a client flow (evidence: console errors in audit-mobile) → execute ROLLBACK_PLAN.md.
