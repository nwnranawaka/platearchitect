// SMART PLATE — deterministic portion calculation.
// POST /api/plate/calculate { slot, components:[{foodId,grams?,variantId?}],
//   profileId?, lockFoodIds? }
// → PlateResult (grams + household measures + assumptions) or rejection.
// Arithmetic is 100% server-side (src/lib/smart-plate/engine.ts) — the
// client NEVER computes nutrition numbers it shows as authoritative.
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { calculatePlate, type PlateComponentInput, type PlateSlot } from '@/lib/smart-plate/engine';

export const runtime = 'nodejs';

const SLOTS: PlateSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      slot?: string; profileId?: string;
      components?: PlateComponentInput[]; lockFoodIds?: string[];
    };
    const slot = body.slot as PlateSlot;
    if (!SLOTS.includes(slot)) {
      return NextResponse.json({ error: 'slot must be breakfast|lunch|dinner|snack' }, { status: 400 });
    }
    if (!Array.isArray(body.components) || !body.components.length || body.components.length > 12) {
      return NextResponse.json({ error: 'components: 1-12 items required' }, { status: 400 });
    }

    // personalized targets when a profile is supplied; honest neutral
    // defaults otherwise (visitor demo — never presented as personalized)
    let targets = {
      calories: 2000, protein: 100, carbs: 250, fat: 67, fiber: 25,
    };
    let allergies: string[] = [];
    let diet = 'omnivore';
    if (body.profileId) {
      const p = await db.profile.findUnique({
        where: { id: body.profileId },
        select: {
          targetCalories: true, proteinTarget: true, carbTarget: true, fatTarget: true,
          allergies: true, diet: true,
        },
      });
      if (p) {
        targets = {
          calories: p.targetCalories, protein: p.proteinTarget,
          carbs: p.carbTarget, fat: p.fatTarget,
          fiber: 25, // no stored fiber target; audit floor is 18 g/day
        };
        try { allergies = JSON.parse(p.allergies ?? '[]'); } catch { allergies = []; }
        diet = p.diet;
      }
    }

    const fiberTarget = Math.max(18, Math.round(targets.calories / 1000 * 14));
    const result = calculatePlate({
      slot,
      components: body.components,
      targets: { ...targets, fiber: fiberTarget },
      constraints: { allergies, diet, lockFoodIds: body.lockFoodIds },
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  } catch (e) {
    console.error('[plate/calculate] error', e);
    return NextResponse.json({ error: 'Plate calculation failed' }, { status: 500 });
  }
}
