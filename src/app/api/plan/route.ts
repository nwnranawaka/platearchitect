import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { advanceUpgrade, rehydrateAnswersFromProfile } from '@/lib/plan-upgrade';
import { buildNutritionStrategy } from '@/lib/vital-signals';
import type { PlanResult, WeatherSnapshot } from '@/lib/types';
import { resolveEntitlement } from '@/lib/entitlement';

export const runtime = 'nodejs';

/**
 * GET /api/plan?profileId=xxx
 * Returns the generated plan + profile summary.
 * Unpaid users receive a blurredPreview (first 3 dishes) — the
 * full 7-day plan unlocks after checkout.
 *
 * While a resumable AI upgrade is in flight, each poll advances it by
 * one bounded chunk (~20s) — see lib/plan-upgrade.ts.
 */
export async function GET(req: NextRequest) {
  const profileId = req.nextUrl.searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
  // AUDIT P0-2: a bound session may only read its own plan/health summary.
  if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
  if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

  const plan: PlanResult | null = p.plan ? JSON.parse(p.plan.planJson) : null;
  const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;

  // Drive the resumable AI upgrade (lock-protected, fail-open). Only after
  // the reveal window: early polls (generating screen) must return the
  // audited baseline instantly; the upgrade lands during paywall browsing.
  if (plan && plan.engine !== 'ai' && plan.upgrade && plan.upgrade.phase !== 'done') {
    if (Date.now() - plan.upgrade.startedAt > 45_000) {
      try {
        const answers = rehydrateAnswersFromProfile(p);
        const targets = {
          calories: p.targetCalories, protein: p.proteinTarget,
          carbs: p.carbTarget, fat: p.fatTarget, water: p.waterTarget,
        };
        const strategy = plan.strategy ?? buildNutritionStrategy(answers.deepScan, answers, weather);
        if (strategy && !plan.strategy) plan.strategy = strategy;
        await advanceUpgrade({ profileId, plan, answers, targets, weather });
      } catch (e) {
        console.warn('[plan] upgrade advance skipped:', e instanceof Error ? e.message : e);
      }
    }
  }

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
    bmr: p.bmr, tdee: p.tdee,
    isPaid: resolveEntitlement(p),
    planTier: p.planTier, currentPeriodEnd: p.currentPeriodEnd, guaranteeEndsAt: p.guaranteeEndsAt,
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
    plan: resolveEntitlement(p) ? plan : null,
    blurredPreview,
  });
}
