// ─────────────────────────────────────────────────────────────
// NASM STANDARD MACRO ENGINE
// Mifflin-St Jeor BMR → TDEE (activity factor) → goal adjustment
// → macro split honoring user preference + NASM protein floors.
// References: NASM Certified Nutrition Coach (CNC) guidelines.
// ─────────────────────────────────────────────────────────────
import { MacroPref, MacroTargets, OnboardingAnswers, WorkoutFreq } from './types';
import { signalTargetPlan, applyWaterAdjustment } from './vital-signals';

const ACTIVITY_FACTOR: Record<WorkoutFreq, number> = {
  sedentary: 1.2,   // desk job, little exercise
  '1_2': 1.375,     // 1–2 sessions / week (light)
  '3_4': 1.55,      // 3–4 sessions / week (moderate)
  '5_6': 1.725,     // 5–6 sessions / week (very active)
  athlete: 1.9,     // 2x/day or physical job
};

export { ACTIVITY_FACTOR };

export const WORKOUT_FREQ_LABEL: Record<WorkoutFreq, string> = {
  sedentary: 'Sedentary · little exercise',
  '1_2': 'Light · 1–2 workouts / week',
  '3_4': 'Moderate · 3–4 workouts / week',
  '5_6': 'Very active · 5–6 workouts / week',
  athlete: 'Athlete · 2x per day',
};

/** Mifflin-St Jeor Basal Metabolic Rate */
export function calcBMR(age: number, gender: string, weightKg: number, heightCm: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === 'male' ? base + 5 : base - 161);
}

/** Adjusted macro split: goal-first, then preference override, with NASM protein floors. */
function macroSplit(goal: string, pref: MacroPref, weightKg: number): { p: number; c: number; f: number } {
  // preference presets (must sum to 1)
  const presets: Record<MacroPref, { p: number; c: number; f: number }> = {
    balanced: { p: 0.30, c: 0.40, f: 0.30 },
    high_protein: { p: 0.42, c: 0.30, f: 0.28 },
    low_carb: { p: 0.38, c: 0.20, f: 0.42 },
    keto: { p: 0.28, c: 0.05, f: 0.67 },
  };

  const goalSplit: Record<string, { p: number; c: number; f: number }> = {
    fat_loss: { p: 0.40, c: 0.32, f: 0.28 },
    muscle_gain: { p: 0.30, c: 0.45, f: 0.25 },
    maintenance: { p: 0.30, c: 0.40, f: 0.30 },
  };

  // User preference wins for keto/low-carb; goal split otherwise blends with preference
  if (pref === 'keto') return presets.keto;
  if (pref === 'low_carb') return presets.low_carb;
  if (pref === 'high_protein') return presets.high_protein;
  return goalSplit[goal] ?? presets.balanced;
}

export function computeTargets(a: OnboardingAnswers): MacroTargets {
  const bmr = calcBMR(a.age, a.gender, a.weightKg, a.heightCm);
  const tdee = Math.round(bmr * ACTIVITY_FACTOR[a.workoutFreq]);

  // ── AUDIT 2026-11: VULNERABLE-POPULATION GUARDS (Phase 4) ────────────
  // A general-wellness product must not generate deficit or therapeutic-
  // restriction targets for: pregnancy/breastfeeding, minors (<18), a
  // BMI < 17.5 (underweight / elevated eating-disorder risk), or users
  // reporting kidney disease (renal diets are physician-managed). For
  // these groups the target is held at honest MAINTENANCE, keto-style
  // restriction and carb-trim protocols are disabled, and protein is
  // kept in a conservative band. Notes are surfaced to the client.
  const pregnant = a.pregnancy === 'pregnant';
  const breastfeeding = a.pregnancy === 'breastfeeding';
  const minor = a.age < 18;
  const underweight = bmi(a.weightKg, a.heightCm) < 17.5;
  const kidney = Array.isArray(a.deepScan?.conditions) && a.deepScan!.conditions.includes('kidney_disease');
  const protectedGroup = pregnant || breastfeeding || minor || underweight || kidney;
  const effGoal = protectedGroup ? 'maintenance' : a.goal;
  const effPref: MacroPref = protectedGroup && (a.macroPref === 'keto' || a.macroPref === 'low_carb') ? 'balanced' : a.macroPref;

  // Goal energy adjustment (skipped entirely for protected groups)
  let target = tdee;
  if (!protectedGroup) {
    if (a.goal === 'fat_loss') target = Math.round(tdee * 0.80);          // ~20% deficit
    else if (a.goal === 'muscle_gain') target = Math.round(tdee * 1.10);  // ~10% surplus
  }

  // Deep Scan signal: long-haul recovery overrides any deficit/surplus.
  // Post-viral fatigue + calorie deficits reliably deepen fatigue — energy
  // is held at maintenance until the client stabilizes (BDA long-COVID guidance).
  const signalPlan = signalTargetPlan(a.deepScan);
  if (signalPlan.some((s) => s.kind === 'maintenance_override')) target = tdee;

  // Safety floor: never below 1.1× BMR
  target = Math.max(target, Math.round(bmr * 1.1));

  // Luteal/menstrual phase: NASM notes slight metabolic bump — +80 kcal, prioritize iron & magnesium
  if (a.cyclePhase === 'luteal' || a.cyclePhase === 'menstrual') target += 80;

  // Sleep debt & high stress → protect lean mass with extra protein floor (0.2 g/kg bump)
  // Vegan whole-food reality (re-measured on the V3.1 170-recipe pool with the
  // soya/mung/kadala anchors: plant days land ~1.1-1.5 g/kg even with the
  // builder's protein top-up pass): floor 1.35 g/kg, cap 1.7 g/kg — still
  // NASM/ACSM adequate — so targets match what real plant plates can deliver
  // inside the audited band.
  const perKgFloor = protectedGroup
    ? (minor ? 1.0 : kidney ? 0.9 : 1.1)
    : a.diet === 'vegan' ? 1.35 : a.diet === 'vegetarian' && effGoal === 'fat_loss' ? 1.6 : effGoal === 'fat_loss' ? 1.8 : effGoal === 'muscle_gain' ? 2.0 : 1.6;
  const proteinFloor = a.weightKg * perKgFloor
    + (!protectedGroup && (a.sleepHours < 6 || a.stressLevel === 'high') ? a.weightKg * 0.2 : 0);

  const split = macroSplit(effGoal, effPref, a.weightKg);
  let protein = Math.round((target * split.p) / 4);
  let fat = Math.round((target * split.f) / 9);
  let carbs = Math.round((target * split.c) / 4);

  // Enforce protein floor by stealing calories from carbs (never below floor)
  if (protein < proteinFloor) {
    protein = Math.round(proteinFloor);
    const deficitKcal = protein * 4 - target * split.p;
    carbs = Math.max(20, carbs - Math.round(deficitKcal / 4));
  }

  // ACSM/NASM protein ceiling: percentages alone can push protein above what
  // is useful or achievable (e.g. 40% of 2100 kcal = 212 g). Cap at g/kg and
  // reassign the surplus calories to carbs (60%) and fat (40%). Vegan clients
  // cap at 1.7 g/kg — above that, whole-food plant plans cannot land inside
  // the audited ≥90% delivery band without protein supplements (a separate
  // coach decision, not a silent meal-plan assumption).
  // Protected groups cap lower: 1.5 g/kg (pregnancy/breastfeeding/kidney),
  // 1.6 g/kg for minors — growth and renal load are not protein-max games.
  const perKgCap = protectedGroup
    ? (minor ? 1.6 : kidney ? 1.0 : 1.5)
    : a.diet === 'vegan' ? 1.7 : a.diet === 'vegetarian' && effGoal === 'fat_loss' ? 1.55 : effGoal === 'muscle_gain' ? 2.0 : 2.2;
  const proteinCap = a.weightKg * perKgCap
    + (!protectedGroup && (a.sleepHours < 6 || a.stressLevel === 'high') ? a.weightKg * 0.2 : 0);
  if (protein > proteinCap) {
    const surplusKcal = (protein - proteinCap) * 4;
    protein = Math.round(proteinCap);
    carbs += Math.round((surplusKcal * 0.6) / 4);
    fat += Math.round((surplusKcal * 0.4) / 9);
  }

  // ENERGY-EXPRESSIBILITY cap (V3.1): protein above 35% of target calories
  // cannot be delivered by real mixed plates inside the audited calorie
  // band — the 2026-10-21 reproduction showed g/kg-legal targets of
  // 40+ g protein per 100 kcal driving permanent PROTEIN_BAND majors
  // (73–104 g delivered vs 156 g). 35% is the top of the accepted
  // high-protein range; surplus calories return to carbs (60%) / fat (40%).
  const proteinEnergyCap = Math.floor((target * 0.35) / 4);
  if (protein > proteinEnergyCap) {
    const surplusKcal = (protein - proteinEnergyCap) * 4;
    protein = proteinEnergyCap;
    carbs += Math.round((surplusKcal * 0.6) / 4);
    fat += Math.round((surplusKcal * 0.4) / 9);
  }

  // Keto guardrail: keep carbs ≤ 30 g — never for protected groups
  // (ketogenic restriction is a therapeutic diet, not a wellness default).
  if (!protectedGroup && (effPref === 'keto' || a.diet === 'keto')) carbs = Math.min(carbs, 30);

  // Deep Scan carb trims (PCOS / blood-sugar management) — calories kept
  // by nudging the remainder to fat (low-GI patterns lean on satiating fat).
  // Skipped for protected groups: carbohydrate restriction is not
  // appropriate in pregnancy, for minors, or underweight recovery.
  if (!protectedGroup) {
    for (const s of signalPlan) {
      if (s.kind === 'carb_trim_pct') {
        const trim = Math.round(carbs * (s.pct / 100));
        carbs = Math.max(40, carbs - trim);
        fat += Math.round((trim * 4) / 9);
      }
    }
  }

  let water = applyWaterAdjustment(
    Math.round(a.weightKg * 0.035 * 10) / 10, // ~35 ml/kg (NASM hydration)
    a.deepScan,
  );
  // Lactation fluid demand: +0.7 L/day (≈ milk output; EFSA).
  if (breastfeeding) water = Math.round((water + 0.7) * 10) / 10;

  return {
    calories: target,
    protein,
    carbs,
    fat,
    water,
  };
}

/**
 * Heat hydration bonus (WHO guidance: add 0.5–1 L/day in high heat; more in
 * extreme heat waves — e.g. El Niño conditions). Applied on top of the
 * 35 ml/kg baseline when the user's city is hot, so plans stay realistic
 * in a Sri Lankan summer or a heat event.
 */
export function heatWaterBonusL(tempC: number | null | undefined): number {
  if (tempC == null) return 0;
  if (tempC >= 35) return 1.5;
  if (tempC >= 33) return 1.0;
  if (tempC >= 31) return 0.7;
  if (tempC >= 29) return 0.4;
  return 0;
}

/** True when the day needs the heat protocol (El Niño / heat-wave focus). */
export function isHeatDay(tempC: number | null | undefined): boolean {
  return typeof tempC === 'number' && tempC >= 31;
}

/** Human-readable notes about signal- and guard-driven target changes
 *  (report-facing). AUDIT 2026-11: vulnerable-population guards surface
 *  their reason here so the client always sees WHY the plan is held at
 *  maintenance. */
export function targetAdjustNotes(a: OnboardingAnswers): { calories: number; note: string }[] {
  const notes = signalTargetPlan(a.deepScan).map((s) => ({ calories: 0, note: s.reason }));
  if (a.pregnancy === 'pregnant') {
    notes.unshift({ calories: 0, note: 'Pregnancy: targets held at maintenance — no calorie deficit is provided. Pregnancy energy and micronutrient needs are individual; review this plan with your doctor or a registered dietitian.' });
  } else if (a.pregnancy === 'breastfeeding') {
    notes.unshift({ calories: 0, note: 'Breastfeeding: targets held at maintenance (+0.7 L water for milk output). Review energy needs with your care provider.' });
  }
  if (a.age < 18) {
    notes.unshift({ calories: 0, note: 'Under 18: plans are maintenance-only with conservative protein — growing bodies are never put in a deficit here. A pediatric professional should guide any weight change.' });
  }
  if (bmi(a.weightKg, a.heightCm) < 17.5) {
    notes.unshift({ calories: 0, note: 'Your BMI is below the healthy range. Deficit plans are not provided — please work with a healthcare professional on weight goals.' });
  }
  if (Array.isArray(a.deepScan?.conditions) && a.deepScan!.conditions.includes('kidney_disease')) {
    notes.unshift({ calories: 0, note: 'Kidney disease: maintenance-only with moderate protein — a renal diet (protein, potassium, phosphorus limits) must be managed by your care team.' });
  }
  return notes;
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export const GOAL_LABEL: Record<string, string> = {
  fat_loss: 'Fat Loss',
  muscle_gain: 'Muscle Gain',
  maintenance: 'Maintenance',
};

export const DIET_LABEL: Record<string, string> = {
  vegan: 'Vegan',
  vegetarian: 'Vegetarian',
  pescatarian: 'Pescatarian',
  omnivore: 'Omnivore',
  halal: 'Halal',
  keto: 'Keto',
};

/** Cycle-phase nutrition insight (used in plan insight + weather note) */
export function cycleInsight(phase: string | null): string | null {
  switch (phase) {
    case 'menstrual':
      return 'Menstrual phase: iron needs peak — plan emphasizes iron-rich foods (lentils, red meat, leafy greens) with vitamin-C pairings to boost absorption.';
    case 'follicular':
      return 'Follicular phase: estrogen rising — excellent window for higher-carb training days and building habits.';
    case 'ovulatory':
      return 'Ovulatory phase: energy peaks — plan slightly front-loads carbs around workouts.';
    case 'luteal':
      return 'Luteal phase: +80 kcal and magnesium-rich foods added to support progesterone and manage cravings.';
    default:
      return null;
  }
}
