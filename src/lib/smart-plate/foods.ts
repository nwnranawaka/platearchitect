// ═══════════════════════════════════════════════════════════════
// SMART PLATE — curated Sri Lankan core food components (V1).
//
// DATA CONTRACT (docs/v3/09-food-provenance-and-safety.md):
//  · All macros are per 100 g EDIBLE COOKED portion (curries incl.
//    gravy, fish as edible flesh — bones excluded).
//  · kcal is ALWAYS derived: 4·P + 4·C + 9·F (macro-energy
//    reconciliation is exact by construction; the engine tests it).
//  · Every value carries a provenance tier:
//      T1 — Sri Lanka Food Composition Database published value
//           (foodcompositiondb.lk) entered as a derived reference.
//      T2 — USDA FoodData Central analog (public domain), adjusted
//           for local preparation where noted.
//      T3 — Curated estimate from standard recipes (marked with a
//           wider uncertainty band; confidence "estimate").
//  · T3 values are NOT called "verified" anywhere in the product.
//  · Household units are calibrated to grams ( Serving spoon /
//    හැඳිය ≈ 90 g cooked rice; curry ladle ≈ 90 g incl. gravy).
// ═══════════════════════════════════════════════════════════════

export type PlateCategory =
  | 'staple' | 'protein_main' | 'pulse_curry' | 'veg_curry'
  | 'leafy_side' | 'sambol' | 'extra';

export type SourceTier = 'T1-slfdb' | 'T2-usda' | 'T3-curation';

export interface FoodMacros {
  protein: number; carbs: number; fat: number; fiber: number; // per 100 g cooked
}

export interface HouseholdUnit {
  /** EN label shown in the picker */ en: string;
  /** SI label shown for LK users */ si: string;
  grams: number;
}

export interface PrepVariant {
  id: string;
  en: string;
  si: string;
  /** fat multiplier vs the base row (base = standard local preparation) */
  fatMult: number;
}

export interface PlateFood {
  id: string;
  nameEn: string;
  nameSi: string;
  emoji: string;
  category: PlateCategory;
  /** bilingual + transliterated search aliases (lowercase) */
  aliases: string[];
  macros: FoodMacros;
  units: HouseholdUnit[];
  /** realistic per-person per-meal bounds (g cooked) */
  minG: number;
  maxG: number;
  /** typical single-serve starting point (g cooked) */
  typicalG: number;
  variants?: PrepVariant[];
  /** app allergen ids (countries.ts ALLERGENS keys); absent = none */
  allergens?: string[];
  /** diets this component is incompatible with */
  excludedDiets?: string[];
  source: { tier: SourceTier; ref: string };
}

/** kcal from macros — the ONLY kcal formula in Smart Plate. */
export function kcalOf(m: FoodMacros): number {
  return Math.round(4 * m.protein + 4 * m.carbs + 9 * m.fat);
}

/** Apply a preparation variant: fat scales, kcal recomputed from macros. */
export function variantMacros(f: PlateFood, variantId?: string | null): FoodMacros {
  if (!variantId || !f.variants) return f.macros;
  const v = f.variants.find((x) => x.id === variantId);
  if (!v) return f.macros;
  return { ...f.macros, fat: Math.round(f.macros.fat * v.fatMult * 10) / 10 };
}

export const SMART_PLATE_ENGINE_VERSION = 'sp-v1.0.0';

// ── The curated core set (34 components) ─────────────────────────
export const PLATE_FOODS: PlateFood[] = [
  // ── Staples ──
  {
    id: 'rice-red', nameEn: 'Red rice (cooked)', nameSi: 'රතු බත් (උයාපු)', emoji: '🍚',
    category: 'staple',
    aliases: ['red rice', 'rice', 'bat', 'bath', 'බත්', 'රතු බත්', 'kekulu rice', 'parboiled rice'],
    macros: { protein: 2.7, carbs: 26.0, fat: 1.0, fiber: 1.6 },
    units: [
      { en: 'serving spoon', si: 'හැඳිය 1ක්', grams: 90 },
      { en: 'half cup', si: 'කෝප්ප භාගයක්', grams: 90 },
      { en: 'cup', si: 'කෝප්ප 1ක්', grams: 180 },
    ],
    minG: 45, maxG: 360, typicalG: 180,
    source: { tier: 'T2-usda', ref: 'USDA FDC 20444 (rice, cooked) × SL parboiled-red adjustment; SLFDB raw 349 kcal/100g → cooked yield' },
  },
  {
    id: 'rice-white', nameEn: 'White rice (cooked)', nameSi: 'සුදු බත් (උයාපු)', emoji: '🍚',
    category: 'staple',
    aliases: ['white rice', 'sudu bath', 'සුදු බත්', 'nadu rice', 'samba'],
    macros: { protein: 2.7, carbs: 28.0, fat: 0.4, fiber: 0.6 },
    units: [
      { en: 'serving spoon', si: 'හැඳිය 1ක්', grams: 90 },
      { en: 'cup', si: 'කෝප්ප 1ක්', grams: 180 },
    ],
    minG: 45, maxG: 360, typicalG: 180,
    source: { tier: 'T2-usda', ref: 'USDA FDC 20450 (white rice, cooked)' },
  },
  {
    id: 'kiribath', nameEn: 'Kiribath (milk rice)', nameSi: 'කිරිබත්', emoji: '🍥',
    category: 'staple',
    aliases: ['kiribath', 'kiri bath', 'කිරිබත්', 'milk rice'],
    macros: { protein: 3.9, carbs: 30.0, fat: 5.5, fiber: 0.6 },
    units: [{ en: 'piece (cut)', si: 'කැබැල්ල 1ක්', grams: 100 }, { en: 'serving', si: 'පිඟ්ගම 1ක්', grams: 160 }],
    minG: 50, maxG: 240, typicalG: 160,
    allergens: [], excludedDiets: ['vegan'],
    source: { tier: 'T3-curation', ref: 'curated: cooked rice + thick coconut milk 1:0.25 ratio (standard recipe)' },
  },
  {
    id: 'pol-roti', nameEn: 'Pol roti (coconut flatbread)', nameSi: 'පොල් රොටි', emoji: '🫓',
    category: 'staple',
    aliases: ['pol roti', 'roti', 'පොල් රොටි', 'රොටි', 'coconut roti'],
    macros: { protein: 6.5, carbs: 33.0, fat: 11.0, fiber: 3.0 },
    units: [{ en: 'piece', si: 'රොටි 1ක්', grams: 80 }],
    minG: 40, maxG: 240, typicalG: 160,
    allergens: ['gluten'],
    source: { tier: 'T3-curation', ref: 'curated: flour+fresh coconut+water griddle standard recipe' },
  },
  {
    id: 'idiyappam', nameEn: 'String hoppers', nameSi: 'ඉඩියප්පම', emoji: '🥟',
    category: 'staple',
    aliases: ['string hopper', 'idiyappam', 'indi appa', 'ඉඩියප්පම', 'නූඩ්ල්ස් රොටි', 'nool roti'],
    macros: { protein: 4.0, carbs: 35.0, fat: 1.2, fiber: 1.2 },
    units: [{ en: 'piece', si: 'ඉඩියප්පම 1ක්', grams: 45 }],
    minG: 45, maxG: 270, typicalG: 135,
    source: { tier: 'T3-curation', ref: 'curated: roasted rice flour steamed' },
  },
  {
    id: 'pittu', nameEn: 'Pittu', nameSi: 'පිට්ටු', emoji: '🌽',
    category: 'staple',
    aliases: ['pittu', 'puttu', 'පිට්ටු'],
    macros: { protein: 4.5, carbs: 36.0, fat: 6.0, fiber: 1.5 },
    units: [{ en: 'piece', si: 'කැබැල්ගල 1ක්', grams: 60 }],
    minG: 60, maxG: 240, typicalG: 180,
    source: { tier: 'T3-curation', ref: 'curated: rice flour + coconut steamed' },
  },
  {
    id: 'bread-local', nameEn: 'Bread (local, sliced)', nameSi: 'පාන්', emoji: '🍞',
    category: 'staple',
    aliases: ['bread', 'paan', 'පාන්', 'toast'],
    macros: { protein: 8.0, carbs: 49.0, fat: 3.0, fiber: 2.5 },
    units: [{ en: 'slice', si: 'පාන් පෙති 1ක්', grams: 28 }],
    minG: 28, maxG: 140, typicalG: 56,
    allergens: ['gluten'],
    source: { tier: 'T2-usda', ref: 'USDA FDC 172705 leavened bread analog' },
  },

  // ── Protein mains ──
  {
    id: 'fish-curry', nameEn: 'Fish curry (coconut-milk gravy)', nameSi: 'මාළු කරි (පොල් කිරෙන්)', emoji: '🐟',
    category: 'protein_main',
    aliases: ['fish curry', 'malu curry', 'malu ambulthiyal', 'මාළු කරි', 'මාළු', 'fish', 'tuna curry', 'paraw curry'],
    macros: { protein: 19.0, carbs: 4.0, fat: 8.5, fiber: 0.8 },
    units: [{ en: 'ladle (with gravy)', si: 'හැඳිය 1ක් (සැරස)', grams: 90 }, { en: 'tablespoon', si: 'මේස හැඳි 1ක්', grams: 15 }],
    minG: 45, maxG: 270, typicalG: 135,
    variants: [
      { id: 'gravy', en: 'Thick coconut-milk gravy', si: 'පැණි කිරි සැරස', fatMult: 1.0 },
      { id: 'thin-milk', en: 'Thin coconut milk (diya kirin)', si: 'දිය කිරෙන්', fatMult: 0.7 },
      { id: 'dry', en: 'Dry-fried (thel dala)', si: 'තෙල් දාලා', fatMult: 1.25 },
    ],
    allergens: ['fish'], excludedDiets: ['vegan', 'vegetarian'],
    source: { tier: 'T3-curation', ref: 'curated: tuna ~22 g P/100 cooked + coconut milk gravy; SLFDB fish raw 19-25 g P' },
  },
  {
    id: 'fish-grilled', nameEn: 'Grilled / pan fish (no gravy)', nameSi: 'මාළු (බැදපු/ගිනි මස්)', emoji: '🍤',
    category: 'protein_main',
    aliases: ['grilled fish', 'fried fish', 'fish fry', 'බැදපු මාළු', 'මාළු බැදලා'],
    macros: { protein: 22.0, carbs: 3.0, fat: 10.0, fiber: 0 },
    units: [{ en: 'piece (palm-size)', si: 'කැබැල්ල 1ක්', grams: 100 }],
    minG: 50, maxG: 250, typicalG: 120,
    allergens: ['fish'], excludedDiets: ['vegan', 'vegetarian'],
    source: { tier: 'T3-curation', ref: 'curated: fish flesh + 1 tsp pan oil' },
  },
  {
    id: 'chicken-curry', nameEn: 'Chicken curry', nameSi: 'කුකුල් මස් කරි', emoji: '🍗',
    category: 'protein_main',
    aliases: ['chicken curry', 'kukul mas', 'කුකුල් මස්', 'chicken'],
    macros: { protein: 20.0, carbs: 4.0, fat: 9.0, fiber: 0.5 },
    units: [{ en: 'ladle (with gravy)', si: 'හැඳිය 1ක් (සැරස)', grams: 90 }],
    minG: 50, maxG: 270, typicalG: 135,
    variants: [
      { id: 'gravy', en: 'Coconut-milk gravy', si: 'පොල් කිරි සැරස', fatMult: 1.0 },
      { id: 'dry', en: 'Dry (black pepper / drumstick style)', si: 'වියළි', fatMult: 0.75 },
    ],
    allergens: [], excludedDiets: ['vegan', 'vegetarian'],
    source: { tier: 'T3-curation', ref: 'curated: chicken thigh cooked + coconut milk' },
  },
  {
    id: 'egg-boiled', nameEn: 'Egg (boiled)', nameSi: 'බිත්තර (උයාපු)', emoji: '🥚',
    category: 'protein_main',
    aliases: ['egg', 'boiled egg', 'biththara', 'බිත්තර', 'eggs'],
    macros: { protein: 12.6, carbs: 1.1, fat: 9.5, fiber: 0 },
    units: [{ en: 'egg', si: 'බිත්තර 1ක්', grams: 50 }],
    minG: 50, maxG: 150, typicalG: 100,
    allergens: ['egg'], excludedDiets: ['vegan'],
    source: { tier: 'T2-usda', ref: 'USDA FDC 748967 egg, whole, cooked' },
  },
  {
    id: 'egg-fried', nameEn: 'Egg (fried)', nameSi: 'බිත්තර (බැදපු)', emoji: '🍳',
    category: 'protein_main',
    aliases: ['fried egg', 'bullseye', 'බැදපු බිත්තර'],
    macros: { protein: 13.6, carbs: 0.8, fat: 14.0, fiber: 0 },
    units: [{ en: 'egg', si: 'බිත්තර 1ක්', grams: 55 }],
    minG: 55, maxG: 165, typicalG: 110,
    allergens: ['egg'], excludedDiets: ['vegan'],
    source: { tier: 'T2-usda', ref: 'USDA FDC 748021 egg fried in oil analog' },
  },
  {
    id: 'sprats-curry', nameEn: 'Sprats curry (with bones)', nameSi: 'හාලි මාළු කරි', emoji: '🐟',
    category: 'protein_main',
    aliases: ['sprats', 'sprat curry', 'halmasso', 'හාලි මාළු', 'පුටු මාළු'],
    macros: { protein: 22.0, carbs: 3.0, fat: 11.0, fiber: 0 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 70 }],
    minG: 35, maxG: 140, typicalG: 70,
    allergens: ['fish'], excludedDiets: ['vegan', 'vegetarian'],
    source: { tier: 'T3-curation', ref: 'curated: dried sprats stewed (calcium-dense; bones edible)' },
  },
  {
    id: 'soya-curry', nameEn: 'Soya meat curry', nameSi: 'සෝයා මස් කරි', emoji: '🌿',
    category: 'protein_main',
    aliases: ['soya', 'soya meat', 'soya curry', 'සෝයා මස්', 'textured vegetable protein'],
    macros: { protein: 12.0, carbs: 8.0, fat: 5.0, fiber: 3.0 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 270, typicalG: 135,
    allergens: ['soy'],
    source: { tier: 'T3-curation', ref: 'curated: rehydrated TVP in local curry' },
  },

  // ── Pulse curries ──
  {
    id: 'dhal-curry', nameEn: 'Dhal curry (coconut milk)', nameSi: 'පරිප්පු කරි', emoji: '🥣',
    category: 'pulse_curry',
    aliases: ['dhal', 'dal', 'parippu', 'පරිප්පු', 'lentil curry', 'red dhal', 'masoor dhal'],
    macros: { protein: 6.5, carbs: 12.0, fat: 4.5, fiber: 3.5 },
    units: [{ en: 'ladle (with gravy)', si: 'හැඳිය 1ක් (සැරස)', grams: 90 }, { en: 'tablespoon', si: 'මේස හැඳි 1ක්', grams: 15 }],
    minG: 45, maxG: 270, typicalG: 90,
    variants: [
      { id: 'gravy', en: 'Coconut-milk gravy', si: 'පොල් කිරෙන්', fatMult: 1.0 },
      { id: 'thin-milk', en: 'Thin milk', si: 'දිය කිරෙන්', fatMult: 0.7 },
    ],
    source: { tier: 'T3-curation', ref: 'USDA FDC 172421 cooked lentils 9 g P/100 g, adjusted −30% volume for coconut-milk extension' },
  },
  {
    id: 'kadala-curry', nameEn: 'Chickpea curry (kadala)', nameSi: 'කඩල කරි', emoji: '🫘',
    category: 'pulse_curry',
    aliases: ['kadala', 'chickpea curry', 'chickpeas', 'කඩල', 'konda kadala'],
    macros: { protein: 7.5, carbs: 18.0, fat: 4.5, fiber: 5.0 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 270, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 173757 chickpeas cooked + coconut milk' },
  },
  {
    id: 'mung-curry', nameEn: 'Mung bean curry', nameSi: 'මුං කරි', emoji: '🫘',
    category: 'pulse_curry',
    aliases: ['mung', 'green gram', 'mungata', 'මුං', 'මුං ඇට'],
    macros: { protein: 7.5, carbs: 15.0, fat: 3.5, fiber: 4.5 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 270, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 173734 mung beans cooked + light coconut milk' },
  },
  {
    id: 'cowpea-curry', nameEn: 'Cowpea curry', nameSi: 'කවුපි කරි', emoji: '🫘',
    category: 'pulse_curry',
    aliases: ['cowpea', 'kaupi', 'කවුපි'],
    macros: { protein: 7.0, carbs: 16.0, fat: 3.5, fiber: 4.5 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 270, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 173716 cowpeas cooked + light coconut milk' },
  },

  // ── Vegetable curries ──
  {
    id: 'beans-curry', nameEn: 'Beans curry', nameSi: 'බෝංචි කරි', emoji: '🫛',
    category: 'veg_curry',
    aliases: ['beans', 'beans curry', 'bonchi', 'බෝංචි', 'green beans'],
    macros: { protein: 2.5, carbs: 8.0, fat: 4.5, fiber: 3.0 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 200, typicalG: 90,
    variants: [
      { id: 'gravy', en: 'With gravy', si: 'සැරස සමඟ', fatMult: 1.0 },
      { id: 'dry', en: 'Dry-fried', si: 'වියළි', fatMult: 0.7 },
    ],
    source: { tier: 'T3-curation', ref: 'USDA FDC 110020 beans cooked + local tempering' },
  },
  {
    id: 'pumpkin-curry', nameEn: 'Pumpkin curry', nameSi: 'වට්ටක්කා කරි', emoji: '🎃',
    category: 'veg_curry',
    aliases: ['pumpkin', 'wattakka', 'වට්ටක්කා', 'puhul curry'],
    macros: { protein: 1.2, carbs: 9.0, fat: 3.5, fiber: 1.8 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 200, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 168442 pumpkin cooked + coconut milk' },
  },
  {
    id: 'brinjal-curry', nameEn: 'Brinjal curry', nameSi: 'වම්බටු කරි', emoji: '🍆',
    category: 'veg_curry',
    aliases: ['brinjal', 'eggplant', 'wambatu', 'වම්බටු', 'aubergine'],
    macros: { protein: 1.5, carbs: 8.0, fat: 6.0, fiber: 2.5 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 200, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 168482 eggplant cooked + oil' },
  },
  {
    id: 'carrot-curry', nameEn: 'Carrot curry', nameSi: 'කැරට් කරි', emoji: '🥕',
    category: 'veg_curry',
    aliases: ['carrot', 'carrot curry', 'කැරට්'],
    macros: { protein: 1.3, carbs: 8.0, fat: 3.8, fiber: 2.4 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 200, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 170390 carrot cooked + light milk' },
  },
  {
    id: 'potato-curry', nameEn: 'Potato curry', nameSi: 'අල කරි', emoji: '🥔',
    category: 'veg_curry',
    aliases: ['potato', 'potato curry', 'ala', 'අල කරි', 'ala hodi'],
    macros: { protein: 2.0, carbs: 15.0, fat: 3.5, fiber: 1.8 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 200, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'USDA FDC 170093 potato cooked + coconut milk' },
  },
  {
    id: 'snakegourd-curry', nameEn: 'Snake gourd curry', nameSi: 'පටු කරි', emoji: '🥒',
    category: 'veg_curry',
    aliases: ['snake gourd', 'patola', 'පටු', 'paduwalu'],
    macros: { protein: 1.2, carbs: 6.0, fat: 3.8, fiber: 1.5 },
    units: [{ en: 'ladle', si: 'හැඳිය 1ක්', grams: 90 }],
    minG: 45, maxG: 200, typicalG: 90,
    source: { tier: 'T3-curation', ref: 'curated: gourd cooked in thin coconut milk' },
  },

  // ── Leafy sides ──
  {
    id: 'gotukola-sambol', nameEn: 'Gotukola sambol', nameSi: 'ගොටුකොළ සම්බෝල', emoji: '🌿',
    category: 'leafy_side',
    aliases: ['gotukola', 'gotu kola', 'ගොටුකොළ', 'centella sambol', 'kola kanda sambol'],
    macros: { protein: 2.8, carbs: 5.0, fat: 3.8, fiber: 2.0 },
    units: [{ en: 'small bowl', si: 'කුඩා පිඟ්ගම 1ක්', grams: 60 }, { en: 'tablespoon', si: 'මේස හැඳි 1ක්', grams: 15 }],
    minG: 30, maxG: 120, typicalG: 60,
    source: { tier: 'T3-curation', ref: 'curated: raw gotukola + scraped coconut 1:0.5' },
  },
  {
    id: 'mukunuwenna-mallung', nameEn: 'Mukunuwenna mallung', nameSi: 'මුකුණුවැන්න මැල්ලුම', emoji: '🥬',
    category: 'leafy_side',
    aliases: ['mukunuwenna', 'mallung', 'මුකුණුවැන්න', 'මැල්ලුම', 'kankun mallung'],
    macros: { protein: 3.0, carbs: 4.5, fat: 4.0, fiber: 2.2 },
    units: [{ en: 'small bowl', si: 'කුඩා පිඟ්ගම 1ක්', grams: 60 }],
    minG: 30, maxG: 150, typicalG: 60,
    source: { tier: 'T3-curation', ref: 'curated: wilted greens + coconut' },
  },

  // ── Sambols / accompaniments ──
  {
    id: 'pol-sambol', nameEn: 'Pol sambol', nameSi: 'පොල් සම්බෝල', emoji: '🥥',
    category: 'sambol',
    aliases: ['pol sambol', 'pol sambola', 'පොල් සම්බෝල', 'coconut sambol'],
    macros: { protein: 4.0, carbs: 7.0, fat: 19.0, fiber: 3.5 },
    units: [{ en: 'tablespoon', si: 'මේස හැඳි 1ක්', grams: 15 }],
    minG: 15, maxG: 60, typicalG: 30,
    source: { tier: 'T3-curation', ref: 'curated: scraped coconut dominant, chili/onion/lime' },
  },
  {
    id: 'lunu-miris', nameEn: 'Lunu miris', nameSi: 'ලුණු මිරිස්', emoji: '🌶️',
    category: 'sambol',
    aliases: ['lunu miris', 'lunumiris', 'ලුණු මිරිස්', 'katta sambol', 'කට්ට සම්බෝල'],
    macros: { protein: 2.0, carbs: 6.0, fat: 6.5, fiber: 1.5 },
    units: [{ en: 'teaspoon', si: 'තේ හැඳි 1ක්', grams: 10 }],
    minG: 5, maxG: 30, typicalG: 15,
    source: { tier: 'T3-curation', ref: 'curated: chili + onion + salt + oil' },
  },
  {
    id: 'papadam', nameEn: 'Papadam', nameSi: 'පපඩම්', emoji: '🫓',
    category: 'extra',
    aliases: ['papadam', 'papad', 'පපඩම්', 'appalam'],
    macros: { protein: 10.0, carbs: 55.0, fat: 12.0, fiber: 6.0 },
    units: [{ en: 'piece', si: 'පපඩම් 1ක්', grams: 8 }],
    minG: 8, maxG: 32, typicalG: 16,
    source: { tier: 'T3-curation', ref: 'curated: urad flour, fried' },
  },
  {
    id: 'curd', nameEn: 'Buffalo curd (meekiri)', nameSi: 'මී කිරි', emoji: '🥛',
    category: 'extra',
    aliases: ['curd', 'meekiri', 'මී කිරි', 'yogurt', 'kiri'],
    macros: { protein: 4.0, carbs: 4.5, fat: 7.0, fiber: 0 },
    units: [{ en: 'small pot', si: 'කුඩා බඳුන 1ක්', grams: 100 }],
    minG: 50, maxG: 200, typicalG: 100,
    allergens: ['dairy'], excludedDiets: ['vegan'],
    source: { tier: 'T3-curation', ref: 'curated: buffalo milk curd (SLFDB yogurt analog)' },
  },
  {
    id: 'treacle', nameEn: 'Treacle (peni)', nameSi: 'පැණි', emoji: '🍯',
    category: 'extra',
    aliases: ['treacle', 'peni', 'පැණි', 'kithul peni', 'syrup'],
    macros: { protein: 0.2, carbs: 68.0, fat: 0.1, fiber: 0 },
    units: [{ en: 'tablespoon', si: 'මේස හැඳි 1ක්', grams: 20 }],
    minG: 10, maxG: 40, typicalG: 20,
    source: { tier: 'T3-curation', ref: 'curated: kithul treacle ~68 g sugars/100 g' },
  },
];

export const FOODS_BY_ID: Record<string, PlateFood> = Object.fromEntries(
  PLATE_FOODS.map((f) => [f.id, f]),
);

/** Picklist order shown in the builder UI. */
export const CATEGORY_ORDER: PlateCategory[] = [
  'staple', 'protein_main', 'pulse_curry', 'veg_curry', 'leafy_side', 'sambol', 'extra',
];

export const CATEGORY_LABELS: Record<PlateCategory, { en: string; si: string }> = {
  staple: { en: 'Staple', si: 'ප්‍රධාන ආහාරය' },
  protein_main: { en: 'Protein main', si: 'ප්‍රෝටීන් ප්‍රධානය' },
  pulse_curry: { en: 'Pulse curry', si: 'ඇට වර්ග කරි' },
  veg_curry: { en: 'Vegetable curry', si: 'එළවළු කරි' },
  leafy_side: { en: 'Leafy side', si: 'කොළ එළවළු' },
  sambol: { en: 'Sambol', si: 'සම්බෝල' },
  extra: { en: 'Extra', si: 'අමතර' },
};
