// ─────────────────────────────────────────────────────────────
// CINEMA ASSETS — AI-generated God-Mode cinematography.
// 2880×1408 / 2048² masters, shipped as compressed JPEG in /public/cinema.
// One art direction: black slate · gold #f5c84c · cyan #00e5ff.
// ─────────────────────────────────────────────────────────────

export const CINEMA = {
  /** Ultra-wide hero — dark luxury nutrition spread */
  hero: '/cinema/hero.jpg',
  /** AI board — holographic body of cyan data + gold molecules */
  board: '/cinema/board.jpg',
  /** Golden shield scanned by cyan data streams */
  audit: '/cinema/audit.jpg',
  /** Vitality silhouette with glowing signal nodes */
  signals: '/cinema/signals.jpg',
  /** Golden streak flame on obsidian pedestal */
  coach: '/cinema/coach.jpg',
  /** Breakfast plate — dark fine dining */
  galleryAm: '/cinema/gallery-am.jpg',
  /** Power bowl — dark fine dining */
  galleryNoon: '/cinema/gallery-noon.jpg',
  /** Seared salmon — dark fine dining */
  galleryEve: '/cinema/gallery-eve.jpg',
  /** Black & gold membership card */
  founding: '/cinema/founding.jpg',
  /** Phone with the app on a marble counter */
  appLife: '/cinema/app-life.jpg',
} as const;

export interface GalleryShot {
  src: string;
  slot: string;
  title: string;
  note: string;
}

/** The "cooked from your own city" gallery — breakfast → dinner arc. */
export const GALLERY: GalleryShot[] = [
  {
    src: CINEMA.galleryAm,
    slot: '07:00',
    title: 'Breakfast that ends the morning crash',
    note: 'Protein-anchored, built from your local market — energy flatlined until lunch.',
  },
  {
    src: CINEMA.galleryNoon,
    slot: '13:00',
    title: 'Lunch engineered for the 3 pm wall',
    note: 'Structured carbs, real fiber, zero food coma — the afternoon stays yours.',
  },
  {
    src: CINEMA.galleryEve,
    slot: '20:00',
    title: 'Dinner that repairs while you sleep',
    note: 'Recovery-weighted macros, restaurant plating, home-kitchen simplicity.',
  },
];
