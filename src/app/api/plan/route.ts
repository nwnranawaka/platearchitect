import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { PlanResult, WeatherSnapshot } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * GET /api/plan?profileId=xxx
 * Returns the generated plan + profile summary.
 * Unpaid users receive a blurredPreview (first 3 dishes) — the
 * full 7-day plan unlocks after checkout.
 */
export async function GET(req: NextRequest) {
  const profileId = req.nextUrl.searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });

  const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
  if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

  const plan: PlanResult | null = p.plan ? JSON.parse(p.plan.planJson) : null;
  const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;

  const profileSummary = {
    id: p.id,
    goal: p.goal, country: p.country, city: p.city, diet: p.diet,
    allergies: JSON.parse(p.allergies) as string[],
    age: p.age, gender: p.gender, weightKg: p.weightKg, heightCm: p.heightCm,
    workoutFreq: p.workoutFreq, workoutType: p.workoutType,
    sleepHours: p.sleepHours, stressLevel: p.stressLevel,
    cyclePhase: p.cyclePhase, macroPref: p.macroPref, cookingTime: p.cookingTime,
    targetCalories: p.targetCalories, proteinTarget: p.proteinTarget,
    carbTarget: p.carbTarget, fatTarget: p.fatTarget, waterTarget: p.waterTarget,
    isPaid: p.isPaid,
  };

  // Paywall teaser: day 1, first 3 meals only + audit badge data
  const blurredPreview = plan
    ? {
        engine: plan.engine,
        insight: plan.insight,
        weatherNote: plan.weatherNote,
        targets: plan.targets,
        audit: plan.audit ?? null,
        sampleMeals: plan.days[0]?.meals.slice(0, 3).map((m) => ({
          slot: m.slot, name: m.name, emoji: m.emoji, calories: m.calories, protein: m.protein,
        })) ?? [],
        lockedDays: Math.max(0, plan.days.length - 1),
      }
    : null;

  return NextResponse.json({
    profile: profileSummary,
    weather,
    engine: p.plan?.engine ?? null,
    plan: p.isPaid ? plan : null,
    blurredPreview,
  });
}
