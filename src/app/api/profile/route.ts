import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { computeTargets, calcBMR, ACTIVITY_FACTOR, bmi, heatWaterBonusL, targetExplanation } from '@/lib/nasm';
import { hardStopReason, conditionNotes, conditionsOf, storedAllergyIds } from '@/lib/safety';
import { fetchWeatherForCity } from '@/lib/weather';
import { findCountry } from '@/lib/countries';
import { EMPTY_DEEP_SCAN, type ConditionSign, type MedicationFlag } from '@/lib/types';
import { readUserSession, mintUserSession, cookieOpts, USER_COOKIE } from '@/lib/social-auth';
import { normalizeEmail, EMAIL_RE } from '@/lib/email-normalize';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import type { OnboardingAnswers } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * POST /api/profile — persists the assessment (16-question NASM core + optional
 * 8-signal Deep Health Scan),
 * computes BMR/TDEE/macro targets and snapshots current weather.
 */
export async function POST(req: NextRequest) {
  try {
    // Audit 2026-11 (P1): the assessment is a 60-120s compute path —
    // blunt scripted flooding before touching the engine.
    if (!rateLimit(clientKey(req, 'profile'), 20, 10 * 60_000)) {
      return NextResponse.json({ error: 'Too many submissions — slow down and try again shortly' }, { status: 429 });
    }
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
      // canonical separated allergens → downstream-understood stored ids
      allergies: storedAllergyIds(Array.isArray(body.allergies) ? body.allergies : []),
      age: Number(body.age),
      gender: body.gender!,
      weightKg: Number(body.weightKg),
      heightCm: Number(body.heightCm),
      workoutFreq: body.workoutFreq!,
      workoutType: body.workoutType ?? (body.workoutFreq === 'sedentary' ? 'none' : 'mixed'),
      sleepHours: Number(body.sleepHours),
      stressLevel: body.stressLevel!,
      cyclePhase: body.gender === 'female' ? (body.cyclePhase ?? null) : null,
      macroPref: body.macroPref!,
      cookingTime: Number(body.cookingTime),
      likedRecipes: Array.isArray(body.likedRecipes)
        ? body.likedRecipes.filter((x): x is string => typeof x === 'string').slice(0, 12)
        : [],
      // contact + personalization (validated email; whatsapp normalized to digits)
      fullName: typeof body.fullName === 'string' && body.fullName.trim().length >= 2 ? body.fullName.trim().slice(0, 80) : null,
      email: typeof body.email === 'string' && EMAIL_RE.test(body.email.trim()) ? normalizeEmail(body.email).slice(0, 120) : null,
      whatsapp: typeof body.whatsapp === 'string' && body.whatsapp.trim() ? body.whatsapp.replace(/[^\d+]/g, '').slice(0, 20) : null,
      // AUDIT 2026-11 Phase 4: pregnancy guard input (drives the
      // maintenance-only engine protection) + explicit health-data consent
      pregnancy: body.pregnancy === 'pregnant' || body.pregnancy === 'breastfeeding' || body.pregnancy === 'no'
        ? (body.pregnancy as 'pregnant' | 'breastfeeding' | 'no')
        : null,
      // P0 safety intake (main flow) — drives the hard-stop gate below
      tryingToConceive: body.tryingToConceive === true,
      eatingDisorder: body.eatingDisorder === true,
      diabetesType: ['type1', 'type2', 'prediabetes', 'gestational', 'none', 'not_sure'].includes(body.diabetesType as string)
        ? body.diabetesType : null,
      medication: (Array.isArray(body.medication) ? body.medication : typeof body.medication === 'string' ? [body.medication] : [])
        .filter((x): x is MedicationFlag => typeof x === 'string') as MedicationFlag[],
      appetite: ['low', 'normal', 'high', 'variable'].includes(body.appetite as string) ? body.appetite : null,
      menopauseStatus: ['premenopausal', 'perimenopause', 'menopause', 'postmenopause', 'prefer_not_say'].includes(body.menopauseStatus as string)
        ? body.menopauseStatus : null,
      conditions: Array.isArray(body.conditions)
        ? body.conditions.filter((x): x is ConditionSign => typeof x === 'string')
        : undefined,
      consent: body.consent === true,
      cuisinePref: body.cuisinePref === 'mixed' || body.cuisinePref === 'western' ? body.cuisinePref : 'local',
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

    // Conditions asked in the main flow merge into the Deep Scan copy
    // (single stored list; 'none' only survives when nothing else does).
    const mergedConditions = conditionsOf(answers);
    answers.conditions = mergedConditions;
    answers.deepScan = {
      ...(answers.deepScan ?? EMPTY_DEEP_SCAN),
      conditions: mergedConditions.length ? mergedConditions
        : (Array.isArray(body.conditions) && body.conditions.includes('none')) || answers.deepScan?.conditions?.includes('none')
          ? ['none'] : [],
    };
    // Cycle phase does not apply at 55+ or in/after menopause.
    if (answers.age >= 55 || answers.menopauseStatus === 'menopause' || answers.menopauseStatus === 'postmenopause') {
      answers.cyclePhase = null;
    }

    // ── HARD STOP (P0): referral, no profile, no plan, no paywall ──
    const hardStop = hardStopReason(answers);
    if (hardStop) return NextResponse.json({ error: 'hard_stop', message: hardStop }, { status: 422 });

    // sanity clamps (age <18 already referred out above)
    if (answers.age > 90) return NextResponse.json({ error: 'Age must be 18–90' }, { status: 400 });
    if (answers.weightKg < 30 || answers.weightKg > 300) return NextResponse.json({ error: 'Weight out of range' }, { status: 400 });
    if (answers.heightCm < 120 || answers.heightCm > 230) return NextResponse.json({ error: 'Height out of range' }, { status: 400 });

    // enum guards — an unknown activity level / diet / goal previously fell
    // through to ACTIVITY_FACTOR[undefined] and stored NaN targets (V3
    // finding, live-repro'd locally). Fail closed with a 400 instead.
    if (!Object.prototype.hasOwnProperty.call(ACTIVITY_FACTOR, answers.workoutFreq)) {
      return NextResponse.json({ error: `Invalid activity level: ${answers.workoutFreq}` }, { status: 400 });
    }
    const VALID_DIETS = new Set(['omnivore', 'vegetarian', 'vegan', 'pescatarian', 'halal', 'keto']);
    const VALID_GOALS = new Set(['fat_loss', 'muscle_gain', 'maintenance']);
    if (!VALID_DIETS.has(answers.diet)) return NextResponse.json({ error: `Invalid diet: ${answers.diet}` }, { status: 400 });
    if (!VALID_GOALS.has(answers.goal)) return NextResponse.json({ error: `Invalid goal: ${answers.goal}` }, { status: 400 });
    if (answers.gender !== 'male' && answers.gender !== 'female') {
      return NextResponse.json({ error: `Invalid sex: ${answers.gender}` }, { status: 400 });
    }
    if (!['strength', 'cardio', 'hiit', 'mixed', 'none'].includes(answers.workoutType)) {
      return NextResponse.json({ error: `Invalid workout type: ${answers.workoutType}` }, { status: 400 });
    }
    if (!Number.isFinite(Number(body.sleepHours)) || Number(body.sleepHours) < 3 || Number(body.sleepHours) > 12) {
      return NextResponse.json({ error: 'Sleep hours must be 3–12' }, { status: 400 });
    }

    const targets = computeTargets(answers);

    // a pending social-login session adopts this new profile (email/name
    // from the provider win over blanks)
    const session = await readUserSession(req);
    let authProvider: string | null = null;
    let rebindCookie = false; // pending identity that adopted an EXISTING profile
    if (session?.kind === 'pending') {
      authProvider = session.provider;
      if (!answers.fullName && session.name) answers.fullName = session.name;
      if (!answers.email && session.email) answers.email = session.email;
    }
    if (answers.email) answers.email = normalizeEmail(answers.email);

    // ── ONE HUMAN, ONE ACCOUNT ──────────────────────────────────
    // bound session + re-assessment → UPDATE their profile (never duplicate).
    // pending session whose (normalized) email matches an existing profile →
    // log them into it instead of creating a second account. Verified
    // providers (google/facebook) always match; an unverified 'email'
    // session may only adopt profiles that were themselves created via the
    // unverified path (email/null auth) — no silent takeover of
    // social-verified accounts.
    let existing: { id: string } | null = null;
    if (session?.kind === 'bound') {
      existing = await db.profile.findUnique({ where: { id: session.profileId }, select: { id: true } });
    } else if (session?.kind === 'pending' && answers.email) {
      const match = await db.profile.findFirst({
        where: { email: answers.email },
        orderBy: { createdAt: 'desc' },
        select: { id: true, authProvider: true },
      });
      // AUDIT 2026-11 P0-1: provider-verified identities always bind; an
      // email-native session binds onto an existing profile ONLY after the
      // mailbox code check (session.verified) — knowledge of the email
      // address alone can never adopt someone else's profile here either.
      const providerVerified = session.provider === 'google' || session.provider === 'facebook';
      const mailboxVerified = session.provider === 'email' && session.verified === true;
      if (match && (providerVerified || (mailboxVerified && (match.authProvider === null || match.authProvider === 'email')))) {
        existing = match;
        rebindCookie = true;
      }
    }

    // CITY-level weather (geocoded; falls back to country coords) — one
    // retry so a transient weather-service blip never drops the heat bonus
    const c = findCountry(answers.country);
    let weather = c ? await fetchWeatherForCity(answers.city, answers.country, c.lat, c.lon) : null;
    if (!weather && c) {
      await new Promise((r) => setTimeout(r, 600));
      weather = await fetchWeatherForCity(answers.city, answers.country, c.lat, c.lon);
    }

    // WHO heat hydration: hot city (El Niño / heat-wave days) → raise the
    // water target above the 35 ml/kg baseline. The user sees the honest
    // number their climate demands (e.g. 2.6 L → 3.6 L at 33 °C).
    if (weather?.temperature != null) {
      targets.water = Math.round((targets.water + heatWaterBonusL(weather.temperature)) * 10) / 10;
    }

    const payload = {
      goal: answers.goal,
      country: answers.country,
      city: answers.city,
      // AUDIT Phase 4: guard input + explicit consent timestamp (privacy
      // page promises consent-based processing of health answers)
      pregnancy: answers.pregnancy ?? null,
      ...(answers.consent ? { consentAt: new Date() } : {}),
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
        // safety intake rides inside the deepScan JSON so generate-plan
        // can re-apply the hard-stop gate without a schema migration
        deepScan: JSON.stringify({
          ...answers.deepScan,
          _safety: {
            tryingToConceive: answers.tryingToConceive ?? false,
            eatingDisorder: answers.eatingDisorder ?? false,
            diabetesType: answers.diabetesType ?? null,
            medication: answers.medication ?? [],
            appetite: answers.appetite ?? null,
            menopauseStatus: answers.menopauseStatus ?? null,
            conditions: answers.conditions ?? [],
          },
        }),
        likedRecipes: JSON.stringify(answers.likedRecipes ?? []),
        fullName: answers.fullName ?? null,
        email: answers.email ?? null,
        whatsapp: answers.whatsapp ?? null,
        cuisinePref: answers.cuisinePref ?? 'local',
        // Real NASM chain: Mifflin-St Jeor BMR → TDEE via activity factor.
        // (Previously both columns were back-derived from the target, so
        // `bmr` stored TDEE — flagged by the independent plan audit.)
        bmr: calcBMR(answers.age, answers.gender, answers.weightKg, answers.heightCm),
        tdee: Math.round(calcBMR(answers.age, answers.gender, answers.weightKg, answers.heightCm) * ACTIVITY_FACTOR[answers.workoutFreq]),
      targetCalories: targets.calories,
      proteinTarget: targets.protein,
      carbTarget: targets.carbs,
      fatTarget: targets.fat,
      waterTarget: targets.water,
      weather: weather ? JSON.stringify(weather) : null,
    };

    // existing identity → UPDATE their profile; new user → CREATE
    const profile = existing
      ? await db.profile.update({ where: { id: existing.id }, data: payload })
      : await db.profile.create({ data: { ...payload, authProvider } });

    const explanation = targetExplanation(answers);
    const res = NextResponse.json({
      profileId: profile.id,
      targets,
      weather,
      bmi: bmi(answers.weightKg, answers.heightCm),
      resumed: !!existing,
      notes: [...new Set([...conditionNotes(answers.conditions), ...explanation.notes])],
      explanation,
    });
    // A pending identity just adopted this (new or existing) profile — bind
    // the session cookie so returning visits (and cross-device logins)
    // restore the plan instead of looping back through registration.
    if (session?.kind === 'pending' || rebindCookie) {
      res.cookies.set(USER_COOKIE, await mintUserSession({ profileId: profile.id }), cookieOpts(30 * 86400));
    }
    return res;
  } catch (e) {
    console.error('[profile] error', e);
    return NextResponse.json({ error: 'Failed to save assessment' }, { status: 500 });
  }
}
