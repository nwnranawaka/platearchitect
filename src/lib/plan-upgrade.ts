// ─────────────────────────────────────────────────────────────
// RESUMABLE PLAN UPGRADE — serverless-safe background pipeline.
//
// Workers cancel floating promises and cap waitUntil at ~30s after
// the response, but the AI upgrade needs 60-90s. The client polls
// /api/plan every few seconds by design, so the upgrade runs as a
// STATE MACHINE driven by those polls: each request advances the
// pipeline by one bounded chunk (~20s) and persists progress —
//
//   days → (7 AI drafts, one per poll) → audit → engine flips 'ai'
//
// A persisted lock prevents overlapping polls from double-running.
// Failure never blocks delivery: the audited database baseline is
// already live, and any failed day keeps its baseline day.
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { generateDayWithAI, normalizeDay } from '@/lib/ai-engine';
import { auditAndRepairPlan } from '@/lib/audit-engine';
import {
  EMPTY_DEEP_SCAN,
  type DayPlan,
  type DeepScanAnswers,
  type MacroTargets,
  type NutritionStrategy,
  type OnboardingAnswers,
  type PlanResult,
  type PlanUpgradeState,
  type WeatherSnapshot,
} from '@/lib/types';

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
// 45s per poll chunk: external GLM day drafts run 5-20s each (thinking off),
// so 1-3 days land per poll; the /api/plan request stays well under limits.
const STEP_BUDGET_MS = 45_000;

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
      for (let i = 0; i < 7 && Date.now() < deadline; i++) {
        if (upg.drafts[i] || upg.attempts[i] >= MAX_ATTEMPTS_PER_DAY) continue;
        upg.attempts[i]++;
        const r = await generateDayWithAI(answers, targets, weather, i + 1, {
            attemptTimeoutMs: 30_000,
            deadline: Math.min(deadline, Date.now() + 35_000),
            strategy: strategy ?? null,
          });
        if (r) upg.drafts[i] = normalizeDay(r.meals, i + 1, plan.days[i]?.label);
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
      const { days: auditedDays, audit } = await auditAndRepairPlan(merged, answers, targets, {
        correctDay: async (dayN, corrections) => {
          const r = await generateDayWithAI(answers, targets, weather, dayN, {
            corrections,
            attemptTimeoutMs: 30_000,
            deadline: Date.now() + 35_000,
            strategy: strategy ?? null,
          });
          return r ? normalizeDay(r.meals, dayN, plan.days[dayN - 1]?.label) : null;
        },
        fallbackDay: (dayN) => plan.days[dayN - 1] ?? null,
        budgetMs: STEP_BUDGET_MS,
      }, strategy ?? null);

      // QUALITY GATE — the structural promise is "27 gates before it reaches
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
