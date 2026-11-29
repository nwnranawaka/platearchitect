# FOUNDER_CAMPAIGN_ACTIVATION_GUIDE.md
**Sri Lanka Founder Lifetime — රු14,900 / 48h — ACTIVATION RUNBOOK (owner-only)**
Nothing in this guide auto-starts anything. The window exists ONLY when the owner sets it, and every enforcement point reads the same server truth.

## 0. Preconditions
Release checklist (PRODUCTION_RELEASE_CHECKLIST.md) fully green, INCLUDING: Resend verified (emails deliver), wrangler auth working, ADMIN_TOKEN rotated, Stripe webhook has `charge.refunded`, post-deploy audits green.

## 1. Decide the window (Asia/Colombo)
Pick the start time (protocol default: on approval, now) and compute end = start + 48h. Example for a 2026-11-18 10:00 Colombo start: end 2026-11-20 10:00 (ISO `2026-11-18T04:30Z` / `2026-11-20T04:30Z` — Colombo = UTC+5:30, no DST).

## 2. Arm via the admin cockpit (NO redeploy)
1. Sign in at `/admin` (ADMIN_TOKEN).
2. **Campaign tab → Founder flash window — start & deadline**:
   - Set START (datetime-local) → "Set start".
   - Set END (= start +48h) → "Set deadline".
   - Shortcut: **"Launch now · +48h"** sets start=now, end=now+48h in one click.
3. Confirm the "What users see now" panel and the founder-48 funnel panel render ACTIVE state.

Alternative (deploy-var method): `wrangler deploy` with vars `LAUNCH_STARTS_AT` / `LAUNCH_ENDS_AT` (ISO). Cockpit overrides ALWAYS win — clear them first if you want vars to rule.

## 3. Verify arming (immediately, ~5 min)
- `GET /api/launch-offer` → `{active:true, startsAt, endsAt, seatsLeft:500, lkr:14900, usd:45.43}`.
- `/lk` pricing: lifetime card shows **රු 14,900** with "ඉතිරි ස්ථාන 500/500 · අවසන්: <date/time> (Asia/Colombo)".
- `/lk/founder-48`: countdown ticking + disclosed deadline; WhatsApp bank block present.
- `/` + `/lk`: LaunchPopup eligible (7 s); sticky CTA shows the flash price.
- `node scripts/verify-launch-offer.mjs` → ACTIVE-mode **9/9**.
- One scratch checkout mint: `POST /api/checkout {profileId, plan:'launch'}` → cs_live URL whose `amount_total` is 4543 (verify via `verify-payments.mjs` pattern) — **do not pay it**.

## 4. During the window (ops cadence)
- Cockpit **Overview**: revenue/paid counters; **Campaign**: funnel events + paid-launch seats.
- WhatsApp slips (+94 72 956 7777): match Ref email → Users drawer → set plan → **Approve transfer** (creates the REAL 4543¢ Payment row → seat pool + revenue + receipt email). Reject fakes explicitly.
- If seats sell: pool auto-closes at 500 (`active:false, reason:sold_out`; checkout 410s).

## 5. End of window
Nothing to do — expiry is fail-closed at the configured timestamp (display + checkout). The popup/bars/cards revert to standard LK pricing automatically. Cockpit "Clear start"/"Clear override" resets state for the next campaign.

## 6. Extend / re-arm mid-window (owner discretion)
Cockpit "End +48h from now" moves only the deadline. **Never shorten silently** — the disclosed Asia/Colombo deadline is a commitment; shortening it is the one move the honesty policy forbids.

## 7. Emergency kill
Cockpit → clear BOTH overrides (and ensure no deploy vars) → window closes instantly site-wide. If the Worker itself must be pulled: ROLLBACK_PLAN.md §2.
