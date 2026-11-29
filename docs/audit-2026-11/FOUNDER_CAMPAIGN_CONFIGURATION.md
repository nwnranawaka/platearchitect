# FOUNDER_CAMPAIGN_CONFIGURATION.md
**Sri Lanka Founder Lifetime Campaign — configuration state after Audit 2026-11**
Branch `release/audit-2026-11-16` · Commit `cf2f108` · **CAMPAIGN IS CONFIGURED BUT NOT ACTIVATED**

## 1. Offer definition (single source: `src/lib/pricing.ts`)

| Property | Value |
|---|---|
| Offer ID (CheckoutPlan) | `launch` |
| Product | Founder Lifetime Membership (all future modules, Founding Architect badge, priority queue) |
| Display price | **රු 14,900** (LKR, Sri Lanka market) |
| Charged amount | **4543¢ USD ($45.43)** — derived at the published රු328/USD rate; Stripe cannot debit LKR cross-border, the exact charge is disclosed everywhere (card note, paywall footnote, founder-48, receipt email) |
| Reference standard price | Lifetime: රු 98,150 / $299 / 29900¢ (anchor shown struck-through); list $999 |
| Type | One-time (`mode:'payment'`) |
| Seats | 500 — counted from **REAL paid 4543¢ Payment rows** (no drift, no seeding) |
| Duration | **15 days** (owner decision 2026-11-16, extended from the original 48h — live window ends 2026-12-01T12:51Z), window `[startsAt, endsAt)` |
| Timezone | Asia/Colombo (all disclosed wall-clock stamps use `colomboStamp()`; countdowns are server-anchored) |
| Payment methods | Stripe hosted (card + Link/Apple Pay/Google Pay) + Sampath Bank transfer (Geniuzlab · 111714004889, Ref = email, slip → WhatsApp +94 72 956 7777) |

## 2. Route/feature map (all existing, verified)

| Surface | Role |
|---|---|
| `/lk/founder-48` | Dedicated campaign page (forest/cream/lime brand, SI/EN) — page_view/offer_view/cta_click/whatsapp_click events; scheduled/live/expired states honest |
| `/lk` pricing section | NEW: renders the රු14,900 card ONLY while the window is live (server component reads `launchOfferState()`), seats + Colombo deadline + reversion price; scheduled banner when armed for the future; standard රු98,150 card otherwise |
| `LaunchPopup` | Landing + /lk + FreeDashboard, 7s/35%/exit-intent, max 2/24h, suppressed when inactive; anchor price now matches `LK_LIFETIME.lkr` exactly |
| Paywall (`StripePaywall`) | Launch card default-selected while `/api/launch-offer.active`; checkout POSTs `plan:'launch'` |
| `/?start=lk` (+`&offer=launch`) | Funnel entry preserving Sinhala context; CTA hrefs carry the offer hint |
| `/api/launch-offer` | Display truth: `{active, reason: scheduled\|expired\|sold_out\|null, startsAt, endsAt, seatsLeft, spots, lkr, usd}` |
| `/api/checkout` | Gate: fail-closed 410 outside `[start,end)`; 500-cap by real paid rows; region from profile country; ownership guard + rate limit |
| Stripe webhook + `/api/checkout/verify` | Identical amount gate (4543¢ usd) → idempotent entitlement + receipt + founder_activation (deduped) |
| Bank transfer | WhatsApp slip → cockpit Users drawer → Payment lifecycle panel (pending/approve/reject/refund) creating REAL Payment rows counted in the pool |

## 3. Offer-ID persistence (verified chain)
Assessment → profile (`country:'Sri Lanka'`) → paywall default-selects `launch` while active → checkout `client_reference_id = profileId`, `metadata.profileId/plan` (+ `subscription_data.metadata` for subscriptions) → webhook/verify resolve plan+profile from these fields → CampaignEvent attribution via `pa_utm` (30d cookie+localStorage) on every CTA hop.

## 4. Server-side enforcement (fail-closed, display==gate)
`launchWindow()` merges cockpit `ScarcityState.{launchStartsAt,launchEndsAt}` overrides → `LAUNCH_STARTS_AT`/`LAUNCH_ENDS_AT` vars → null. `launchOfferState()` adds the real seat pool. **The same helper feeds the /lk card, the popup, /api/launch-offer AND the checkout gate** — display and enforcement cannot diverge. Boundary behavior is unit-tested (scheduled→live→expired, sold-out, env fallback, garbage ISO ignored, override precedence).

## 5. Honesty guarantees (protocol)
- No countdown or scarcity number is fabricated: seats = real paid count; deadline = configured timestamp disclosed in Asia/Colombo; popup/bar hide when inactive; expired checkout 410s with clear copy; counters never pre-seeded (schema defaults corrected to 0).
- Existing subscribers/entitlements untouched: launch is an additive CheckoutPlan; monthly/lifetime/runner amounts and gates unchanged (audit-links-payments 26/26 live).

## 6. State machine (payments)
`pending → paid` (webhook/verify/bank-approve; idempotent) · `pending → rejected` (bank) · `paid → refunded` (charge.refunded webhook or admin) · `paid → cancelled` (subscription deleted) — refund/reject/cancel **revoke** access per the 7-day money-back policy. Duplicate events/slips are no-ops.

## 7. Founder-operations visibility (cockpit, Phase 10)
Overview: profiles/paid/conversion, plans + engine split, avg audit score, top issue codes, revenue live-vs-demo, MRR, lifetime count, support KPIs, signups/day, top countries. Campaign tab: page/CTA/offer/WhatsApp/assessment funnel events, REAL paid-launch seats, arm/disarm start+deadline (+48h). Users drawer: payment lifecycle panel with plan selector and pending/approve/reject/refund actions. **Fast-follow (specified, not shipped)**: emit `generation_failed` CampaignEvents from plan-upgrade catch paths + capture z.ai usage tokens on ai_upgrade events → two more overview tiles.

## 8. Current activation state
- Live production `/api/launch-offer`: `active:false (expired)`, ended ≈2026-10-30, seats 500/500 (zero founder sales in the previous armed window — real counters confirmed).
- No countdown runs anywhere right now. Per protocol, activation = owner sets `launchStartsAt` (default now) + `launchEndsAt` = start+48h via cockpit **after** the release checklist clears — see FOUNDER_CAMPAIGN_ACTIVATION_GUIDE.md.
