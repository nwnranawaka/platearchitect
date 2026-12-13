// ─────────────────────────────────────────────────────────────
// MACRO ENGINE (P0 2026-12-13 rewrite)
// Mifflin-St Jeor BMR (exact) → TDEE via named activity factor →
// goal adjustment by pace, not by percentage:
//   fat loss   deficit for 0.25–0.5% body-weight/week, intersected
//              with 300–750 kcal/day; the calorie floor wins.
//   muscle     surplus 220–440 kcal/day.
//   floors     1200 kcal (female) / 1500 kcal (male), always.
// Protein is set in g/kg bands (never by % of calories, which
// overshoots at high targets and undershoots at low ones):
//   fat loss 1.2–1.6 · muscle 1.4–2.0 · maintenance age≥60
//   1.0–1.2 · general 0.8–1.2 · hard cap 2.0 g/kg.
// Water baseline 35 ml/kg clamped to 1.5–2.0 L; heat bonus is
// added elsewhere (profile route, from live city weather).
// Hard-stop profiles (safety.ts) are referred out by the API
// routes; if computeTargets is called with one directly it holds
// maintenance as defence-in-depth.
// ─────────────────────────────────────────────────────────────
import type { MacroPref, MacroTargets, OnboardingAnswers, WorkoutFreq } from './types';
import { signalTargetPlan, applyWaterAdjustment } from './vital-signals';
import { conditionNotes, conditionsOf, hardStopReason } from './safety';

/** TDEE activity factors (Mifflin BMR × factor = TDEE). */
export const ACTIVITY_FACTOR: Record<WorkoutFreq, number> = {
  sedentary: 1.2,   // desk job, little exercise
  '1_2': 1.375,     // 1–2 sessions / week (light)
  '3_4': 1.55,      // 3–4 sessions / week (moderate)
  '5_6': 1.725,     // 5–6 sessions / week (very active)
  athlete: 1.9,     // 2x/day or physical job
};
/** Alias naming what the factor is for. */
export const TDEE_ACTIVITY_FACTOR = ACTIVITY_FACTOR;

export const WORKOUT_FREQ_LABEL: Record<WorkoutFreq, string> = {
  sedentary: 'Sedentary · little exercise',
  '1_2': 'Light · 1–2 workouts / week',
  '3_4': 'Moderate · 3–4 workouts / week',
  '5_6': 'Very active · 5–6 workouts / week',
  athlete: 'Athlete · 2x per day',
};

export const CALORIE_FLOOR = { female: 1200, male: 1500 } as const;
export const DEFICIT_KCAL_RANGE: readonly [number, number] = [300, 750];
export const SURPLUS_KCAL_RANGE: readonly [number, number] = [220, 440];
export const WATER_BASELINE_RANGE_L: readonly [number, number] = [1.5, 2.0];
const KCAL_PER_KG_WEEK = 1100; // 7700 kcal/kg ÷ 7 days
const FAT_LOSS_PACE_PCT = 0.0045; // 0.45% BW/week, inside 0.25–0.5%
const SURPLUS_KCAL = 330; // mid of 220–440

/** Mifflin-St Jeor Basal Metabolic Rate (exact equation). */
export function calcBMR(age: number, gender: string, weightKg: number, heightCm: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === 'male' ? base + 5 : base - 161);
}

/** Protein band in g/kg for the effective goal. Cap 2.0 always. */
export function proteinBandPerKg(a: OnboardingAnswers, effGoal: string = a.goal): readonly [number, number] {
  if (effGoal === 'fat_loss') return [1.2, 1.6];
  if (effGoal === 'muscle_gain') return [1.4, 2.0];
  if (a.age >= 60) return [1.0, 1.2]; // maintenance, older adult
  return [0.8, 1.2];
}

export interface TargetExplanation {
  bmr: number;
  tdee: number;
  /** TDEE activity factor applied to BMR. */
  factor: number;
  target: number;
  /** Signed pace: negative = loss, positive = gain, kg/week. */
  paceKgWeek: number;
  proteinPerKg: readonly [number, number];
  /** Pace/floor reasoning + named condition caps. */
  notes: string[];
}

interface Analysis extends TargetExplanation {
  effGoal: string;
  effPref: MacroPref;
  hardStop: string | null;
  maintenanceOverride: boolean;
}

function analyze(a: OnboardingAnswers): Analysis {
  const bmr = calcBMR(a.age, a.gender, a.weightKg, a.heightCm);
  const factor = ACTIVITY_FACTOR[a.workoutFreq] ?? ACTIVITY_FACTOR.sedentary;
  const tdee = Math.round(bmr * factor);
  const floor = a.gender === 'male' ? CALORIE_FLOOR.male : CALORIE_FLOOR.female;
  const hardStop = hardStopReason(a);
  const signalPlan = signalTargetPlan(a.deepScan, conditionsOf(a));
  // Long-haul recovery: deficits deepen post-viral fatigue (BDA) —
  // energy held at maintenance until the client stabilizes.
  const maintenanceOverride = signalPlan.some((s) => s.kind === 'maintenance_override');
  const effGoal = hardStop || maintenanceOverride ? 'maintenance' : a.goal;
  const effPref: MacroPref = hardStop && (a.macroPref === 'keto' || a.macroPref === 'low_carb')
    ? 'balanced' : a.macroPref;

  const notes: string[] = [];
  let target = tdee;
  if (effGoal === 'fat_loss') {
    const paceKcal = a.weightKg * FAT_LOSS_PACE_PCT * KCAL_PER_KG_WEEK;
    const deficit = Math.round(Math.min(DEFICIT_KCAL_RANGE[1], Math.max(DEFICIT_KCAL_RANGE[0], paceKcal)));
    target = tdee - deficit;
    notes.push(`Fat-loss pace ${(FAT_LOSS_PACE_PCT * 100).toFixed(2)}% body weight/week (band 0.25–0.5%), deficit ${deficit} kcal/day (band ${DEFICIT_KCAL_RANGE[0]}–${DEFICIT_KCAL_RANGE[1]}).`);
    if (target < floor) {
      target = floor;
      notes.push(`Calorie floor ${floor} kcal/day applied — the floor wins over the deficit, so the actual pace is slower.`);
    }
  } else if (effGoal === 'muscle_gain') {
    target = tdee + SURPLUS_KCAL;
    notes.push(`Muscle-gain surplus ${SURPLUS_KCAL} kcal/day (band ${SURPLUS_KCAL_RANGE[0]}–${SURPLUS_KCAL_RANGE[1]}).`);
  } else {
    notes.push(hardStop
      ? 'Held at maintenance — this profile is referred out (see safety note); no deficit or surplus is prescribed.'
      : maintenanceOverride
        ? 'Recovery override: energy held at maintenance, no deficit until energy stabilizes.'
        : 'Maintenance: target equals TDEE.');
  }
  target = Math.max(target, floor);
  const paceKgWeek = Math.round(((target - tdee) / KCAL_PER_KG_WEEK) * 100) / 100;
  const band = proteinBandPerKg(a, effGoal);
  notes.push(`Protein ${band[0]}–${band[1]} g/kg/day for ${effGoal.replace('_', ' ')}${effGoal === 'maintenance' && a.age >= 60 ? ' at age 60+' : ''} (cap 2.0 g/kg).`);
  notes.push(...conditionNotes(conditionsOf(a)));
  if (hardStop) notes.unshift(hardStop);
  return { bmr, tdee, factor, target, paceKgWeek, proteinPerKg: band, notes, effGoal, effPref, hardStop, maintenanceOverride };
}

/** Why the target is what it is: BMR, TDEE, factor, pace, caps. */
export function targetExplanation(a: OnboardingAnswers): TargetExplanation {
  const { bmr, tdee, factor, target, paceKgWeek, proteinPerKg, notes } = analyze(a);
  return { bmr, tdee, factor, target, paceKgWeek, proteinPerKg, notes };
}

export function computeTargets(a: OnboardingAnswers): MacroTargets {
  const { target, effGoal, effPref, hardStop, proteinPerKg: band } = analyze(a);
  const signalPlan = signalTargetPlan(a.deepScan, conditionsOf(a));

  // ── protein: g/kg band, preference/diet/sleep nudge inside it ──
  let perKg = (band[0] + band[1]) / 2;
  if (effPref === 'high_protein') perKg = band[1];
  if (a.diet === 'vegan') perKg = Math.max(perKg, 1.35);
  if (a.diet === 'vegetarian' && effGoal === 'fat_loss') perKg = Math.max(perKg, 1.4);
  if (a.sleepHours < 6 || a.stressLevel === 'high') perKg += 0.1;
  perKg = Math.min(band[1], 2.0, Math.max(band[0], perKg));
  const protein = Math.min(
    Math.round(band[1] * a.weightKg),
    Math.max(Math.round(band[0] * a.weightKg), Math.round(perKg * a.weightKg)),
  );

  // ── fat/carbs fill the remaining energy; macros sum to target ──
  let carbs: number;
  let fat: number;
  if (effPref === 'keto' || a.diet === 'keto') {
    carbs = Math.min(30, Math.max(0, Math.round((target * 0.05) / 4)));
    fat = Math.max(0, Math.round((target - protein * 4 - carbs * 4) / 9));
  } else if (effPref === 'low_carb') {
    carbs = Math.round((target * 0.20) / 4);
    fat = Math.max(0, Math.round((target - protein * 4 - carbs * 4) / 9));
  } else {
    const fatPct = effGoal === 'fat_loss' ? 0.28 : effGoal === 'muscle_gain' ? 0.25 : 0.30;
    fat = Math.round((target * fatPct) / 9);
    carbs = Math.round((target - protein * 4 - fat * 9) / 4);
    if (carbs < 20) { // extreme protein/floor corner: protect a carb minimum
      carbs = 20;
      fat = Math.max(0, Math.round((target - protein * 4 - carbs * 4) / 9));
    }
  }

  // Deep Scan carb trims (PCOS / diabetes low-GI): calories kept by
  // moving the trimmed energy to fat, so the macro sum is preserved.
  if (!hardStop) {
    for (const s of signalPlan) {
      if (s.kind === 'carb_trim_pct') {
        const trim = Math.round(carbs * (s.pct / 100));
        carbs = Math.max(40, carbs - trim);
        fat += Math.round((trim * 4) / 9);
      }
    }
  }

  // Final rounding reconciliation: nudge carbs so 4P+4C+9F ≈ target
  // (fat instead on keto, so the ≤30 g carb cap is never crossed).
  const recon = Math.round((target - (protein * 4 + carbs * 4 + fat * 9)) / 4);
  if ((effPref === 'keto' || a.diet === 'keto') && carbs + recon > 30) {
    fat = Math.max(0, fat + Math.round((target - (protein * 4 + carbs * 4 + fat * 9)) / 9));
  } else {
    carbs = Math.max(0, carbs + recon);
  }

  // Water baseline: 35 ml/kg + signal adjustments, clamped 1.5–2.0 L.
  // Heat bonus is added elsewhere from live weather, not here.
  const waterRaw = applyWaterAdjustment(Math.round(a.weightKg * 0.035 * 10) / 10, a.deepScan);
  const water = Math.round(Math.min(WATER_BASELINE_RANGE_L[1], Math.max(WATER_BASELINE_RANGE_L[0], waterRaw)) * 10) / 10;

  return { calories: target, protein, carbs, fat, water };
}

/**
 * Heat hydration bonus (WHO guidance: add 0.5–1 L/day in high heat; more in
 * extreme heat waves — e.g. El Niño conditions). Applied on top of the
 * clamped baseline when the user's city is hot, so plans stay realistic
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

/** Human-readable notes about target reasoning (report-facing):
 *  pace/floor/protein-band explanation, named condition caps, and
 *  Deep Scan signal reasons, deduped. */
export function targetAdjustNotes(a: OnboardingAnswers): { calories: number; note: string }[] {
  const notes = [
    ...targetExplanation(a).notes,
    ...signalTargetPlan(a.deepScan, conditionsOf(a)).map((s) => s.reason),
  ];
  return [...new Set(notes)].map((note) => ({ calories: 0, note }));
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

/** Cycle-phase nutrition insight (used in plan insight + weather note).
 *  No calorie bump: the pace/floor math above is the target. */
export function cycleInsight(phase: string | null): string | null {
  switch (phase) {
    case 'menstrual':
      return 'Menstrual phase: iron needs peak — plan emphasizes iron-rich foods (lentils, red meat, leafy greens) with vitamin-C pairings to boost absorption.';
    case 'follicular':
      return 'Follicular phase: estrogen rising — excellent window for higher-carb training days and building habits.';
    case 'ovulatory':
      return 'Ovulatory phase: energy peaks — plan slightly front-loads carbs around workouts.';
    case 'luteal':
      return 'Luteal phase: magnesium-rich foods and steady protein to support progesterone and manage cravings.';
    default:
      return null;
  }
}
