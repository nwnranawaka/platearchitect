// ─────────────────────────────────────────────────────────────
// FOUNDER YEAR-END SPECIAL — single source for the Nov–Dec 2026
// public landing pages (/ and /lk) + Meta Business Verification
// legal/contact constants.
// ─────────────────────────────────────────────────────────────

/** Ends 31 Dec 2026, 23:59 Colombo time (UTC+05:30). */
export const YEAR_END_DEADLINE_ISO = '2026-12-31T18:29:59.000Z';

export const YEAR_END_OFFER = {
  campaignName: 'Founder Year-End Special',
  launchDateLabelEn: '30 Nov 2026',
  deadlineLabelEn: '31 Dec 2026, 23:59 Colombo time',
  deadlineShortEn: '31 Dec 2026',
  deadlineLabelSi: 'දෙසැම්බර් 31 රාත්‍රී 11:59ට අවසන් වේ',

  annual: {
    lkr: 14_900,
    standardLkr: 51_800,
    saveLkr: 36_900,
    perMonthLkr: 1_242,
    perDayLkr: 41,
    discountPct: 71,
    usdApprox: '$45.43',
  },
  lifetime: {
    lkr: 68_705,
    standardLkr: 98_150,
    saveLkr: 29_445,
    usdApprox: '$209',
    discountPct: 30,
  },
  monthly: {
    lkr: 3_280,
  },
} as const;

export const BUSINESS_LEGAL = {
  copyrightLine: '© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.',
  addressLine: 'Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka',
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
