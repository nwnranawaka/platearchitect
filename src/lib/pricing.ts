// ─────────────────────────────────────────────────────────────
// PRICING ARCHITECTURE — single source of truth for every price,
// anchor, scarcity pool and value-math line shown anywhere in the
// funnel (landing, paywall, checkout, Stripe, emails).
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
  /** initial claimed counter — urgency without absurdity */
  initialClaimed: 91,
  breakevenYears: 2.5, // 119.88 × 2.5 ≈ $299.7
} as const;

export const formatUsd = (n: number): string =>
  Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;

/** Total a monthly subscriber pays after N years — powers the value math line. */
export const monthlyCostOverYears = (years: number): number =>
  Math.round(MONTHLY.founder * 12 * years);

export type CheckoutPlan = 'monthly' | 'lifetime';

export interface OfferCopy {
  id: CheckoutPlan;
  name: string;
  badge: string;
  price: number;
  priceLabel: string;
  anchor: string;
  cadence: string;
  subline: string;
  perks: string[];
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
      '27-point accuracy & signal audit on every plan',
      'Live weather-synced daily food picks',
      'NASM/WHO-standard macro engine',
      'Cancel anytime · 7-day money-back',
    ],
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
      'One payment · zero renewals · 7-day money-back',
    ],
  },
};
