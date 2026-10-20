// SMART PLATE — public component catalog for the builder UI.
// GET /api/plate/foods → pickable components (no PII, cache-friendly).
import { NextResponse } from 'next/server';
import { PLATE_FOODS, CATEGORY_ORDER, CATEGORY_LABELS, kcalOf } from '@/lib/smart-plate/foods';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      categories: CATEGORY_ORDER.map((c) => ({ id: c, ...CATEGORY_LABELS[c] })),
      foods: PLATE_FOODS.map((f) => ({
        id: f.id, nameEn: f.nameEn, nameSi: f.nameSi, emoji: f.emoji,
        category: f.category,
        kcalPer100: kcalOf(f.macros),
        macros: f.macros,
        units: f.units,
        typicalG: f.typicalG, minG: f.minG, maxG: f.maxG,
        variants: f.variants ?? null,
        allergens: f.allergens ?? [],
        sourceTier: f.source.tier,
      })),
    },
    { headers: { 'Cache-Control': 'public, max-age=300' } },
  );
}
