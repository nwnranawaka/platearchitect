// ─────────────────────────────────────────────────────────────
// CULTURE ENGINE (Nutrition V2, Phase 1 — ADR-0002)
// Culture as structured data. When the user's country has a pack
// and cuisinePref = 'local', pack membership is a HARD generation
// constraint (not a +10 scoring bonus).
//
// Phase 1 ships SRI_LANKA_V1 only. Countries without a pack keep
// the legacy affinity behavior — zero regression for other markets.
// ─────────────────────────────────────────────────────────────

export interface CulturePack {
  id: string;
  country: string;            // user.profile.country this pack serves
  countryCode: string;
  /** Recipe.country values eligible as "local" candidates (hard filter) */
  localCountries: string[];
  /** Cuisine clusters considered native (used by MIXED mode scoring) */
  nativeCuisines: string[];
  version: number;
}

/**
 * SRI_LANKA_V1 — Phase 1 pack.
 * localCountries is intentionally strict: only recipes explicitly authored
 * as Sri Lankan are local. (The legacy `cuisine:'indian'` bucket is NOT
 * treated as local — Indian recipes are not Sri Lankan household food.)
 */
export const SRI_LANKA_V1: CulturePack = {
  id: 'SRI_LANKA_V1',
  country: 'Sri Lanka',
  countryCode: 'LK',
  localCountries: ['Sri Lanka'],
  nativeCuisines: ['indian'], // legacy cuisine bucket for SL-authored rows
  version: 1,
};

const PACKS: Record<string, CulturePack> = {
  'Sri Lanka': SRI_LANKA_V1,
};

export function culturePackFor(country: string): CulturePack | null {
  return PACKS[country] ?? null;
}

export type CuisineMode = 'local' | 'mixed' | 'western' | null | undefined;

/**
 * Culture hard filter for recipe candidates (Phase 1, ADR-0002).
 *  - pack exists + local  → recipe MUST be from pack.localCountries
 *  - pack exists + mixed  → no hard filter (per-day international cap
 *    enforced at composition time; see MIXED_MAX_INTL_PER_DAY)
 *  - no pack / western    → no culture filter (legacy behavior)
 */
export function passesCultureFilter(
  recipeCountry: string,
  pack: CulturePack | null,
  pref: CuisineMode,
): boolean {
  if (!pack || pref === 'western' || pref === 'mixed') return true;
  return pack.localCountries.includes(recipeCountry);
}

/** Per-day cap on non-pack meals for MIXED mode (configurable constant). */
export const MIXED_MAX_INTL_PER_DAY = 1;

/** True when the recipe is inside the user's pack (pack-local). */
export function isPackLocal(recipeCountry: string, pack: CulturePack | null): boolean {
  if (!pack) return true; // no pack → every candidate is "local enough"
  return pack.localCountries.includes(recipeCountry);
}
