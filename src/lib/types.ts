// ─────────────────────────────────────────────────────────────
// AI DIET ARCHITECT — Shared types
// ─────────────────────────────────────────────────────────────

export type Goal = 'fat_loss' | 'muscle_gain' | 'maintenance';
export type Diet = 'vegan' | 'vegetarian' | 'pescatarian' | 'omnivore' | 'halal' | 'keto';
export type Gender = 'male' | 'female';
export type WorkoutFreq = 'sedentary' | '1_2' | '3_4' | '5_6' | 'athlete';
export type WorkoutType = 'strength' | 'cardio' | 'hiit' | 'mixed';
export type StressLevel = 'low' | 'moderate' | 'high';
export type CyclePhase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';
export type MacroPref = 'balanced' | 'high_protein' | 'low_carb' | 'keto';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Ingredient {
  item: string;
  amount: string;
}

export interface Meal {
  id: string;
  slot: MealType;
  name: string;
  localName?: string | null;
  emoji: string;
  cuisine: string;
  country: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  prepMinutes: number;
  ingredients: Ingredient[];
  instructions: string[];
  tags: string[];
  tempFit: string;
  why?: string; // AI-generated rationale (weather / goal / cycle-phase synced)
}

export interface DayPlan {
  day: number; // 1..7
  label: string;
  meals: Meal[];
  totals: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
}

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
}

export interface WeatherSnapshot {
  temperature: number;
  weatherCode: number;
  description: string;
  isDay: boolean;
  band: 'hot' | 'warm' | 'mild' | 'cold' | 'freezing';
  foodStrategy: 'cooling' | 'light' | 'balanced' | 'warming' | 'hearty';
  fetchedAt: string;
}

export interface OnboardingAnswers {
  // 15 answers, NASM standard order
  goal: Goal;
  country: string;
  city: string;
  diet: Diet;
  allergies: string[];
  age: number;
  gender: Gender;
  weightKg: number;
  heightCm: number;
  workoutFreq: WorkoutFreq;
  workoutType: WorkoutType;
  sleepHours: number;
  stressLevel: StressLevel;
  cyclePhase: CyclePhase | null;
  macroPref: MacroPref;
  cookingTime: number;
}

export interface PlanResult {
  engine: 'ai' | 'database';
  days: DayPlan[];
  targets: MacroTargets;
  weatherNote?: string | null;
  insight?: string | null;
  audit?: AuditReport | null;
}

export interface ScarcityInfo {
  totalSpots: number;
  claimed: number;
  spotsLeft: number;
  discountPct: number;
  founderPrice: number;
  listPrice: number;
  lifetimeSpots: number;
  lifetimeClaimed: number;
  lifetimeSpotsLeft: number;
  lifetimePrice: number;
}

/** AI Audit Engine report — attached to every plan before the client sees it. */
export interface AuditReport {
  passed: boolean;
  score: number; // 0-100
  checksTotal: number;
  checksPassed: number;
  deterministic: { passed: number; total: number; issues: AuditIssue[] };
  aiAudit: 'passed' | 'issues_found' | 'skipped' | null;
  aiIssues: AuditIssue[];
  repairs: string[];
  auditedAt: string;
}

export interface AuditIssue {
  severity: 'critical' | 'major' | 'minor';
  code: string;
  day?: number;
  message: string;
  fix?: string;
}
