import { NextRequest, NextResponse } from 'next/server';
import { loadFilteredRecipes, scoreRecipe } from '@/lib/plan-builder';
import type { OnboardingAnswers } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * GET /api/recipes/liked-candidates?diet=vegan&country=Sri+Lanka
 * Public catalog subset for the "meals you love" picker — diet-compliant,
 * country-affinity ranked, spread across meal slots.
 */
export async function GET(req: NextRequest) {
  try {
    const diet = req.nextUrl.searchParams.get('diet') ?? 'omnivore';
    const country = req.nextUrl.searchParams.get('country') ?? '';
    const answers = {
      diet,
      country,
      allergies: [],
      cookingTime: 60,
    } as unknown as OnboardingAnswers;

    const recipes = await loadFilteredRecipes(answers);
    const scored = recipes
      .map((r) => ({ r, s: scoreRecipe(r, answers, null, null) }))
      .sort((x, y) => y.s - x.s);

    // spread across slots so the picker always has breakfast/lunch/dinner/snack
    const MAX_PER_SLOT = 12, TARGET = 40;
    const perSlot: Record<string, number> = {};
    const out: { id: string; name: string; emoji: string; calories: number; protein: number; mealType: string; country: string }[] = [];
    for (const { r } of scored) {
      const slot = r.mealType;
      if ((perSlot[slot] ?? 0) >= MAX_PER_SLOT) continue;
      perSlot[slot] = (perSlot[slot] ?? 0) + 1;
      out.push({ id: r.id, name: r.name, emoji: r.emoji, calories: r.calories, protein: Math.round(r.protein), mealType: slot, country: r.country });
      if (out.length >= TARGET) break;
    }
    return NextResponse.json({ ok: true, candidates: out });
  } catch (e) {
    console.error('[liked-candidates] error', e);
    return NextResponse.json({ error: 'Failed to load candidates' }, { status: 500 });
  }
}
