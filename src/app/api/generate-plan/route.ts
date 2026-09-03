import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generatePlanWithAIParallel, normalizeDay } from '@/lib/ai-engine';
import { buildPlanFromDatabase } from '@/lib/plan-builder';
import type { OnboardingAnswers, PlanResult, WeatherSnapshot, DayPlan } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 120;

/**
 * POST /api/generate-plan — FAST, non-blocking architecture:
 *
 *   1. If a complete plan already exists  → return instantly.
 *   2. Otherwise build the deterministic DB baseline (usually < 2s),
 *      persist it, and return immediately → the client can proceed.
 *   3. Kick off the AI upgrade in the BACKGROUND: 7 parallel per-day
 *      calls (~9s each, ~15-25s wall time). When >= 4 days succeed,
 *      the stored plan is upgraded in-place to engine 'ai' (failed
 *      days keep their baseline day, so the plan is always 7 days).
 *
 * The old design awaited one giant 16k-token AI call for up to 100s —
 * mobile clients sat frozen on the loading screen and often dropped
 * the request entirely.
 */

// Dedup: one in-flight AI upgrade per profile
const inflight = new Map<string, Promise<void>>();

function rehydrateAnswers(p: {
  goal: string; country: string; city: string; diet: string; allergies: string;
  age: number; gender: string; weightKg: number; heightCm: number;
  workoutFreq: string; workoutType: string | null; sleepHours: number;
  stressLevel: string; cyclePhase: string | null; macroPref: string; cookingTime: number;
}): OnboardingAnswers {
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
  };
}

async function upgradeWithAI(
  profileId: string,
  answers: OnboardingAnswers,
  targets: { calories: number; protein: number; carbs: number; fat: number; water: number },
  weather: WeatherSnapshot | null,
  baseline: PlanResult,
): Promise<void> {
  if (inflight.has(profileId)) return;
  const job = (async () => {
    try {
      const res = await generatePlanWithAIParallel(answers, targets, weather);
      console.log(`[generate-plan] AI parallel done for ${profileId}: ${res.aiDayCount}/7 days`);

      if (res.aiDayCount >= 4) {
        const days: DayPlan[] = baseline.days.map((d, i) => {
          const raw = res.dayMeals[i];
          return raw && raw.length >= 3 ? normalizeDay(raw, i + 1, d.label) : d;
        });
        const aiPlan: PlanResult = {
          engine: 'ai',
          days,
          targets,
          weatherNote: baseline.weatherNote,
          insight: res.insights[0] ?? baseline.insight,
        };
        await db.mealPlan.upsert({
          where: { profileId },
          update: { planJson: JSON.stringify(aiPlan), engine: 'ai' },
          create: { profileId, planJson: JSON.stringify(aiPlan), engine: 'ai' },
        });
        console.log(`[generate-plan] plan upgraded to engine=ai for ${profileId}`);
      } else {
        console.warn(`[generate-plan] AI upgrade insufficient (${res.aiDayCount}/7) — keeping DB plan`);
      }
    } catch (e) {
      console.error('[generate-plan] AI upgrade failed:', e);
    } finally {
      inflight.delete(profileId);
    }
  })();
  inflight.set(profileId, job);
}

export async function POST(req: NextRequest) {
  try {
    const { profileId } = (await req.json()) as { profileId?: string };
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });

    const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    const answers = rehydrateAnswers(p);
    const targets = {
      calories: p.targetCalories, protein: p.proteinTarget,
      carbs: p.carbTarget, fat: p.fatTarget, water: p.waterTarget,
    };
    const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;

    // 1) Complete plan already stored? return instantly (also re-kick the
    //    AI upgrade if it's still a DB plan and no job is running).
    const existing: PlanResult | null = p.plan ? JSON.parse(p.plan.planJson) : null;
    if (existing && existing.days.length === 7) {
      if (existing.engine !== 'ai') {
        void upgradeWithAI(profileId, answers, targets, weather, existing);
        return NextResponse.json({ ok: true, engine: existing.engine, upgrading: true });
      }
      return NextResponse.json({ ok: true, engine: 'ai', upgrading: false });
    }

    // 2) Fast deterministic baseline (usually < 2s) — the user sees a full
    //    plan even if the AI never finishes.
    const baseline = await buildPlanFromDatabase(answers, targets, weather);
    await db.mealPlan.upsert({
      where: { profileId },
      update: { planJson: JSON.stringify(baseline), engine: 'database' },
      create: { profileId, planJson: JSON.stringify(baseline), engine: 'database' },
    });

    // 3) Fire-and-forget AI upgrade — never blocks the response
    void upgradeWithAI(profileId, answers, targets, weather, baseline);

    return NextResponse.json({ ok: true, engine: 'database', upgrading: true });
  } catch (e) {
    console.error('[generate-plan] error', e);
    return NextResponse.json({ error: 'Plan generation failed' }, { status: 500 });
  }
}
