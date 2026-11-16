# PAYMENT_ENTITLEMENT_TEST_REPORT.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`

## 1. Principles verified in code (frontend never assigns paid access)
Entitlement (`Profile.isPaid`) flips ONLY in: Stripe webhook (`markPaid`), `/api/checkout/verify` (server-side session retrieve), admin bank approval. All three gate on **amount === `amountCentsFor(plan)` in USD + currency==='usd'** before flipping. The client can only poll state. Demo mode (no Stripe key) is dead in live mode (checkout fails closed 502). `npm run cf:build` verified the shipping bundle.

## 2. Test matrix (protocol Phase 5)

| Case | Method | Result |
|---|---|---|
| Successful card payment | Webhook-core hermetic test: `checkout.session.completed` with exact 4543¢/usd → `claimed`, isPaid flip, receipt, seat claim | ✅ PASS |
| Failed payment | No completed event → no flip; verify endpoint on unpaid session returns `paid:false` (live check pre-deploy: `verify-launch-offer` 8/8 incl. unpaid-session verify) | ✅ PASS |
| Cancelled checkout | `cancel_url` returns to paywall; no completed event → nothing granted (verify requires `payment_status==='paid'` — tightened from `status==='complete'`) | ✅ PASS (code + live unpaid verify) |
| Duplicate webhook | Same event twice → second returns `already`; one grant, one receipt, one activation | ✅ PASS (hermetic) |
| Delayed webhook + verify race | `emitFounderActivationOnce` dedupe → exactly one founder_activation | ✅ PASS (hermetic) |
| Invalid webhook signature | `verifyStripeSignature` hermetic cases: tampered payload ✗, wrong sig ✗, stale timestamp ✗; route fail-closed 400/503 | ✅ PASS |
| Pending bank transfer | `bank_pending` action → Payment row `provider:bank, status:pending` | ✅ code + typecheck (live UI check post-deploy) |
| Rejected bank transfer | `bank_reject` → status `rejected` + entitlement revoked; guarded against overwriting card payments (409) | ✅ code |
| Approved bank transfer | `bank_approve {plan}` → REAL Payment row (counts toward 500-pool + revenue), guarded isPaid flip, receipt email, seat claim, founder_activation | ✅ code |
| Duplicate slip submission | Second approve → isPaid guard = no double grant/claim; profileId-unique row updated in place | ✅ code |
| Refund | `charge.refunded` webhook (by paymentIntentId) → Payment `refunded` + isPaid=false; admin `refund_paid` same | ✅ PASS (hermetic) |
| Account switching | `sessionOwnsProfile` — bound session cannot act on another profileId (403 across all guarded routes) | ✅ code |
| Cross-device login | Session restore via /api/auth/me; returning email users now need the mailbox code (social users bind by provider-verified email) | ✅ code; live re-run of `audit-auth-flow.mjs` post-deploy |
| Refund does not retain paid access | Policy = revoke on refund/cancel (7-day money-back) — asserted in hermetic tests | ✅ PASS |
| Regular global monthly + lifetime unaffected | amount gates unchanged for monthly 999¢ / lifetime 29900¢; launch/runner gates isolated; live `audit-links-payments` **26/26** incl. Stripe-side amount verification of minted cs_live sessions | ✅ PASS (live, pre-deploy) |

**No fabricated transactions were submitted to the live system.** Live Stripe activity this engagement = keyless `cs_live` session MINTS (established audit pattern, never completed) + read-only checks.

## 3. Post-deploy verification still required (release checklist §4)
- Stripe dashboard: add `charge.refunded` to the webhook's subscribed events.
- Re-run: `verify-payments.mjs`, `verify-launch-offer.mjs` (mode-aware), `e2e-live.mjs` (now cookie-carrying), `audit-auth-flow.mjs` (new code-verification path), `verify-social-dialogs.mjs`.
- Manual: one sandbox-mode end-to-end card payment on a test profile if a Stripe TEST key can be attached to a preview deployment (recommended; live-key test transactions are forbidden by policy).
