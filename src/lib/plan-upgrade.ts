// ─────────────────────────────────────────────────────────────
// RESUMABLE PLAN UPGRADE — serverless-safe background pipeline.
//
// Workers cancel floating promises and cap waitUntil at ~30s after
// the response, but the AI upgrade needs 60-90s. The client polls
// /api/plan every few seconds by design, so the upgrade runs as a
// STATE MACHINE driven by those polls: each request advances the
// pipeline by one bounded chunk (~45s) and persists progress —
//
//   days → (7 AI SELECTIONS, one per poll) → audit → engine flips 'ai'
//
// Phase 1 (ADR-0003): the AI is a SELECTOR, not a chef. Each day it
// receives server-filtered candidate recipe IDs (role/culture/diet/
// allergy-valid, repetition-aware) and returns picks; unknown IDs are
// rejected and the audited DB baseline day is kept. Nutrition,
// portions and ingredients are built deterministically by
// recipeToMeal — AI free-text dishes cannot enter production plans.
//
// A persisted lock prevents overlapping polls from double-running.
// Failure never blocks delivery: the audited database baseline is
// already live, and any failed day keeps its baseline day.
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { loadFilteredRecipes, recipeToMeal, roleValidForSlot, scoreRecipe, type R } from '@/lib/plan-builder';
import { selectDayWithAI, type CandidateDish, type DayPick } from '@/lib/ai-engine';
import { auditAndRepairPlan } from '@/lib/audit-engine';
import {
  EMPTY_DEEP_SCAN,
  type DayPlan,
  type DeepScanAnswers,
  type MacroTargets,
  type Meal,
  type MealType,
  type NutritionStrategy,
  type OnboardingAnswers,
  type PlanResult,
  type PlanUpgradeState,
  type WeatherSnapshot,
} from '@/lib/types';

const SLOT_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function freshUpgradeState(): PlanUpgradeState {
  return {
    phase: 'days',
    drafts: new Array(7).fill(null),
    attempts: new Array(7).fill(0),
    startedAt: Date.now(),
  };
}

/** Rebuild assessment answers from the stored profile row. */
export function rehydrateAnswersFromProfile(p: {
  goal: string; country: string; city: string; diet: string; allergies: string;
  age: number; gender: string; weightKg: number; heightCm: number;
  workoutFreq: string; workoutType: string | null; sleepHours: number;
  stressLevel: string; cyclePhase: string | null; macroPref: string; cookingTime: number;
  deepScan?: string | null;
  likedRecipes?: string | null;
  cuisinePref?: string | null;
}): OnboardingAnswers {
  let deepScan: DeepScanAnswers = EMPTY_DEEP_SCAN;
  try {
    if (p.deepScan) deepScan = { ...EMPTY_DEEP_SCAN, ...(JSON.parse(p.deepScan) as DeepScanAnswers) };
  } catch { /* corrupt JSON — treat as empty scan */ }
  let likedRecipes: string[] = [];
  try {
    if (p.likedRecipes) likedRecipes = JSON.parse(p.likedRecipes) as string[];
  } catch { /* corrupt JSON — ignore favorites */ }
  return {
    goal: p.goal as OnboardingAnswers['goal'],
    country: p.country,
    city: p.city,
    diet: p.diet as OnboardingAnswers['diet'],
    allergies: JSON.parse(p.allergies),
    age: p.age,
    gender: p.gender as OnboardingAnswers['gender'],
    weightKg: p.weightKg,
    heightCm: p.heightCm,
    workoutFreq: p.workoutFreq as OnboardingAnswers['workoutFreq'],
    workoutType: (p.workoutType ?? 'mixed') as OnboardingAnswers['workoutType'],
    sleepHours: p.sleepHours,
    stressLevel: p.stressLevel as OnboardingAnswers['stressLevel'],
    cyclePhase: (p.cyclePhase ?? null) as OnboardingAnswers['cyclePhase'],
    macroPref: p.macroPref as OnboardingAnswers['macroPref'],
    cookingTime: p.cookingTime,
    deepScan,
    likedRecipes,
    cuisinePref: (p.cuisinePref === 'mixed' || p.cuisinePref === 'western') ? p.cuisinePref : 'local',
  };
}

const MAX_ATTEMPTS_PER_DAY = 2;
// 45s per poll chunk: GLM selection calls run 5-15s each (thinking off),
// so 1-3 days land per poll; the /api/plan request stays well under limits.
const STEP_BUDGET_MS = 45_000;
/** Weekly repetition cap the SELECTION layer also respects. */
const SELECTION_MAX_USES = 2;
const CANDIDATES_PER_SLOT = 8;

async function persist(profileId: string, plan: PlanResult): Promise<void> {
  await db.mealPlan.upsert({
    where: { profileId },
    update: {
      planJson: JSON.stringify(plan),
      engine: plan.engine,
      auditJson: plan.audit ? JSON.stringify(plan.audit) : null,
    },
    create: {
      profileId,
      planJson: JSON.stringify(plan),
      engine: plan.engine,
      auditJson: plan.audit ? JSON.stringify(plan.audit) : null,
    },
  });
}

/** Role/culture/diet-valid, repetition-aware candidates for one day. */
function candidatePool(recipes: R[], answers: OnboardingAnswers, pickedCount: Map<string, number>): CandidateDish[] {
  const liked = new Set(answers.likedRecipes ?? []);
  const out: CandidateDish[] = [];
  for (const slot of SLOT_ORDER) {
    const pool = recipes
      .filter((r) => r.mealType === slot && roleValidForSlot(r, slot) && (pickedCount.get(r.id) ?? 0) < SELECTION_MAX_USES)
      .sort((x, y) => scoreRecipe(y, answers, null, null) - scoreRecipe(x, answers, null, null))
      .slice(0, CANDIDATES_PER_SLOT);
    for (const r of pool) {
      out.push({
        id: r.id, name: r.name, slot, kcal: r.calories, p: r.protein, c: r.carbs, f: r.fat,
        tags: r.tagsParsed, country: r.country, liked: liked.has(r.id),
      });
    }
  }
  return out;
}

/** Deterministic day assembly from validated picks (portions = recipeToMeal). */
function buildDayFromPicks(
  picks: DayPick[],
  byId: Map<string, R>,
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  dayIdx: number,
  label?: string,
): DayPlan | null {
  const meals: Meal[] = [];
  for (const p of picks) {
    const r = byId.get(p.recipeId);
    const si = SLOT_ORDER.indexOf(p.slot);
    if (!r || si < 0) continue; // validated upstream — belt and braces
    const meal = recipeToMeal(r, p.slot, si, targets, answers, weather, dayIdx);
    if (p.why) meal.why = p.why;
    meals.push(meal);
  }
  if (meals.length < 3) return null;
  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories, protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
  return { day: dayIdx + 1, label: label ?? `Day ${dayIdx + 1}`, meals, totals };
}

function pickedCountsOf(drafts: (DayPlan | null)[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const d of drafts) for (const m of d?.meals ?? []) {
    if (m.recipeId) counts.set(m.recipeId, (counts.get(m.recipeId) ?? 0) + 1);
  }
  return counts;
}

/**
 * Advance the upgrade pipeline by one bounded chunk. Mutates and
 * persists `plan`; never throws outward (fail-open to the baseline).
 */
export async function advanceUpgrade(args: {
  profileId: string;
  plan: PlanResult;
  answers: OnboardingAnswers;
  targets: MacroTargets;
  weather: WeatherSnapshot | null;
}): Promise<void> {
  const { profileId, plan, answers, targets, weather } = args;
  const upg = plan.upgrade;
  if (!upg || upg.phase === 'done') return;
  if (upg.lockUntil && upg.lockUntil > Date.now()) return;

  // Claim the lock before doing any work so overlapping polls back off.
  upg.lockUntil = Date.now() + STEP_BUDGET_MS + 15_000;
  await persist(profileId, plan);

  const strategy: NutritionStrategy | null | undefined = plan.strategy;

  try {
    if (upg.phase === 'days') {
      const deadline = Date.now() + STEP_BUDGET_MS;
      const recipes = await loadFilteredRecipes(answers);
      const byId = new Map(recipes.map((r) => [r.id, r]));
      for (let i = 0; i < 7 && Date.now() < deadline; i++) {
        if (upg.drafts[i] || upg.attempts[i] >= MAX_ATTEMPTS_PER_DAY) continue;
        upg.attempts[i]++;
        const cands = candidatePool(recipes, answers, pickedCountsOf(upg.drafts));
        const sel = await selectDayWithAI(answers, targets, weather, i + 1, cands, {
          attemptTimeoutMs: 30_000,
          deadline: Math.min(deadline, Date.now() + 35_000),
        });
        if (sel) upg.drafts[i] = buildDayFromPicks(sel.picks, byId, answers, targets, weather, i, plan.days[i]?.label);
      }
      const finished = upg.drafts.every((d, i) => d !== null || upg.attempts[i] >= MAX_ATTEMPTS_PER_DAY);
      if (finished) upg.phase = 'audit';
      await persist(profileId, plan);
      if (upg.phase !== 'audit') return; // more days land on later polls
    }

    if (upg.phase === 'audit') {
      const drafts = upg.drafts;
      const aiDayCount = drafts.filter(Boolean).length;
      if (aiDayCount < 4) {
        console.warn(`[plan-upgrade] ${profileId}: only ${aiDayCount}/7 AI days — keeping DB plan`);
        upg.phase = 'done';
        delete plan.upgrade;
        await persist(profileId, plan);
        return;
      }

      const merged: DayPlan[] = plan.days.map((d, i) => drafts[i] ?? d);
      const recipesForCorrections = await loadFilteredRecipes(answers);
      const { days: auditedDays, audit } = await auditAndRepairPlan(merged, answers, targets, {
        correctDay: async (dayN, corrections) => {
          // re-SELECT with the audit's constraints — never free-text regeneration
          const byId = new Map(recipesForCorrections.map((r) => [r.id, r]));
          const flagged = corrections.map((c) => c.toLowerCase());
          const cands = candidatePool(recipesForCorrections, answers, pickedCountsOf(drafts))
            .filter((c) => !flagged.some((f) => f.includes(c.name.toLowerCase())));
          const sel = await selectDayWithAI(answers, targets, weather, dayN, cands, {
            corrections,
            attemptTimeoutMs: 30_000,
            deadline: Date.now() + 35_000,
          });
          return sel ? buildDayFromPicks(sel.picks, byId, answers, targets, weather, dayN - 1, plan.days[dayN - 1]?.label) : null;
        },
        fallbackDay: (dayN) => plan.days[dayN - 1] ?? null,
        budgetMs: STEP_BUDGET_MS,
      }, strategy ?? null);

      // QUALITY GATE — the structural promise is "29 gates before it reaches
      // your plate": an AI plan only ships if it passes the audit AND beats
      // the audited baseline it would replace. Measured 2026-09-18: without
      // this gate, upgrades shipped score-35 AI plans over score-80 baselines.
      const baselineScore = plan.audit?.score ?? 0;
      if (!audit.passed || audit.score < Math.max(baselineScore, 70)) {
        console.warn(`[plan-upgrade] ${profileId}: AI plan rejected (score ${audit.score} vs baseline ${baselineScore}) — keeping DB plan`);
        upg.phase = 'done';
        delete plan.upgrade;
        await persist(profileId, plan);
        return;
      }

      const aiPlan: PlanResult = {
        engine: 'ai',
        days: auditedDays,
        targets,
        weatherNote: plan.weatherNote,
        insight: plan.insight,
        audit,
        strategy,
      };
      upg.phase = 'done';
      delete plan.upgrade;
      Object.assign(plan, aiPlan);
      await persist(profileId, plan);
      console.log(`[plan-upgrade] ${profileId}: upgraded to engine=ai (audit score ${audit.score})`);
    }
  } catch (e) {
    console.warn(`[plan-upgrade] ${profileId}: step failed:`, e instanceof Error ? e.message : e);
    upg.lockUntil = Date.now() + 10_000; // brief backoff before the next poll retries
    await persist(profileId, plan).catch(() => undefined);
  }
}
