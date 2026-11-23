// ─────────────────────────────────────────────────────────────
// PRICING ARCHITECTURE — single source of truth for every price,
// anchor, scarcity pool and value-math line shown anywhere in the
// funnel (landing, paywall, checkout, Stripe, emails).
//
// ⚠️ KEEP DEPENDENCY-FREE: the test sandbox (tests/helpers/*.mjs)
// copies this file into .tmp-tests with only intra-pricing imports
// rewritten. Any './x' import here breaks npm test.
//
// STRATEGY (why these numbers):
//  · $10/mo tier is charged & displayed as $9.99 (charm pricing;
//    reads "nine" to the brain, ~20% uplift in conversion studies).
//  · Anchor: a human registered dietitian averages $90–150/hour.
//    $29/mo is the "unmanaged" list anchor so the founder price
//    reads as a 66% permanent discount, locked for life.
//  · One-time LIFETIME FOUNDER $299 (list $999): converts the
//    fence-sitters who hate subscriptions. Value math: monthly
//    costs $119.88/yr → lifetime breaks even in 2.5 years, then
//    is free forever. Only 100 seats — true scarcity, highest
//    tier of exclusivity ("Founding Architect").
// ─────────────────────────────────────────────────────────────

export const MONTHLY = {
  /** charged & displayed (charm pricing for the $10 tier) */
  founder: 9.99,
  /** anchor list price (66% above founder) */
  list: 29,
  discountPct: 65,
  founderSpots: 500,
  perDay: '$0.33', // 9.99 / 30 — "less than a bus fare a day"
  annualized: 119.88, // 9.99 × 12 — used in lifetime value math
} as const;

export const LIFETIME = {
  price: 299,
  list: 999,
  seats: 100,
  /** honest counters since 2026-09-18 — real claims only, never seeded */
  initialClaimed: 0,
  breakevenYears: 2.5, // 119.88 × 2.5 ≈ $299.7
} as const;

export const formatUsd = (n: number): string =>
  Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;

/** Total a monthly subscriber pays after N years — powers the value math line. */
export const monthlyCostOverYears = (years: number): number =>
  Math.round(MONTHLY.founder * 12 * years);

// ── REGIONAL DISPLAY — Sri Lanka (beachhead market) ─────────────
// ONE global price, two currencies: LK shows the exact same amounts
// as the English site, converted at a fixed published rate. Stripe
// cannot charge LKR cross-border → display LKR, charge the same USD.
export const LKR_PER_USD = 328;

export const LK_MONTHLY = { lkr: 3280, usd: 9.99, listLkr: 9520 } as const;
export const LK_LIFETIME = { lkr: 98150, usd: 299, listLkr: 327900 } as const;

// ── CHAMPION ANNUAL (2026-11 launch upgrade) ─────────────────────
// One yearly charge instead of twelve monthly ones. Honest anchors
// ONLY: the list anchor is the real monthly founder price × 12 and
// the savings % is computed from those two numbers (34%), never a
// fabricated multiplier. Badge copy = "most popular / recommended".
export const ANNUAL = {
  /** charged in USD cents via amountCentsFor → 7900 */
  usd: 79,
  lkr: 25_900,
  /** honest list anchor = the monthly founder price annualized */
  listLkr: LK_MONTHLY.lkr * 12, // රු 39,360
  listUsd: Math.round(MONTHLY.founder * 12), // $119.88 → display via formatUsd
  /** 25,900 / 12 — the "per month" reading of the annual plan */
  perMonthLkr: 2_158,
  perMonthUsd: '$6.58',
  /** (1 − 25900/(3280×12)) ≈ 34% — the honest number */
  savingsPct: 34,
} as const;

// ── RUNNER LAUNCH (jogging-track QR campaign — see docs/JOGGER_CAMPAIGN_PLAN.md) ──
// රු 990/mo locked for life, first 500 track scanners only, held for
// 24h per scan via the signed pa_jog cookie. Same amount is charged in
// every region; the anchor is the real LK standard price. The pool cap
// (500) is enforced at checkout by counting real paid runner payments —
// never inflate this counter artificially.
export const RUNNER = {
  lkr: 990,
  usd: 3.02, // 990 / LKR_PER_USD
  listLkr: LK_MONTHLY.lkr,
  spots: 500,
  /** banner campaign window (honest late rate after the 24h lock lapses) */
  lateLkr: 1990,
  lateUsd: 6.06,
} as const;

// ── 48-HOUR LAUNCH FLASH (2026-09-18 → 2026-09-20) ──────────────
// LKR 14,900 lifetime for the first 500 — one global charge derived from
// the published රු328/USD rate (14,900/328 = 45.43 → 4,543¢). Anchored
// against the REAL $299/රු98,150 lifetime price; reverts automatically
// when LAUNCH_ENDS_AT passes (checkout fails closed — never a fake timer).
// Seat cap counts REAL paid 4543¢ Payment rows (runner-campaign pattern).
export const LAUNCH = {
  lkr: 14_900,
  usd: 45.43,
  spots: 500,
  days: 15, // founder flash duration (2026-11-16: owner extended 48h → 15 days)
} as const;

/** Server-authoritative deadline (LAUNCH_ENDS_AT wrangler var, ISO). Invalid/absent → inactive. */
export function launchEndsAt(): number | null {
  const raw = process.env.LAUNCH_ENDS_AT;
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : null;
}

/** AUDIT 2026-11 (P1-9): configurable campaign START (LAUNCH_STARTS_AT var,
 *  ISO). Invalid/absent → null (= already started). Both boundaries are
 *  merged with the cockpit ScarcityState overrides in scarcity.ts and gate
 *  DISPLAY and CHECKOUT from the same source. */
export function launchStartsAt(): number | null {
  const raw = process.env.LAUNCH_STARTS_AT;
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : null;
}

/** Human-readable stamp in the campaign market timezone (Asia/Colombo). */
export function colomboStamp(ms: number): string {
  return `${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms))} (Asia/Colombo)`;
}

export type Region = 'global' | 'lk';

export function regionForCountry(country?: string | null): Region {
  return country === 'Sri Lanka' ? 'lk' : 'global';
}

export const formatLkr = (n: number): string => `රු ${n.toLocaleString('en-US')}`;

/** Charged amount in cents for a plan in a region (single source of truth).
 *  Annual charges the SAME 7900¢ in every region (monthly/lifetime style:
 *  LKR is display-only). Webhook + checkout/verify read this — update any
 *  price together with this function. */
export function amountCentsFor(plan: CheckoutPlan, region: Region = 'global'): number {
  if (plan === 'launch') return Math.round(LAUNCH.usd * 100);
  if (plan === 'runner') return Math.round(RUNNER.usd * 100);
  if (plan === 'annual') return Math.round(ANNUAL.usd * 100);
  if (region === 'lk') return plan === 'lifetime' ? Math.round(LK_LIFETIME.usd * 100) : Math.round(LK_MONTHLY.usd * 100);
  return plan === 'lifetime' ? LIFETIME.price * 100 : Math.round(MONTHLY.founder * 100);
}

export type CheckoutPlan = 'monthly' | 'annual' | 'lifetime' | 'runner' | 'launch';

export interface OfferCopy {
  id: CheckoutPlan;
  name: string;
  badge: string;
  price: number;          // charged USD amount
  priceLabel: string;     // displayed price (region currency)
  anchor: string;         // displayed list-price anchor
  cadence: string;
  subline: string;
  perks: string[];
  valueLine?: string;     // lifetime value math (region currency)
  chargeNote?: string;    // LK: "charged in USD ≈ ..." honesty line
  discountPct?: number;
}

export const OFFERS: Record<CheckoutPlan, OfferCopy> = {
  monthly: {
    id: 'monthly',
    name: 'Founder Membership',
    badge: 'LOCKED FOR LIFE',
    price: MONTHLY.founder,
    priceLabel: formatUsd(MONTHLY.founder),
    anchor: formatUsd(MONTHLY.list),
    cadence: '/month',
    subline: 'First 500 members — the price never rises on you',
    perks: [
      'Full 7-day AI-architected meal plan',
      '29-point accuracy & signal audit on every plan',
      'Live weather-synced daily food picks',
      'NASM/WHO-standard macro engine',
      'Cancel anytime · 30-day money-back',
    ],
    discountPct: MONTHLY.discountPct,
  },
  lifetime: {
    id: 'lifetime',
    name: 'Lifetime Founder',
    badge: 'ONE-TIME · 100 SEATS',
    price: LIFETIME.price,
    priceLabel: formatUsd(LIFETIME.price),
    anchor: formatUsd(LIFETIME.list),
    cadence: 'once · never pay again',
    subline: 'Pay once, own it forever — every future module included',
    perks: [
      'Everything in Founder Membership — forever',
      'ALL future modules free (adaptive engine, sport protocols, illness support)',
      'Founding Architect badge on your profile',
      'Priority AI queue & new-cuisine access',
      'One payment · zero renewals · 30-day money-back',
    ],
    valueLine: `US$${monthlyCostOverYears(5)} over 5 years`,
    discountPct: 70,
  },
  runner: {
    id: 'runner',
    name: 'Runner Founder',
    badge: 'TRACK OFFER · 24H LOCK',
    price: RUNNER.usd,
    priceLabel: formatUsd(RUNNER.usd),
    anchor: formatUsd(MONTHLY.founder),
    cadence: '/month',
    subline: 'Jogging-track launch price — first 500 runners, locked for life',
    perks: [
      'Full 7-day AI-architected meal plan',
      '29-point accuracy & signal audit on every plan',
      'Live weather-synced daily food picks',
      'NASM/WHO-standard macro engine',
      'Cancel anytime · 30-day money-back',
    ],
    discountPct: 70,
  },
  annual: {
    id: 'annual',
    name: 'Champion Annual',
    badge: 'RECOMMENDED · MOST POPULAR',
    price: ANNUAL.usd,
    priceLabel: formatUsd(ANNUAL.usd),
    anchor: formatUsd(Number((MONTHLY.founder * 12).toFixed(2))),
    cadence: '/year',
    subline: `One yearly payment — works out to ${ANNUAL.perMonthUsd}/mo, ${ANNUAL.savingsPct}% under the monthly founder price`,
    perks: [
      'Everything in Founder Membership — 12 months',
      `Effective ${ANNUAL.perMonthUsd}/month vs ${formatUsd(MONTHLY.founder)} monthly`,
      `29-point accuracy & signal audit on every plan`,
      'Live weather-synced daily food picks · daily coach',
      'Cancel anytime · 30-day money-back',
    ],
    valueLine: `monthly billed monthly = ${formatUsd(Number((MONTHLY.founder * 12).toFixed(2)))}/yr`,
    discountPct: ANNUAL.savingsPct,
  },
  launch: {
    id: 'launch',
    name: 'Launch Lifetime',
    badge: '15-DAY FOUNDER FLASH · FIRST 500',
    price: LAUNCH.usd,
    priceLabel: formatUsd(LAUNCH.usd),
    anchor: formatUsd(LIFETIME.price),
    cadence: 'once · never pay again',
    subline: `15-day founder flash: full Lifetime access for the first 500 — then the price returns to ${formatUsd(LIFETIME.price)}`,
    perks: [
      'Everything in Founder Membership — forever',
      'ALL future modules free (adaptive engine, sport protocols, illness support)',
      'Founding Architect badge on your profile',
      'Priority AI queue & new-cuisine access',
      'One payment · zero renewals · 30-day money-back',
    ],
    valueLine: `list ${formatUsd(LIFETIME.list)} · returns to ${formatUsd(LIFETIME.price)} after 15 days`,
    discountPct: 85,
  },
};

/** Sri Lanka offers — LKR display, regional USD charge, Sinhala-first copy. */
export const LK_OFFERS: Record<CheckoutPlan, OfferCopy> = {
  monthly: {
    id: 'monthly',
    name: 'ආරම්භක සාමාජිකත්වය',
    badge: 'මිල ජීවිත කාලයටම අගුළු කර ඇත',
    price: LK_MONTHLY.usd,
    priceLabel: formatLkr(LK_MONTHLY.lkr),
    anchor: formatLkr(LK_MONTHLY.listLkr),
    cadence: '/මාසය',
    subline: 'පළමු සාමාජිකයින් 500 — ඔබේ මිල කිසිදා වැඩි නොවේ',
    perks: [
      'දින 7ක සම්පූර්ණ AI ආහාර වැඩසටහන',
      'සෑම වැඩසටහනකම පරීක්ෂණ 29ක විභාගය',
      'ඔබේ නගරයේ කාලගුණයට සමමුහුර්ත ආහාර',
      'NASM/WHO ප්‍රමිතියේ කැලරි ගණනය',
      'ඕනෑම වෙලාවක අත්හැරිය හැක · දින 30ක මුදල් ආපසු',
    ],
    discountPct: 65,
  },
  lifetime: {
    id: 'lifetime',
    name: 'ජීවිත කාලික සාමාජිකත්වය',
    badge: 'එක් වරක් · ස්ථාන 100',
    price: LK_LIFETIME.usd,
    priceLabel: formatLkr(LK_LIFETIME.lkr),
    anchor: formatLkr(LK_LIFETIME.listLkr),
    cadence: 'එක් වරක් · නැවත ගෙවීමක් නැත',
    subline: 'එක ගෙවීමක් — සදාකාලිකවම, අනාගත සියලු අංග ඇතුළත්ව',
    perks: [
      'ආරම්භක සාමාජිකත්වයේ සියල්ල — සදාකාලිකව',
      'අනාගත සියලු මොඩියුල නොමිලේ',
      'ඔබේ පැතිකඩේ Founding Architect ලාංඡනය',
      'ප්‍රමුඛ AI පෝලිම',
      'එක් ගෙවීමක් · දින 30ක මුදල් ආපසු',
    ],
    valueLine: `${formatLkr(LK_MONTHLY.lkr * 12 * 5)} — අවුරුදු 5කට`,
    discountPct: 70,
  },
  runner: {
    id: 'runner',
    name: 'දිවිගෙන ආරම්භක මිල',
    badge: 'දිවීමේ පථ විශේෂය · පැය 24',
    price: RUNNER.usd,
    priceLabel: formatLkr(RUNNER.lkr),
    anchor: formatLkr(RUNNER.listLkr),
    cadence: '/මාසය',
    subline: 'පළමු දිවිගෙන 500ට — මිල ජීවිත කාලයටම අගුළු කර ඇත',
    perks: [
      'දින 7ක සම්පූර්ණ AI ආහාර වැඩසටහන',
      'සෑම වැඩසටහනකම පරීක්ෂණ 29ක විභාගය',
      'ඔබේ නගරයේ කාලගුණයට සමමුහුර්ත ආහාර',
      'දිවීමට ගැලපෙන NASM/WHO කැලරි ගණනය',
      'ඕනෑම වෙලාවක අත්හැරිය හැක · දින 30ක මුදල් ආපසු',
    ],
    discountPct: 70,
  },
  annual: {
    id: 'annual',
    name: 'චැම්පියන් වාර්ෂික',
    badge: 'වඩාත්ම ජනප්‍රියයි · නිර්දේශිතයි',
    price: ANNUAL.usd,
    priceLabel: formatLkr(ANNUAL.lkr),
    anchor: formatLkr(ANNUAL.listLkr),
    cadence: '/වසරකට',
    subline: `අවුරුදු 1ක් එක් වරක් — මාසිකව රු ${ANNUAL.perMonthLkr.toLocaleString('en-US')} වැනි · මාසික මිලට වඩා ${ANNUAL.savingsPct}% අඩුයි`,
    perks: [
      'ආරම්භක සාමාජිකත්වයේ සියල්ල — අවුරුදු 12කට',
      `සැබෑ මාසික වටිනාකම රු ${ANNUAL.perMonthLkr.toLocaleString('en-US')} (මාසික සාමාජිකත්වය රු ${LK_MONTHLY.lkr.toLocaleString('en-US')})`,
      'සෑම වැඩසටහනකම පරීක්ෂණ 29ක විභාගය',
      'ඔබේ නගරයේ කාලගුණයට සමමුහුර්ත ආහාර · දෛනික ජීව ලුහුබැඳීම (Daily Bio-Tracking)',
      'ඕනෑම වෙලාවක අත්හැරිය හැක · දින 30ක මුදල් ආපසු',
    ],
    valueLine: `${formatLkr(ANNUAL.listLkr)} — මාසිකව ගෙවුවොත් අවුරුද්දකට`,
    discountPct: ANNUAL.savingsPct,
  },
  launch: {
    id: 'launch',
    name: 'ජීවිත කාලික සාමාජිකත්වය',
    badge: 'දින 15 · පළමු 500',
    price: LAUNCH.usd,
    priceLabel: formatLkr(LAUNCH.lkr),
    anchor: formatLkr(LK_LIFETIME.lkr),
    cadence: 'එක් වරක් · නැවත ගෙවීමක් නැත',
    subline: 'පළමු 500ට — දින 15ක් ඇතුළත',
    perks: [
      'ආරම්භක සාමාජිකත්වයේ සියල්ල — සදාකාලිකව',
      'අනාගත සියලු මොඩියුල නොමිලේ',
      'ඔබේ පැතිකඩේ Founding Architect ලාංඡනය',
      'ප්‍රමුඛ AI පෝලිම',
      'එක් ගෙවීමක් · දින 30ක මුදල් ආපසු',
    ],
    valueLine: formatLkr(LK_LIFETIME.lkr),
    discountPct: 85,
  },
};

/** Region-aware offers (LKR labels + regional USD charge for LK profiles). */
export function offersForCountry(country?: string | null): Record<CheckoutPlan, OfferCopy> {
  return regionForCountry(country) === 'lk' ? LK_OFFERS : OFFERS;
}
