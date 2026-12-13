// ─────────────────────────────────────────────────────────────
// PRICING — single offer config, single source of truth for every
// price shown or charged (landing, paywall, checkout, Stripe,
// webhook amount gate, receipt email).
//
// Currency: LKR. Display price === charged price, always.
// Stripe amounts are LKR minor units (Rs 1 = 100 minor units).
//
// ⚠️ KEEP DEPENDENCY-FREE: the test sandbox copies this file with
// only intra-pricing imports rewritten. No imports here, ever.
// ─────────────────────────────────────────────────────────────

export type CheckoutPlan = 'annual' | 'monthly' | 'lifetime' | 'runner';
/** Plans a customer can pick in the paywall (runner is legacy-only). */
export type PublicPlan = 'annual' | 'monthly' | 'lifetime';

export const GUARANTEE_COPY =
  '30-day money-back guarantee from activation: if PlateArchitect is not right for you within 30 days of activation, message us on WhatsApp or reply to your receipt email for a full refund.';

export const OFFER = {
  campaignName: 'Founder Year-End Special',
  currency: 'LKR',
  /** Stripe currency code (lowercase, as Stripe expects). */
  stripeCurrency: 'lkr',
  /** Founder Annual enrolment closes at this instant. */
  endsAt: '2026-12-31T23:59:00+05:30',
  endsAtLabel: '31 Dec 2026, 23:59 Colombo time',
  guaranteeDays: 30,
  guaranteeCopy: GUARANTEE_COPY,
  plans: {
    annual: {
      id: 'annual',
      name: 'Founder Annual',
      productName: 'PlateArchitect — Founder Annual',
      lkr: 14_900,
      standardLkr: 51_800,
      amountMinor: 1_490_000,
      interval: 'year',
      cadence: '/year',
      priceLabel: 'Rs 14,900',
      renewalCopy:
        'Renews at Rs 14,900/year. Your Founder Annual price stays locked at Rs 14,900 for as long as your subscription stays continuously active. Cancel anytime before renewal to stop the next charge.',
    },
    lifetime: {
      id: 'lifetime',
      name: 'Lifetime',
      productName: 'PlateArchitect — Lifetime',
      lkr: 68_705,
      standardLkr: 68_705,
      amountMinor: 6_870_500,
      interval: null,
      cadence: 'once',
      priceLabel: 'Rs 68,705',
      renewalCopy: 'One payment of Rs 68,705. No renewals, ever — lifetime access.',
    },
    monthly: {
      id: 'monthly',
      name: 'Monthly',
      productName: 'PlateArchitect — Monthly',
      lkr: 3_280,
      standardLkr: 3_280,
      amountMinor: 328_000,
      interval: 'month',
      cadence: '/month',
      priceLabel: 'Rs 3,280',
      renewalCopy:
        'Renews at Rs 3,280/month until cancelled. Cancel anytime before renewal to stop the next charge.',
    },
    // Legacy jogging-track offer. Not sold in the paywall; kept so
    // existing runner subscriptions and the jog gate keep resolving.
    runner: {
      id: 'runner',
      name: 'Runner (legacy)',
      productName: 'PlateArchitect — Runner',
      lkr: 990,
      standardLkr: 3_280,
      amountMinor: 99_000,
      interval: 'month',
      cadence: '/month',
      priceLabel: 'Rs 990',
      renewalCopy:
        'Renews at Rs 990/month until cancelled. Cancel anytime before renewal to stop the next charge.',
    },
  },
} as const;

export function isPublicPlan(v: unknown): v is PublicPlan {
  return v === 'annual' || v === 'monthly' || v === 'lifetime';
}

/** Charged amount in Stripe minor units (LKR). THE amount gate value. */
export function amountMinorFor(plan: CheckoutPlan): number {
  return OFFER.plans[plan].amountMinor;
}

/**
 * Legacy alias: older callers / DB column are named "cents", but the
 * value is LKR minor units. Region argument is accepted and ignored —
 * display === charge in every region.
 */
export function amountCentsFor(plan: CheckoutPlan, _region?: Region): number {
  return amountMinorFor(plan);
}

/** Entitlement period end for a paid plan (null = lifetime, no end). */
export function currentPeriodEndFor(plan: CheckoutPlan, from: Date = new Date()): Date | null {
  if (plan === 'lifetime') return null;
  const end = new Date(from);
  if (plan === 'annual') end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end;
}

export function guaranteeEndsAtFor(from: Date = new Date()): Date {
  return new Date(from.getTime() + OFFER.guaranteeDays * 24 * 60 * 60 * 1000);
}

/**
 * Stable bank-transfer reference for a profile: PA-2026-XXXXXX.
 * Deterministic (FNV-1a over the profile id) so the paywall, the
 * WhatsApp slip message and admin reconciliation all show the same
 * reference for the same person, every visit.
 */
export function bankReferenceFor(profileId: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < profileId.length; i++) {
    h ^= profileId.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const suffix = h.toString(36).toUpperCase().padStart(6, '0').slice(-6);
  return `PA-2026-${suffix}`;
}

// ── Compatibility exports (corrected LKR values) ────────────────
export const ANNUAL = {
  lkr: OFFER.plans.annual.lkr,
  standardLkr: OFFER.plans.annual.standardLkr,
  listLkr: OFFER.plans.annual.standardLkr,
  saveLkr: OFFER.plans.annual.standardLkr - OFFER.plans.annual.lkr,
  perMonthLkr: 1_242,
  perDayLkr: 41,
  discountPct: 71,
  amountMinor: OFFER.plans.annual.amountMinor,
} as const;

export const MONTHLY = {
  founder: OFFER.plans.monthly.lkr,
  price: OFFER.plans.monthly.lkr,
  lkr: OFFER.plans.monthly.lkr,
  list: OFFER.plans.monthly.standardLkr,
  discountPct: 0,
  perDay: 'Rs 109',
  annualized: OFFER.plans.monthly.lkr * 12,
  amountMinor: OFFER.plans.monthly.amountMinor,
} as const;

export const LIFETIME = {
  price: OFFER.plans.lifetime.lkr,
  lkr: OFFER.plans.lifetime.lkr,
  list: OFFER.plans.lifetime.standardLkr,
  amountMinor: OFFER.plans.lifetime.amountMinor,
} as const;

export const LK_ANNUAL = { lkr: ANNUAL.lkr, listLkr: ANNUAL.listLkr } as const;
export const LK_MONTHLY = { lkr: MONTHLY.lkr, listLkr: MONTHLY.list } as const;
export const LK_LIFETIME = { lkr: LIFETIME.lkr, listLkr: LIFETIME.list } as const;

export const RUNNER = {
  lkr: OFFER.plans.runner.lkr,
  listLkr: OFFER.plans.runner.standardLkr,
  /** legacy pool cap, enforced at checkout by counting paid runner rows */
  spots: 500,
  lateLkr: 1_990,
  amountMinor: OFFER.plans.runner.amountMinor,
} as const;

export type Region = 'global' | 'lk';

export function regionForCountry(country?: string | null): Region {
  return country === 'Sri Lanka' ? 'lk' : 'global';
}

export const formatLkr = (n: number): string => `Rs ${n.toLocaleString('en-US')}`;

/** Total a monthly subscriber pays after N years (value-math line). */
export const monthlyCostOverYears = (years: number): number => MONTHLY.lkr * 12 * years;

/** Human-readable stamp in the campaign market timezone (Asia/Colombo). */
export function colomboStamp(ms: number): string {
  return `${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms))} (Asia/Colombo)`;
}

// ── Offer copy (paywall / receipt / Stripe product text) ────────
export interface OfferCopy {
  id: CheckoutPlan;
  name: string;
  badge: string;
  /** charged amount in LKR (display === charge) */
  price: number;
  priceLabel: string;
  /** standard-price anchor label, '' when there is no anchor */
  anchor: string;
  cadence: string;
  subline: string;
  perks: string[];
  renewalNote: string;
  guaranteeNote: string;
  valueLine?: string;
  discountPct?: number;
}

const PERKS = [
  'Full 7-day AI-architected meal plan',
  'Safety & accuracy audit on every plan',
  'Live weather-synced daily food picks',
  'Macro engine built on WHO/NASM standards',
];

function offerCopy(plan: CheckoutPlan, extra: Partial<OfferCopy>): OfferCopy {
  const p = OFFER.plans[plan];
  return {
    id: plan,
    name: p.name,
    badge: '',
    price: p.lkr,
    priceLabel: p.priceLabel,
    anchor: p.standardLkr > p.lkr ? formatLkr(p.standardLkr) : '',
    cadence: p.cadence,
    subline: '',
    perks: [...PERKS, '30-day money-back guarantee from activation'],
    renewalNote: p.renewalCopy,
    guaranteeNote: GUARANTEE_COPY,
    ...extra,
  };
}

export const OFFERS: Record<CheckoutPlan, OfferCopy> = {
  annual: offerCopy('annual', {
    badge: 'FOUNDER YEAR-END SPECIAL · 71% OFF',
    subline: `Standard ${formatLkr(ANNUAL.standardLkr)}/year — Founder Annual is ${formatLkr(ANNUAL.lkr)}/year until ${OFFER.endsAtLabel}. About Rs ${ANNUAL.perMonthLkr.toLocaleString('en-US')}/month.`,
    valueLine: `Save ${formatLkr(ANNUAL.saveLkr)} against the standard annual price`,
    discountPct: ANNUAL.discountPct,
  }),
  lifetime: offerCopy('lifetime', {
    badge: 'ONE PAYMENT · NO RENEWALS',
    subline: 'Pay once, own it forever — every future module included.',
    perks: [
      'Everything in Founder Annual — forever',
      'All future modules included',
      'One payment · zero renewals',
      '30-day money-back guarantee from activation',
    ],
  }),
  monthly: offerCopy('monthly', {
    badge: 'MONTH TO MONTH',
    subline: 'Month-to-month access. Cancel anytime before renewal.',
  }),
  runner: offerCopy('runner', {
    badge: 'LEGACY RUNNER PRICE',
    subline: 'Legacy jogging-track price for existing runner members.',
  }),
};

/** Same LKR offer in every region — display === charge. */
export const LK_OFFERS: Record<CheckoutPlan, OfferCopy> = OFFERS;

export function offersForCountry(_country?: string | null): Record<CheckoutPlan, OfferCopy> {
  return OFFERS;
}
