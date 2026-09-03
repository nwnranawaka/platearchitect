import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generatePlanWithAI } from '@/lib/ai-engine';
import { buildPlanFromDatabase } from '@/lib/plan-builder';
import type { OnboardingAnswers, WeatherSnapshot } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 120;

/**
 * POST /api/generate-plan
 * AI ENGINE: generates the 7-day NASM-standard plan from the
 * 15 assessment answers using the OpenAI-compatible endpoint.
 * Falls back to the global recipe database if AI is unavailable.
 */
export async function POST(req: NextRequest) {
  try {
    const { profileId } = (await req.json()) as { profileId?: string };
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });

    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    // Rehydrate answers + targets from profile
    const answers: OnboardingAnswers = {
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
    const targets = {
      calories: p.targetCalories, protein: p.proteinTarget,
      carbs: p.carbTarget, fat: p.fatTarget, water: p.waterTarget,
    };
    const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;

    // 1) Try the AI engine first
    let plan = await generatePlanWithAI(answers, targets, weather);

    // 2) Fallback: deterministic database composer
    if (!plan || plan.days.length < 7) {
      plan = await buildPlanFromDatabase(answers, targets, weather);
    }

    // persist
    await db.mealPlan.upsert({
      where: { profileId },
      update: { planJson: JSON.stringify(plan), engine: plan.engine },
      create: { profileId, planJson: JSON.stringify(plan), engine: plan.engine },
    });

    return NextResponse.json({ ok: true, engine: plan.engine });
  } catch (e) {
    console.error('[generate-plan] error', e);
    return NextResponse.json({ error: 'Plan generation failed' }, { status: 500 });
  }
}
