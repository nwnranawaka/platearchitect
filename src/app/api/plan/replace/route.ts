// SMART PLATE — "Replace Today's Lunch/Dinner" (planned-meal substitution).
//   POST /api/plan/replace { profileId, day, slot, components, name? }
// Builds a Meal from the plate calculation, splices it into the day, runs
// autoRepair + the FULL week audit (same fail-closed pipeline as /api/plan/swap)
// and persists planJson+auditJson. Planned meals only — consumption logs are
// a separate store (MealLog) and are never overwritten to satisfy targets.
import { NextRequest, NextResponse } from 'next/server';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { db } from '@/lib/db';
import { rehydrateAnswersFromProfile } from '@/lib/plan-upgrade';
import { runDeterministicAudit, autoRepairDays, AUDIT_CHECK_NAMES } from '@/lib/audit-engine';
import { snapshotPlanRevision } from '@/lib/plan-revisions';
import { calculatePlate, type PlateComponentInput, type PlateSlot } from '@/lib/smart-plate/engine';
import type { DayPlan, MacroTargets, Meal, NutritionStrategy, PlanResult, WeatherSnapshot } from '@/lib/types';

export const runtime = 'nodejs';

const MAIN_SLOTS: PlateSlot[] = ['breakfast', 'lunch', 'dinner']; // plates are never snacks

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      profileId?: string; day?: number; slot?: string; name?: string;
      components?: PlateComponentInput[]; lockFoodIds?: string[];
    };
    if (!(await sessionOwnsProfile(req, String(body.profileId ?? "")))) {
      return NextResponse.json({ error: 'Not your profile' }, { status: 403 });
    }
    const profileId = body.profileId;
    const day = Number(body.day);
    const slot = body.slot as PlateSlot;
    if (!profileId || !(day >= 1 && day <= 7) || !MAIN_SLOTS.includes(slot)) {
      return NextResponse.json({ error: 'profileId, day (1-7) and a main slot are required' }, { status: 400 });
    }
    if (!Array.isArray(body.components) || !body.components.length || body.components.length > 12) {
      return NextResponse.json({ error: 'components: 1-12 items required' }, { status: 400 });
    }

    const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    if (!p.plan) return NextResponse.json({ error: 'No plan to replace into — generate one first' }, { status: 404 });

    const answers = rehydrateAnswersFromProfile(p);
    const targets: MacroTargets = {
      calories: p.targetCalories, protein: p.proteinTarget,
      carbs: p.carbTarget, fat: p.fatTarget, water: p.waterTarget,
    };
    const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;
    const plan: PlanResult = JSON.parse(p.plan.planJson);

    let allergies: string[] = [];
    try { allergies = JSON.parse(p.allergies ?? '[]'); } catch { /* none */ }

    const calc = calculatePlate({
      slot, components: body.components,
      targets: { ...targets, fiber: Math.max(18, Math.round(p.targetCalories / 1000 * 14)) },
      constraints: { allergies, diet: p.diet, lockFoodIds: body.lockFoodIds },
    });
    if (!calc.ok) {
      return NextResponse.json({ error: `Plate rejected: ${calc.reasons.join(' ')}`, reasons: calc.reasons }, { status: 422 });
    }

    // Build the composite meal object (name pattern lands COMPOSITE/PROTEIN
    // role in the classifier — both valid for main slots).
    const nameBase = body.name?.slice(0, 60)
      || `Rice & Curry Plate — ${calc.components.slice(0, 3).map((c) => c.nameEn).join(' · ')}`;
    const plateMeal: Meal = {
      id: `plate-${crypto.randomUUID().slice(0, 8)}`,
      slot,
      name: nameBase,
      localName: `බත් සහ කරි පිඟක් — ${calc.components.slice(0, 3).map((c) => c.nameSi).join(' · ')}`,
      emoji: '🍽️',
      cuisine: 'asian',
      country: 'Sri Lanka',
      calories: calc.totals.kcal,
      protein: calc.totals.protein,
      carbs: calc.totals.carbs,
      fat: calc.totals.fat,
      fiber: calc.totals.fiber,
      prepMinutes: 20,
      ingredients: calc.components.map((c) => ({
        item: `${c.nameEn}${c.variantLabelEn ? ` (${c.variantLabelEn})` : ''}`,
        amount: `${c.grams} g (~${c.household.qty} ${c.household.unitEn})`,
      })),
      instructions: ['Built with Smart Plate from your available dishes.', 'Portions above are cooked, edible weights.'],
      tags: ['custom_plate', 'smart_plate'],
      tempFit: 'any',
      why: `Smart Plate: ${calc.verdictLabelEn} for your ${slot} target (${calc.deltas.kcalPct >= 0 ? '+' : ''}${calc.deltas.kcalPct}% energy, ${calc.deltas.proteinPct >= 0 ? '+' : ''}${calc.deltas.proteinPct}% protein vs slot budget).`,
    };

    const dayPlan: DayPlan = plan.days[day - 1];
    const current = dayPlan.meals.find((m) => m.slot === slot);
    const meals: Meal[] = current
      ? dayPlan.meals.map((m) => (m.slot === slot ? plateMeal : m))
      : [...dayPlan.meals, plateMeal];
    const patchedDay: DayPlan = { ...dayPlan, meals };
    patchedDay.totals = meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories, protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );

    const newPlan: PlanResult = { ...plan, days: plan.days.map((d) => (d.day === day ? patchedDay : d)) };
    autoRepairDays([patchedDay], answers, targets);
    const strategy = (plan.strategy ?? null) as NutritionStrategy | null;
    const weekAudit = runDeterministicAudit(newPlan.days, answers, targets, strategy);

    const critical = weekAudit.issues.filter((i) => i.severity === 'critical');
    if (critical.length) {
      return NextResponse.json(
        { error: `Replacement rejected by the audit engine: ${critical[0].message}` },
        { status: 422 },
      );
    }

    const checksPassed = AUDIT_CHECK_NAMES.length - weekAudit.results.filter((r) => !r).length;
    const crit = weekAudit.issues.filter((i) => i.severity === 'critical').length;
    const major = weekAudit.issues.filter((i) => i.severity === 'major').length;
    const minor = weekAudit.issues.length - crit - major;
    newPlan.audit = {
      ...(plan.audit ?? {} as NonNullable<PlanResult['audit']>),
      passed: crit === 0 && major === 0,
      score: Math.max(35, Math.min(100, 100 - crit * 12 - major * 6 - minor * 2)),
      checksTotal: AUDIT_CHECK_NAMES.length,
      checksPassed,
      deterministic: { passed: checksPassed, total: AUDIT_CHECK_NAMES.length, issues: weekAudit.issues },
      repairs: [
        ...(plan.audit?.repairs ?? []),
        `Day ${day}: replaced ${current ? `"${current.name}"` : '(empty)'} with a Smart Plate on your request (${calc.components.length} components, ${calc.totals.kcal} kcal); audit re-run (${checksPassed}/${AUDIT_CHECK_NAMES.length} checks).`,
      ],
      auditedAt: new Date().toISOString(),
    };

    // V3.1: version history — snapshot the prior plan, then mutate
    await snapshotPlanRevision(profileId, p.plan.planJson, `smart-plate:${slot}`);
        await db.mealPlan.update({
      where: { profileId },
      data: { planJson: JSON.stringify(newPlan), auditJson: JSON.stringify(newPlan.audit) },
    });

    return NextResponse.json({ ok: true, plan: newPlan, plate: calc });
  } catch (e) {
    console.error('[plan/replace] error', e);
    return NextResponse.json({ error: 'Replace failed' }, { status: 500 });
  }
}
