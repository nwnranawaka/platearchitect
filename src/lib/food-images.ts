// ─────────────────────────────────────────────────────────────
// FOOD PHOTOGRAPHY — exact per-recipe images for every recipe in
// the database (src/lib/recipe-images.json, dish-authentic and
// URL-validated), then keyword-curated photos for AI-generated
// meals, then emoji-gradient safe fallbacks.
// ─────────────────────────────────────────────────────────────
import type { MealType } from './types';
import RECIPE_IMAGES from './recipe-images.json';

export interface FoodImage { url: string; alt: string }

const IMG = {
  chicken: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/fe62d3f4751b.jpg',
  salmon: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/1d4e6ba69b61.jpg',
  salad: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/4a4cb3d5e48c.jpg',
  curry: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d815fc383e8b.jpg',
  stew: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/1b421cb86075.jpg',
  breakfast: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/51fa5697ad01.jpg',
  smoothie: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/69285427d2e8.jpg',
  steak: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/1176c912f8ab.jpg',
  noodles: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/dd6359889038.jpg',
  poke: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/3860c39f125a.jpg',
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

export const HERO_IMAGE = IMG.breakfast; // hero backdrop (2026-09-22: previous CDN url expired)
