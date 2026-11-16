// ─────────────────────────────────────────────────────────────
// MEAL SWAP — server-authoritative "don't like this dinner?" path.
//   POST /api/plan/swap-options { profileId, day, slot } → compliant
//     candidates ranked by macro fit to the slot budget (favorites first)
//   POST /api/plan/swap { profileId, day, slot, recipeId } → splice in,
//     rescale, re-run the deterministic audit on the day AND the week,
//     persist. Fail-closed: any critical finding rejects the swap.
// Every change flows through the same 27-gate scanners as generation.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { snapshotPlanRevision } from '@/lib/plan-revisions';
import { rehydrateAnswersFromProfile } from '@/lib/plan-upgrade';
import { loadFilteredRecipes, recipeToMeal, scoreRecipe, scaleK, macroDistance, roleOf, roleValidForSlot, type R } from '@/lib/plan-builder';
import { runDeterministicAudit, autoRepairDays, mealComplianceIssues, AUDIT_CHECK_NAMES } from '@/lib/audit-engine';
import { slotRoleIssues } from '@/lib/meal-roles';
import type { DayPlan, MacroTargets, Meal, MealType, NutritionStrategy, PlanResult, WeatherSnapshot } from '@/lib/types';

export const runtime = 'nodejs';

const SLOT_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const SLOT_SHARE: Record<MealType, number> = { breakfast: 0.25, lunch: 0.30, dinner: 0.30, snack: 0.15 };

async function loadContext(profileId: string) {
  const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
  if (!p) return null;
  const answers = rehydrateAnswersFromProfile(p);
  const targets: MacroTargets = {
    calories: p.targetCalories, protein: p.proteinTarget,
    carbs: p.carbTarget, fat: p.fatTarget, water: p.waterTarget,
  };
  const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;
  const plan: PlanResult | null = p.plan ? JSON.parse(p.plan.planJson) : null;
  return { answers, targets, weather, plan, strategy: (plan?.strategy ?? null) as NutritionStrategy | null };
}

function slotCandidates(
  recipes: R[],
  answers: ReturnType<typeof rehydrateAnswersFromProfile>,
  targets: MacroTargets,
  slot: MealType,
  excludeNames: string[],
): { r: R; s: number }[] {
  // Phase 1 (ADR: slot/role hard constraint): options come ONLY from the
  // requested slot AND must pass the hard role matrix. No cross-slot
  // borrowing — an empty pool returns an explicit no-candidate state.
  const pool = recipes.filter((r) => r.mealType === slot && roleValidForSlot(r, slot));
  const si = SLOT_ORDER.indexOf(slot);
  return pool
    .filter((r) => !excludeNames.includes(r.name))
    .map((r) => {
      const k = scaleK(r, si < 0 ? 2 : si, targets, answers);
      const dist = macroDistance(r, k, si < 0 ? 2 : si, targets);
      return { r, s: scoreRecipe(r, answers, null, null) - 10 * dist };
    })
    .sort((x, y) => y.s - x.s);
}

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const action = url.pathname.endsWith('/swap') ? 'apply' : 'options';
  try {
    const body = (await req.json()) as { profileId?: string; day?: number; slot?: string; recipeId?: string };
    const profileId = body.profileId;
    const day = Number(body.day);
    const slot = body.slot as MealType;
    if (!profileId || !SLOT_ORDER.includes(slot) || !(day >= 1 && day <= 7)) {
      return NextResponse.json({ error: 'profileId, day (1-7) and slot are required' }, { status: 400 });
    }
    // AUDIT P0-2: plan rewrites are ownership-guarded (same contract as
    // plan/replace + plan/undo — a session can never re-audit another
    // user's week). /swap-options re-exports this handler, so both
    // endpoints are covered.
    if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    const ctx = await loadContext(profileId);
    if (!ctx) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    if (!ctx.plan) return NextResponse.json({ error: 'No plan to swap — generate one first' }, { status: 404 });

    const recipes = await loadFilteredRecipes(ctx.answers);
    const dayPlan = ctx.plan.days[day - 1];
    const current = dayPlan.meals.find((m) => m.slot === slot);
    const excludeNames = current ? [current.name] : [];

    // ── options ──
    if (action === 'options') {
      const likedIds = new Set(ctx.answers.likedRecipes ?? []);
      const candidates = slotCandidates(recipes, ctx.answers, ctx.targets, slot, excludeNames)
        .slice(0, 6)
        .map(({ r }) => {
          const si = SLOT_ORDER.indexOf(slot);
          const preview = recipeToMeal(r, slot, si, ctx.targets, ctx.answers, ctx.weather, day - 1);
          return {
            id: r.id, name: r.name, emoji: r.emoji, mealType: r.mealType,
            calories: preview.calories, protein: preview.protein, carbs: preview.carbs, fat: preview.fat,
            prepMinutes: r.prepMinutes, liked: likedIds.has(r.id),
          };
        });
      // explicit no-valid-option state — never silently borrow another slot's dish
      return NextResponse.json({
        ok: true,
        current: current ? { name: current.name, calories: current.calories } : null,
        candidates,
        exhausted: candidates.length === 0,
        note: candidates.length === 0
          ? `No role-valid ${slot} alternatives for your profile — this dish stays until the recipe pack grows.`
          : undefined,
      });
    }

    // ── apply ──
    const recipeId = body.recipeId;
    if (!recipeId) return NextResponse.json({ error: 'recipeId required' }, { status: 400 });
    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) return NextResponse.json({ error: 'Recipe not found or not compliant with your profile' }, { status: 404 });

    const si = SLOT_ORDER.indexOf(slot);
    const swapped = recipeToMeal(recipe, slot, si, ctx.targets, ctx.answers, ctx.weather, day - 1);

    // fail-closed slot-level compliance (allergens + diet, same scanners as
    // the audit) AND the hard slot×role matrix (a condiment can never be
    // swapped into any slot as a standalone dish)
    const violations = mealComplianceIssues(swapped, ctx.answers);
    const roleViolations = slotRoleIssues(roleOf(recipe), slot, recipe.name);
    if (violations.length || roleViolations.length) {
      return NextResponse.json({
        error: `This swap fails the audit: ${[...violations, ...roleViolations.map((v) => v.message)].join('; ')}`,
      }, { status: 422 });
    }

    // splice into the day
    const meals: Meal[] = current
      ? dayPlan.meals.map((m) => (m.slot === slot ? swapped : m))
      : [...dayPlan.meals, swapped];
    const patchedDay: DayPlan = { ...dayPlan, meals };
    patchedDay.totals = meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories, protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );

    // splice into the day, repair off-band portions FIRST, then audit the
    // FULL week with the patch applied — auditing the day in isolation
    // would trip the 7-day coverage gate
    const newPlan: PlanResult = { ...ctx.plan, days: ctx.plan.days.map((d) => (d.day === day ? patchedDay : d)) };
    const repairs = autoRepairDays([patchedDay], ctx.answers, ctx.targets);
    const weekAudit = runDeterministicAudit(newPlan.days, ctx.answers, ctx.targets, ctx.strategy);

    // fail-closed: critical findings reject the swap outright
    const critical = weekAudit.issues.filter((i) => i.severity === 'critical');
    if (critical.length) {
      return NextResponse.json({ error: `Swap rejected by the audit engine: ${critical[0].message}` }, { status: 422 });
    }

    const checksPassed = AUDIT_CHECK_NAMES.length - weekAudit.results.filter((r) => !r).length;
    const crit = weekAudit.issues.filter((i) => i.severity === 'critical').length;
    const major = weekAudit.issues.filter((i) => i.severity === 'major').length;
    const minor = weekAudit.issues.length - crit - major;
    newPlan.audit = {
      ...ctx.plan.audit ?? {} as NonNullable<PlanResult['audit']>,
      passed: crit === 0 && major === 0,
      score: Math.max(35, Math.min(100, 100 - crit * 12 - major * 6 - minor * 2)),
      checksTotal: AUDIT_CHECK_NAMES.length,
      checksPassed,
      deterministic: { passed: checksPassed, total: AUDIT_CHECK_NAMES.length, issues: weekAudit.issues },
      repairs: [
        ...(ctx.plan.audit?.repairs ?? []),
        `Day ${day}: swapped ${current ? `"${current.name}"` : '(empty)'} → "${swapped.name}" on your request; audit re-run (${checksPassed}/${AUDIT_CHECK_NAMES.length} checks).${repairs.length ? ' ' + repairs.join(' ') : ''}`,
      ],
      auditedAt: new Date().toISOString(),
    };

    // V3.1: version history — snapshot the prior plan, then mutate
    await snapshotPlanRevision(profileId, ctx.plan ? JSON.stringify(ctx.plan) : '', `swap:${slot}`);
        await db.mealPlan.update({
      where: { profileId },
      data: { planJson: JSON.stringify(newPlan), auditJson: JSON.stringify(newPlan.audit) },
    });
    return NextResponse.json({ ok: true, plan: newPlan });
  } catch (e) {
    console.error('[swap] error', e);
    return NextResponse.json({ error: 'Swap failed' }, { status: 500 });
  }
}
