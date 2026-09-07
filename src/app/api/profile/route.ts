import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { computeTargets, bmi } from '@/lib/nasm';
import { fetchWeather } from '@/lib/weather';
import { findCountry } from '@/lib/countries';
import { EMPTY_DEEP_SCAN } from '@/lib/types';
import type { OnboardingAnswers } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * POST /api/profile — persists the assessment (16-question NASM core + optional
 * 8-signal Deep Health Scan),
 * computes BMR/TDEE/macro targets and snapshots current weather.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<OnboardingAnswers>;

    // ── validation (core answers, server-side — scan is optional) ──
    const required: (keyof OnboardingAnswers)[] = [
      'goal', 'country', 'city', 'diet', 'age', 'gender', 'weightKg',
      'heightCm', 'workoutFreq', 'sleepHours', 'stressLevel', 'macroPref', 'cookingTime',
    ];
    for (const k of required) {
      if (body[k] === undefined || body[k] === null || body[k] === '') {
        return NextResponse.json({ error: `Missing answer: ${k}` }, { status: 400 });
      }
    }

    const answers: OnboardingAnswers = {
      goal: body.goal!,
      country: body.country!,
      city: body.city!,
      diet: body.diet!,
      allergies: Array.isArray(body.allergies) ? body.allergies : [],
      age: Number(body.age),
      gender: body.gender!,
      weightKg: Number(body.weightKg),
      heightCm: Number(body.heightCm),
      workoutFreq: body.workoutFreq!,
      workoutType: body.workoutType ?? 'mixed',
      sleepHours: Number(body.sleepHours),
      stressLevel: body.stressLevel!,
      cyclePhase: body.gender === 'female' ? (body.cyclePhase ?? null) : null,
      macroPref: body.macroPref!,
      cookingTime: Number(body.cookingTime),
      // Deep Health Scan — normalize every signal defensively (all optional)
      deepScan: body.deepScan && typeof body.deepScan === 'object' ? {
        ...EMPTY_DEEP_SCAN,
        ...body.deepScan,
        mood: Array.isArray(body.deepScan.mood) ? body.deepScan.mood : [],
        digestion: Array.isArray(body.deepScan.digestion) ? body.deepScan.digestion : [],
        exposome: Array.isArray(body.deepScan.exposome) ? body.deepScan.exposome : [],
        conditions: Array.isArray(body.deepScan.conditions) ? body.deepScan.conditions : [],
      } : EMPTY_DEEP_SCAN,
    };

    // sanity clamps
    if (answers.age < 14 || answers.age > 90) return NextResponse.json({ error: 'Age must be 14–90' }, { status: 400 });
    if (answers.weightKg < 30 || answers.weightKg > 300) return NextResponse.json({ error: 'Weight out of range' }, { status: 400 });
    if (answers.heightCm < 120 || answers.heightCm > 230) return NextResponse.json({ error: 'Height out of range' }, { status: 400 });

    const targets = computeTargets(answers);

    // weather snapshot for the chosen city (best effort)
    const c = findCountry(answers.country);
    const weather = c ? await fetchWeather(c.lat, c.lon) : null;

    const profile = await db.profile.create({
      data: {
        goal: answers.goal,
        country: answers.country,
        city: answers.city,
        diet: answers.diet,
        allergies: JSON.stringify(answers.allergies),
        age: answers.age,
        gender: answers.gender,
        weightKg: answers.weightKg,
        heightCm: answers.heightCm,
        workoutFreq: answers.workoutFreq,
        workoutType: answers.workoutType,
        sleepHours: answers.sleepHours,
        stressLevel: answers.stressLevel,
        cyclePhase: answers.cyclePhase,
        macroPref: answers.macroPref,
        cookingTime: answers.cookingTime,
        deepScan: JSON.stringify(answers.deepScan),
        bmr: Math.round(targets.calories / (answers.goal === 'fat_loss' ? 0.8 : answers.goal === 'muscle_gain' ? 1.1 : 1)),
        tdee: Math.round(targets.calories / (answers.goal === 'fat_loss' ? 0.8 : answers.goal === 'muscle_gain' ? 1.1 : 1)),
        targetCalories: targets.calories,
        proteinTarget: targets.protein,
        carbTarget: targets.carbs,
        fatTarget: targets.fat,
        waterTarget: targets.water,
        weather: weather ? JSON.stringify(weather) : null,
      },
    });

    return NextResponse.json({
      profileId: profile.id,
      targets,
      weather,
      bmi: bmi(answers.weightKg, answers.heightCm),
    });
  } catch (e) {
    console.error('[profile] error', e);
    return NextResponse.json({ error: 'Failed to save assessment' }, { status: 500 });
  }
}
