// ─────────────────────────────────────────────────────────────
// FOOD PHOTOGRAPHY — exact per-recipe images for every recipe in
// the database (src/lib/recipe-images.json), then keyword-curated
// photos for AI-generated meals, then emoji-gradient safe
// fallbacks.
// AUDIT 2026-11: ALL images are now SELF-HOSTED under
// /images/foods/ — the previous z-cdn.chatglm.cn URLs all 404'd
// (third-party cache expiry; the same failure killed the 2026-09-22
// hero), which left every meal card without a photo. 30 dishes +
// category plates were generated and shipped in public/images/foods.
// ─────────────────────────────────────────────────────────────
import type { MealType } from './types';
import RECIPE_IMAGES from './recipe-images.json';

export interface FoodImage { url: string; alt: string }

const IMG = {
  chicken: '/images/foods/cat-chicken.jpg',
  salmon: '/images/foods/cat-fish.jpg',
  salad: '/images/foods/cat-salad.jpg',
  curry: '/images/foods/cat-curry.jpg',
  stew: '/images/foods/cat-stew.jpg',
  breakfast: '/images/foods/cat-breakfast.jpg',
  smoothie: '/images/foods/cat-smoothie.jpg',
  steak: '/images/foods/cat-steak.jpg',
  noodles: '/images/foods/cat-noodles.jpg',
  poke: '/images/foods/cat-bowl.jpg',
} as const;

const KEYWORD_MAP: [RegExp, string][] = [
  [/salmon|fish|snoek|sardine|mackerel|tuna|ceviche|moqueca|teriyaki/i, IMG.salmon],
  [/shrimp|prawn|lobster|crab|poke/i, IMG.poke],
  [/chicken|adobo|shawarma|souvlaki|suya|tinga|katsu|bulgogi|biryani|doro/i, IMG.chicken],
  [/steak|beef|sirloin|lamb|goat|rouladen|asada|feijoada/i, IMG.steak],
  [/curry|masala|tikka|dal|dhal|tagine|wat|wot|green curry|paneer|egusi/i, IMG.curry],
  [/stew|soup|pho|ramen|sinigang|menudo|broth|chili/i, IMG.stew],
  [/salad|cobb|tabbouleh|caesar|slaw|greens|ceviche/i, IMG.salad],
  [/noodle|pasta|spaghetti|stir.?fry|chow|lo mein|pad|chaufa|soba|udon/i, IMG.noodles],
  [/oatmeal|oats|porridge|pancake|dosa|chilla|parfait|yogurt|toast|menemen|shakshuka|tortilla|huevos|eggs|omelet/i, IMG.breakfast],
  [/smoothie|açaí|acai|shake|juice|kenda/i, IMG.smoothie],
];

const SLOT_FALLBACK: Record<MealType, string> = {
  breakfast: IMG.breakfast,
  lunch: IMG.salad,
  dinner: IMG.steak,
  snack: IMG.smoothie,
};

// exact-name lookup table — normalized once at module load
const norm = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

const EXACT = new Map<string, string>();
for (const [k, v] of Object.entries(RECIPE_IMAGES)) EXACT.set(norm(k), v);

export function foodImage(name: string, slot: MealType): FoodImage {
  const exact = EXACT.get(norm(name));
  if (exact) return { url: exact, alt: name };
  for (const [re, url] of KEYWORD_MAP) {
    if (re.test(name)) return { url, alt: name };
  }
  return { url: SLOT_FALLBACK[slot] ?? IMG.salad, alt: name };
}

export const HERO_IMAGE = IMG.breakfast; // hero backdrop (self-hosted since 2026-11-16)
