# RUNNER'S PLATE — Jogging-Track QR Campaign (Sri Lanka)
**Goal: 500 registrations in 4–5 weeks, then convert to paid. Version 1.0 — 2026-09-15**

Personas applied: top-1% growth marketer (funnel math first, every number sourced), staff engineer (landing/QR tech specs), WHO-grade health-claim hygiene on all banner statistics.

---

## 1. Executive summary

- **Positioning:** Don't sell "diet plans" to joggers. Sell the insight they feel every run: *the run is 1 hour; the plate decides the other 23.* Product name for this campaign: **Runner's Plate** (දිවීමේ පිඟාව).
- **Mechanic:** Banners at 6 Colombo jogging hubs + Kandy/Kurunegala. Each banner has a unique QR → `/jog?t=<track>`. First scan starts a **server-issued 24-hour price lock**: **රු 990/mo locked for life** (vs රු 3,280 standard) for the **first 500 runners** (honest counter). Banners alone won't hit 500 — the plan layers run-club partnerships, activation tables, the Oct 4 Colombo Marathon (6,500+ runners), and Meta retargeting.
- **Math to 500 (base case):** ~18,000 unique track exposures × 2–4% banner scan = 360–720 scans; + ~400–600 high-intent QR actions from activations/clubs/marathon → ~900–1,200 landing sessions × 40–50% registration = **500–700 registrations**. Conservative floor ~250–300 (extend to week 6 or add cities).
- **Economics:** Budget ≈ **LKR 350k (~$1,050)**. Expected 60–100 payers in month 1 at රු 990, locked-for-life LTV ≈ රු 6–9k/payer → payback ~4–7 months. The strategic payoff is the 500-person LK list, founder-tier scarcity story, and market learning. This is a market-entry play, not a month-1 ROI play — levers to accelerate payback included (§10).
- **Critical implementation warning:** the special price MUST be a new plan variant in `src/lib/pricing.ts` + `amountCentsFor` + Stripe webhook + `/api/checkout/verify` amount gates updated together. **Never use Stripe coupons/promo codes** — a discounted `amount_total` fails the amount gate and the webhook rejects the payment (fails closed by design).

---

## 2. Research base (key numbers, verified Sept 2026)

**Audience & locations**
- Colombo hubs (peak 5:30–8:00 / 17:00–19:00): Independence Square/Race Course (free gym 6–10am/4–8:30pm; CCR Sundays 5:30am + CNR Thursdays 7:15pm anchor here), Galle Face (6ish Fridays 6:15am; sunset crowds, LKR 2.5M/mo maintenance implies very high footfall), Diyawanna/Diyatha Uyana (~2km loop; "hundreds daily, thousands weekends" — community estimate), Viharamahadevi (World Bank doc: 500+/weekend-day visitors at one toilet alone), Beddagana (ticketed, 6am open), Nawala canal walkway. Regional: Kandy Lake (2.7km loop), Kurunegala Lake (3.68km official track), Galle ramparts, Nuwara Wewa Anuradhapura.
- **LSR Colombo Marathon: Sun 4 Oct 2026, Colombo 7 — 6,500+ runners, 45 nationalities** (colombomarathon.com). Perfect mid-campaign activation.
- Run clubs: Colombo Night Run (Thu 7:15pm), Colombo City Running (Sun 5:30am, Wed speed at Viharamahadevi), 6ish@6ish (Fri, Galle Face), Endurance Lab (Sat), Run for Coffee (Galle Sun), Jaffna Runners. Calendar: colombonightrun.com/events. No parkrun in SL — these clubs are the de-facto equivalent.
- Health stats for messaging (all verifiable): 29.3% of adults overweight (WHO STEPS 2015); **1 in 10 adults diabetic (10.2%, IDF 2024), ~1 in 3 prediabetic (30.5%, SLHAS)**; 70kg runner burns ~1.036 kcal/kg/km → 3km ≈ 218 kcal; cheese kottu ≈ 850 kcal (large 1,365); fried rice ≈ 933 kcal → **"one cheese kottu = a 12km run."**

**QR & landing benchmarks**
- Outdoor/OOH QR scan rate: **0.5–2% of passersby**; posters with dwell 1–5%; events 15–35% (Linkbreakers benchmark table). Gym QR case study: 89 scans → 47 trial signups (~53% scan→trial, directional). Scan→action after scanning: 15–20% (TEAM LEWIS 2025).
- QR size rule (Denso Wave): **min size ≈ scan distance ÷ 10** → 30cm QR for 3m scanning. Quiet zone 4 modules; dark-on-light only; ECC Q; URL ≤ ~30 chars. Native camera scanning standard since 2017.
- Mobile page: **53% abandon if load > 3s** (Google/SOASTA); conversion drops ~95% from 1s→10s. Landing-page median conversion ~6.6%; single CTA + few form fields is the consistent winner.
- Countdown urgency: Obvi collagen +25.17% conversion (published A/B); urgency lifts typically 15–35%; scarcity beats pure timers for utilitarian products (meta-analysis, Journal of Business Research 2022). Use BOTH, both honest.
- Bilingual: 75% of internet users prefer mother tongue; 60%+ rarely buy from English-only sites (Motaword/MotionPoint). **Sinhala-first, English secondary.**

**Payments & pricing power (LK)**
- Internet users 13.9M (59.7%); Facebook reach 9M = 64.8% of internet users; messaging apps ≈ 100% of internet users (LIRNEasia) — WhatsApp is the save/rescue channel.
- Cards: 2.14M active credit cards (~12% of adults) but **23M+ debit cards (>1 per capita)** — debit via Stripe works; **FX fee ~3–3.5%** on USD charges. Your Sampath bank-transfer path avoids FX and is the "exact රු 990" option — make it a first-class tile.
- Income: mean household LKR 76,414 (HIES 2019; urban 116,670). Gyms: Power World LKR 8,000/mo; Fitness First ≈ LKR 5,400–6,300/mo; cheapest dietitian consult LKR 750. Local digital subs typically LKR 500–2,000/mo.
- Discount culture is deep (Daraz 11.11 up to 85% off; flash sales the #1 driver). A රු 990 "locked for life" vs රු 3,280 anchor reads as a genuine 70% founder deal — consistent with the market's deal literacy.
- USD/LKR ≈ 329 (Sept 2026); your pricing.ts uses 328 — keep.

---

## 3. Strategy: what we're really selling

1. **The mirror moment.** Joggers already invest effort and self-identify as "healthy." The banner's job is to show the gap they secretly know: *"I run 3km but my plate undoes it."* Loss aversion at the exact place they feel virtuous = highest message-match on earth.
2. **The watch-stop window.** Every jogger ends their run, stops their watch, and opens their phone **at the track**. Place banners at rest/stretch/water points, not mid-track. Banner concept C speaks to this exact second.
3. **24h lock matches jogger psychology.** Nobody pays mid-run at 6:10am. The lock carries the offer home to breakfast, when they'll actually do the 4-minute assessment. Add a "hold my price" WhatsApp/email capture for those who still won't register at the track.
4. **Sri Lankan food, Sri Lankan price.** Everything on the landing is LKR, Sinhala-first, local foods (කොළ කැඳ → කොත්තු), local weather sync — a page that could only exist for them.

---

## 4. Offer architecture

**Tier: "Runner Founder" (දිවිගෙන ආරම්භක) — separate honest pool, capped at 500**

| Element | Value | Why |
|---|---|---|
| Runner price | **රු 990/mo, locked for life** (charge $3.02 = 302¢) | 1.3% of urban household income; ~cost of 2 kottus; under every gym price; "locked for life" mirrors your global founder mechanic |
| Anchor | ~~රු 3,280/mo~~ (standard LK price) | Real anchor already in production — honest |
| Window | 24h from first scan (server-issued) | Urgency that is literally true per person |
| After 24h | Standing runner rate **රු 1,990/mo** (charge $6.06 = 606¢) | Latecomers still convert; price integrity preserved; ladder 990 → 1,990 → 3,280 |
| Cap | First 500 runner accounts get 990-for-life | Honest scarcity counter (reuse scarcity singleton pattern); aligns the story with the 500-registration goal |
| Optional upsell | Runner Lifetime **රු 12,900** (charge $39.33 = 3933¢), 24h window only, 100 seats | Decoy/anchor vs 990 (13-mo breakeven); front-loads cash (~LKR 100k+ if ~10 take it) |
| Payment rails | Card (Stripe USD) **or** Sampath bank transfer — exact රු 990, slip → WhatsApp +94 72 956 7777, grant via cockpit | Bank transfer = no FX fee, exact LKR, trust fallback; promote it as "රු 990 පිටින්ම" |
| Guarantee | Existing 7-day money-back | Removes risk at track-level price point |

**Copy frame (Sinhala):** "දිවීමට ගැලපෙන මිලක් — රු 990. අද ස්කෑන් කළොත් මිල ගැලවෙන්නේ පැය 24ක් විතරයි. පළමු දිවිගෙන 500ට මිල ජීවිත කාලයටම අගුළු කරනවා."

**Implementation guardrails (non-negotiable):**
1. Add `runner` (+ optional `runner_lifetime`) to `CheckoutPlan` in `src/lib/pricing.ts`; extend `amountCentsFor(plan, region)`; add `RUNNER_MONTHLY = { lkr: 990, usd: 3.02 }`. Update `isCheckoutPlan` (stripe.ts), webhook amount gate, `/api/checkout/verify` gate, cockpit `grant_paid`, and `scripts/verify-payments.mjs` **in the same change** (protocol: amount-gated entitlements).
2. **No Stripe coupons/promotion codes** — amount mismatch = webhook rejects (fails closed).
3. Bind the offer **at registration** to the profile (e.g., `runnerOfferUntil` timestamp set = first scan + 24h, max = registration time + 24h) so cookie loss / device switch doesn't kill a legit offer; server re-checks at checkout; one runner price per profile.
4. Honest counters: runner pool counter from DB (like lifetime `initialClaimed`), countdown from server clock.

---

## 5. Funnel math to 500 registrations

Assumptions sourced in §2; flagged estimates are planning values to validate in week 1.

| Stage | Conservative | Base | Optimistic |
|---|---|---|---|
| Cumulative unique track exposure (6 sites, 4 wks) | 12,000 | 18,000 | 24,000 |
| Banner scan rate | 1.5% | 3% | 5% |
| Banner scans | 180 | 540 | 1,200 |
| Activation tables / clubs / marathon QR actions | 150 | 350 | 500 |
| Meta retargeting + WhatsApp referral sessions | 100 | 250 | 400 |
| Landing sessions (≈95% load) | 410 | 1,080 | 2,000 |
| Scan → registration | 30% | 45% | 55% |
| **Registrations** | **~125** | **~490** | **~1,100** |
| Registration → paid (within 24h lock) | 8% | 12% | 18% |
| **Payers** | **~10** | **~60** | **~190** |

Reading: **base case lands at goal if activations + clubs + marathon execute.** Banners alone = ~250 registrations (between conservative and base). If week-1 scan rate < 1.5% or registration rate < 30%, fix creative/landing before scaling spend (kill/scale rules in §12). The optimistic case is real if the promoter tables run all four weekends and the marathon activation lands.

---

## 6. Banner system

### 6.1 Concepts (A/B test two at a time; unique QR per banner)

**Concept A — "The other 23 hours" (lead candidate)**
- සිංහල: **"පැය 1 මෙහෙ. ඉතිරි 23 — ඔබේ පිඟාවෙන්."**
- Sub: "දිවීමට ගැලපෙන AI ආහාර වැඩසටහම — ලංකාවේ ආහාරවලින්ම."
- EN: *Your run is 1 hour. Your plate decides the other 23.*

**Concept B — "Number shock" (verifiable arithmetic)**
- **"කි.මී. 3 = කැලරි 220. චීස් කොත්තු පිඟාක් = කැලරි 850."**
- Sub: "ඔබේ දුව්ම නවත්තන්න එපා — පිඟාව හරි කරගන්න."
- Footnote on landing (not banner): 70kg runner ≈ 1 kcal/kg/km; kottu 850–1,365 kcal/serving.

**Concept C — "Watch-stop moment" (place ONLY at finish/rest benches)**
- **"දුවගෙන ඉවරද? Phone එකේ pace එක බැලුවා නම් — දැන් බලන්න ඔබේ ප්ලේට් එක."**
- EN: *Checked your pace? Now check your plate.*

**Concept D — "Sober walker" (Viharamahadevi/older crowd, evenings)**
- **"ලංකා වැඩිහිටියන් 10න් 1කට දියවැඩියාව. පිඟාව වෙනස් වෙන්නේ අද පටන්."** (1 in 10 adults — IDF 2024. General-nutrition framing only; disclaimer on landing.)

Every banner carries the offer strip: **"SCAN කරන්න → රු 990/මාසය — අද පමණි (පැය 24)"** + phone-scan icon.

### 6.2 Physical spec (world-class OOH compliance)
- Size 6×3 ft (183×91cm) PVC flex, UV inks, eyelets + wind slits (inter-monsoon Oct–Nov).
- Mount at 1.2–1.6m height at **rest/stretch/water/finish zones** — never mid-track.
- QR: **≥ 30×30cm**, pure black on white panel, 4-module quiet zone, ECC Q, vector SVG source. URL `https://platearchitect.com/jog?t=IS1` (≤30 chars; unique code per banner: IS1/IS2, VM1, DW1/DW2, GF1, NW1, BD1, KAN1, KUR1).
- Sinhala headline ≥ 35% of banner height (legible at 10m); dark text on light ground; brand gold accent strip.
- **Reflective vinyl or solar edge-light on 2 pilots** — Colombo joggers run 5:30–6:30am in the dark. Nobody else does this; it's the single cheapest wow-factor.
- Print test: scan each printed banner at 1m/2m/3m with 2 Androids + 1 iPhone before install.
- Cost: LKR 135–165/sqft → 18sqft ≈ **LKR 2,500–2,900/banner incl. eyelets**.

### 6.3 Permissions (do first — enforcement is real)
- ~80,000 illegal banners/cutouts were removed island-wide in the 2024 election cleanup; police removal cost Rs 60M. Never guerrilla-hang.
- Colombo: CMC license required — form TD001 (Traffic Design & Road Safety division) or "Advertisements in Colombo City" via Municipal Commissioner (colombo.mc.gov.lk/application-form.php). Fee schedule is quote-only → get the live rate card week 1.
- Diyatha/Beddagana: UDA consent; Galle Face: SL Port Management (via Ministry of Ports); Nawala: Army-built walkway + MC; Kandy/Kurunegala: respective MCs.
- Fallback if a spot stalls: private fences/shops facing track entrances (owner consent, often free or LKR 2–5k/month) + standees at thambili carts (see §8).

---

## 7. Landing page `/jog` — blueprint (different from main /lk)

**Principle: message-match the banner, then remove every reason to leave.** Sinhala-first (75% prefer mother tongue; 60%+ rarely buy English-only), single CTA, LCP < 2.5s on 4G (53% abandon >3s — NO cinema video here, static optimized hero only, subset Sinhala font preloaded).

1. **Hero:** banner headline repeated verbatim + "දිවිගෙන පිඟාව" badge. Price block: ~~රු 3,280~~ → **රු 990/මාසය, ජීවිත කාලයටම** + **live countdown (server-issued, ends 24h after first scan)** + honest counter "දිවිගෙන ස්ථාන 500න් X ඉතුරු" (from DB).
2. **60-second value teaser:** mini widget — weight/height/goal → instant daily calorie + protein target (free, no signup) → "මේ ඉලක්කය ලබාගන්න සම්පූර්ණ සති 7ක වැඩසටහම" → register. This is the registration engine: give before you ask.
3. **Trust:** "ලංකාවේ ආහාරවලින්ම — කොළ කැඳේ සිට කොත්තු දක්වා"; 27-පරීක්ෂණ audit chips; payment logos (Stripe/Sampath); 7-day money-back; weather-sync line localized ("කොළඹ වැස්සට වැඩසටහනත් වෙනස් වෙනවා").
4. **How it works (runner-specific 3 steps):** 4-min assessment → AI builds runner macros (NASM math) → 27-gate audit → today's plate. Pre-tag profiles from /jog (source=jogger, activity level defaults high) so assessment feels made-for-them.
5. **Payment section:** two tiles — Card (Stripe, "US$3.02 ≈ රු 990 + බැංකු ගාස්තුවෙන් තොරව බැංකු මාරුවෙන් රු 990 පිටින්ම") and **Bank transfer** (Sampath/Geniuzlab/111714004889, Ref=email, slip→WhatsApp). Countdown repeats here.
6. **Rescue row:** "දැන් වෙලාවක් නැද්ද? WhatsApp කරන්න — මිල ගැලවෙන්න උදව් කරන්නම්" → wa.me/94729567777 prefilled. Captures would-be churn into the human channel.
7. FAQ (4 items from /lk, adapted) + medical disclaimer footer + Meta Pixel + GA4 + server events.
8. **Routing/tech:** `/jog?t=X` sets HMAC cookie `pa_jog` {exp, track} on first hit (ignore if exists — lock persists from FIRST scan); on registration write `runnerOfferUntil` to profile; ensure geo middleware never redirects `/jog` (queries aren't redirected today; add explicit pass-through). Post-expiry page state: 990 → 1,990 standing rate, countdown gone (honest).
9. PWA add-to-home prompt after plan generation (retention for payers).

---

## 8. Ground game (this is what actually makes 500)

1. **Activation tables — 4 weekends, 5:45–8:00am** at Independence Square + Diyatha (rotate Galle Face/Viharamahadevi): table + standee + **free thambili** (runner-branded sleeve with QR) + 2 promoters (LKR 3,000/morning each) with the /jog page open on phones. 60–90 second assisted registrations: 30–60/tables/morning → **250–400 registrations**. Promoters also walk through payment: card checkout or bank-slip photo via WhatsApp on the spot.
2. **Run-club partnerships:** CNR (Thu 7:15pm, Independence Sq), CCR (Sun 5:30am), 6ish (Fri, Galle Face), Endurance Lab (Sat), Run for Coffee (Galle). Offer: **free Lifetime for organizers** (grant via cockpit) + Runner price for members + 2-min pitch before a run + QR card stack handout. One Thursday CNR announcement alone reaches ~100–300 runners. Budget LKR 25k for club support/sponsorship of one run (water + QR bib cards).
3. **Colombo Marathon, Sun 4 Oct:** expo/finish-line QR cards + crew outreach (6,500+ runners). No unauthorized flyering inside the venue — partner or stand on public perimeter.
4. **Thambili-cart partners:** waterproof QR stickers on the 5–10 king-coconut carts at track gates (joggers' first stop). Commission LKR 100/verified signup (unique cart codes t=TH1..TH10, credited from event log). Zero-permission, recurring daily impressions.
5. **Corporate/office clusters near tracks** (Battaramulla/Colombo 7): HR WhatsApp blast template with the runner link (bank/office parkrun culture). Optional week 3+.

## 9. Digital amplification (small budget, surgical)

- **Meta retargeting (LKR 90k ≈ $275 over 4 wks):** pixel on /jog; retarget scanners-who-didn't-register with the 990+countdown creative (Sinhala); 5km geo-radius prospecting around the 6 tracks, interests: running/fitness/Strava; lookalike after 100 payers. FB reaches 64.8% of LK internet users — it's the only paid channel that matters here.
- **WhatsApp referral loop:** every registrant's dashboard shows "ඔබේ දිවීමේ යහළුවටත් රු 990 දෙන්න" share link (personal code, both sides keep the lock). Target viral k≈0.3 → +100–150 registrations.
- **Daily ops:** post-run WhatsApp broadcast to registrants who haven't paid ("ඔබේ මිල ගැලවෙන්න පැය Xයි" — opt-in only).

## 10. Budget & unit economics (base case)

| Line | LKR |
|---|---|
| 8 banners printed (6 CMB + Kandy + Kurunegala), 2 reflective pilots | 24,000 |
| Permissions/licenses (CMC/UDA — TBD, quote week 1) | 60,000 |
| Mounting hardware + install labor | 15,000 |
| Activation tables: 8 promoter-mornings + 300 thambili + standees | 76,000 |
| Run-club sponsorship + QR cards/flyers (1,000) | 40,000 |
| Meta ads (4 wks) | 90,000 |
| Marathon activation | 20,000 |
| Contingency 20% | 65,000 |
| **Total** | **≈ 390,000 (~$1,190)** |

Returns (base): ~490 registrations, ~60 payers month 1 → රු 59k MRR-tracked + ~6 lifetime takers (රු 77k) ≈ **රු 136k month-1 cash**; locked-for-life LTV/payer ≈ රු 6–9k → campaign payback ≈ month 4–6. **Levers to beat this:** promoter-assisted payment at the table (highest-intent moment), club bulk deals (one club = 20–50 payers at once), lifetime upsell copy at checkout, and the 500-person list monetizing future modules. Kill rules protect the downside (§12).

## 11. Calendar (launch before the Oct–Nov inter-monsoon)

| Week | Dates | Actions |
|---|---|---|
| Build | Sep 15–21 | pricing.ts runner variant + gates (§4); /jog page + cookie + counter; events + pixel; banners A/B artwork; CMC/UDA applications submitted; club outreach starts |
| Prep | Sep 22–26 | Print + test-scan; install IS1/IS2 + DW1 pilot (soft launch Sat Sep 27); GA4/pixel live; promoter hired + scripted (Sinhala) |
| Launch | Sep 29–Oct 5 | All 8 banners live; activation Sat Oct 3; **Marathon Oct 4**; Meta retargeting on |
| Scale | Oct 6–19 | Kill/scale banners by scan rate; clubs CNR/CCR/6ish pitched; WhatsApp referral live; thambili stickers up |
| Close | Oct 20–31 | "Runner 500" closing push (honest counter as deadline); Kandy/Kurunegala add if floor at risk; win-back email to unpaid registrants |
| Review | Nov 1–2 | Full funnel retro → decide city #2 / permanent installation |

## 12. KPI dashboard & kill/scale rules

Track per banner code + aggregate, daily: scans, landing views, registrations, assessments, checkouts, payments (bank+card). Reuse event log table + admin cockpit view.

- Scan rate < 1.5% after 7 days on a banner → swap headline concept or move 50m to rest zone.
- Registration rate < 30% → landing problem: check LCP < 2.5s, calorie-teaser works, Sinhala renders (font!).
- Paid conversion < 8% → offer/payment friction: test bank-transfer-first tile ordering; countdown visibility at paywall.
- CAC/payer > රු 7,000 → stop Meta prospecting, keep retargeting only.
- Week-2 checkpoint: < 150 registrations → activate corporate channel + second promoter shift.

## 13. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Permission denied/delayed | Private-fence + standee fallbacks; thambili stickers need no permission; start CMC process week 1 |
| Rain (inter-monsoon) | UV inks, wind slits, mount angle; campaign ends Oct 31 |
| 5:30am darkness kills scans | Reflective/solar-lit pilot banners; evening peak equally promoted |
| Banner removal/fines | Only licensed installs; never on state property without approval |
| Price leakage (screenshots of රු 990 beyond tracks) | It's profile-gated server-side; decision: honor the story publicly ("runner offer") — leak becomes free marketing; cap 500 protects integrity |
| FX fee friction on cards | Bank-transfer tile promoted as exact-රු 990 path |
| Health-claim overreach | Only cited stats (IDF 10.2%, STEPS 29.3%); general-nutrition framing; disclaimer everywhere |
| Stripe coupon trap | Forbidden — new plan variant only (§4) |

## 14. Next actions (build list)

1. `pricing.ts`: `runner` (+`runner_lifetime`) plans; sync `amountCentsFor`, `isCheckoutPlan`, webhook gate, `/api/checkout/verify`, cockpit grant, `verify-payments.mjs`.
2. `/jog` route + `pa_jog` HMAC cookie + `runnerOfferUntil` profile binding + honest runner counter + post-expiry 1,990 state.
3. Events + GA4 + Meta Pixel + per-track `t=` codes; daily funnel view in cockpit.
4. Banner artwork A (23-hours) vs B (kottu math) + C for benches; print + scan-test; CMC/UDA filings.
5. Promoter script (Sinhala) + club pitch deck (1 page) + WhatsApp templates.
6. Add `scripts/audit-jog.mjs` (offer window, gates, counter honesty, geo pass-through) to `run-all-audits.mjs`; full harness green before launch deploy.

---

## 15. Source index (key)

- QR benchmarks: linkbreakers.com/help/article/qr-code-scan-rate-benchmarks-by-industry · QR size: qrcode.com/en/howto/cell.html, qrtiger.com/blog/qr-code-size-guide · Load time: business.google.com think/mobile-page-speed-new-industry-benchmarks · Countdown: fibr.ai/ab-testing/ab-testing-examples (Obvi +25.17%) · Scarcity meta-analysis: sciencedirect.com/science/article/pii/S0022435922000434 · Bilingual: motaword.com, motionpoint.com
- Locations/clubs: colombonightrun.com/events · colombomarathon.com · colombo.mc.gov.lk/application-form.php (TD001) · dailymirror.lk Galle Face feature · World Bank Metro Colombo annexes (Viharamahadevi 500+/day proxy) · kurunegalaps.dolgnwp.lk jogging track map
- SL digital/payments: datareportal.com/reports/digital-2026-sri-lanka · cbsl.gov.lk Payments Bulletin 4Q2025 · economynext.com (2.14M active credit cards) · lirneasia.net Digital Platforms WP2023_01 · payhere.lk · HIES via statistics.gov.lk
- Health: cdn.who.int STEPS 2015 SL fact sheet · diabetesatlas.org/data-by-location/country/sri-lanka (10.2%) · PMC9936281 (SLHAS prediabetes 30.5%) · srilankancalorie.com / induwara.lk (kottu 850, fried rice 933) · kcal/km ≈ 1.036 (rundida.com)
- Print costs: daraz.lk/tag/flex-banners (~LKR 135/sqft), mgprinters.lk, anim8.lk
