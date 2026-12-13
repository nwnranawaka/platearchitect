// ─────────────────────────────────────────────────────────────
// FOUNDER YEAR-END SPECIAL — landing-page view of the single offer
// config in pricing.ts, plus legal/contact constants.
// Prices are derived from OFFER; never restate a price here.
// ─────────────────────────────────────────────────────────────
import { OFFER } from './pricing';

/** Ends 31 Dec 2026, 23:59 Colombo time (UTC+05:30). */
export const YEAR_END_DEADLINE_ISO = new Date(OFFER.endsAt).toISOString();

export const YEAR_END_OFFER = {
  campaignName: OFFER.campaignName,
  launchDateLabelEn: '30 Nov 2026',
  deadlineLabelEn: OFFER.endsAtLabel,
  deadlineShortEn: '31 Dec 2026',
  deadlineLabelSi: 'දෙසැම්බර් 31 රාත්‍රී 11:59ට අවසන් වේ',

  annual: {
    lkr: OFFER.plans.annual.lkr,
    standardLkr: OFFER.plans.annual.standardLkr,
    saveLkr: OFFER.plans.annual.standardLkr - OFFER.plans.annual.lkr,
    perMonthLkr: 1_242,
    perDayLkr: 41,
    discountPct: 71,
    renewalCopy: OFFER.plans.annual.renewalCopy,
  },
  lifetime: {
    lkr: OFFER.plans.lifetime.lkr,
    // No standard-price anchor is advertised for Lifetime.
    standardLkr: OFFER.plans.lifetime.lkr,
    saveLkr: 0,
    discountPct: 0,
    renewalCopy: OFFER.plans.lifetime.renewalCopy,
  },
  monthly: {
    lkr: OFFER.plans.monthly.lkr,
    renewalCopy: OFFER.plans.monthly.renewalCopy,
  },
  guaranteeCopy: OFFER.guaranteeCopy,
} as const;

export const BUSINESS_LEGAL = {
  copyrightLine: '© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.',
  addressLine: 'Geniuzlab, "Sampath", Hanegama, Akuressa',
  whatsappDisplay: '+94 72 956 7777',
  whatsappHref: 'https://wa.me/94729567777',
  bankName: 'Sampath Bank',
  bankBranchEn: 'Kirulapona branch',
  bankBranchSi: 'කිරුළපොන ශාඛාව',
  bankAccount: '1117 1400 4889',
  bankAccountCompact: '111714004889',
  bankBeneficiary: 'Geniuzlab',
} as const;

export const LANDING_ASSETS = {
  heroLk: '/assets/hero-lk-red-rice-plate.webp',
  heroGlobal: '/assets/hero-global-diverse-table.webp',
  smartPlateMain: '/assets/hero-sri-lankan-plate.webp',
  smartPlateMed: '/assets/hero-mediterranean-plate.webp',
  smartPlateBreakfast: '/assets/hero-healthy-breakfast.webp',
  audienceOfficeWoman: '/assets/audience-office-woman.webp',
  audienceParents: '/assets/audience-parents.webp',
  audienceBusyMan: '/assets/audience-busy-man.webp',
  audienceFamily: '/assets/audience-family.webp',
  lifestyleWoman: '/assets/lifestyle-woman-eating.webp',
  lifestyleMan: '/assets/lifestyle-man-mealplan.webp',
  reelOfferVideo: '/assets/reel-offer.mp4',
  reelOfferPoster: '/assets/reel-offer-poster.jpg',
  reelBuildVideo: '/assets/reel-build.mp4',
  reelBuildPoster: '/assets/reel-build-poster.jpg',
} as const;
