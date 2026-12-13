// ─────────────────────────────────────────────────────────────
// AI DIET ARCHITECT — Shared types
// ─────────────────────────────────────────────────────────────

export type Goal = 'fat_loss' | 'muscle_gain' | 'maintenance';
export type Diet = 'vegan' | 'vegetarian' | 'pescatarian' | 'omnivore' | 'halal' | 'keto';
export type Gender = 'male' | 'female';
export type WorkoutFreq = 'sedentary' | '1_2' | '3_4' | '5_6' | 'athlete';
export type WorkoutType = 'strength' | 'cardio' | 'hiit' | 'mixed' | 'none';
export type StressLevel = 'low' | 'moderate' | 'high';
export type CyclePhase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';
export type MacroPref = 'balanced' | 'high_protein' | 'low_carb' | 'keto';
// ── Safety intake (P0 2026-12-13) — main-flow, not Deep-Scan-only ──
export type DiabetesType = 'type1' | 'type2' | 'prediabetes' | 'gestational' | 'none' | 'not_sure';
export type MedicationFlag = 'insulin' | 'sulfonylurea' | 'metformin' | 'glp1' | 'blood_pressure' | 'cholesterol' | 'thyroid' | 'other' | 'none';
export type Appetite = 'low' | 'normal' | 'high' | 'variable';
export type MenopauseStatus = 'premenopausal' | 'perimenopause' | 'menopause' | 'postmenopause' | 'prefer_not_say';

// ── Deep Health Scan — 8 vital signals beyond the standard 15 ──
export type EnergyPattern = 'steady' | 'morning_crash' | 'afternoon_slump' | 'evening_fatigue' | 'all_day_fatigue';
export type MoodSign = 'stressed' | 'anxious' | 'low_flat' | 'irritable_hungry' | 'mood_swings' | 'wired_nights' | 'positive_stable';
export type BodyHeat = 'runs_hot' | 'runs_cold' | 'balanced' | 'fluctuates';
export type DigestSign = 'bloating' | 'irregular' | 'sensitive_stomach' | 'heartburn' | 'none';
export type ExposureSign = 'alcohol_weekly' | 'smoker_vape' | 'late_screens' | 'processed_heavy' | 'low_sun' | 'city_pollution' | 'none_minimal';
export type ConditionSign = 'pcos' | 'diabetes' | 'high_cholesterol' | 'high_bp' | 'thyroid' | 'anemia' | 'ibs_gerd' | 'migraines' | 'fatty_liver' | 'kidney_disease' | 'none' | 'prefer_not_say';
export type RecoveryStatus = 'healthy' | 'post_vaccine_week' | 'covid_recovering' | 'long_haul' | 'prefer_not_say';
export type CravingPattern = 'sweets' | 'salty' | 'both' | 'minimal';

export interface DeepScanAnswers {
  energyPattern: EnergyPattern | null;
  mood: MoodSign[];
  bodyHeat: BodyHeat | null;
  digestion: DigestSign[];
  exposome: ExposureSign[];
  conditions: ConditionSign[];
  recovery: RecoveryStatus | null;
  cravings: CravingPattern | null;
}

export const EMPTY_DEEP_SCAN: DeepScanAnswers = {
  energyPattern: null, mood: [], bodyHeat: null, digestion: [],
  exposome: [], conditions: [], recovery: null, cravings: null,
};

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Ingredient {
  item: string;
  amount: string;
}

export interface Meal {
  id: string;
  /** Source recipe id when the meal was built from the verified DB
   *  (selection-mode AI meals + builder meals). Absent/blank on legacy
   *  free-text drafts — which are no longer shippable (ADR-0003). */
  recipeId?: string;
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
  // 15 core answers, NASM standard order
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
  // Deep Health Scan — 8 vital signals (all optional, null-safe)
  deepScan?: DeepScanAnswers;
  // Recipes the client marked as favorites (recipe ids). The generator locks
  // at least one favorite per day when macros allow; the swap API ranks
  // them first. `likedRecipeNames` is resolved server-side for AI prompts.
  likedRecipes?: string[];
  likedRecipeNames?: string[];
  // Contact — collected on the final step; powers personalization,
  // Stripe receipts and the email flows
  fullName?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  // AUDIT 2026-11 (Phase 4 — vulnerable-population guards): pregnancy /
  // breastfeeding status forces maintenance-only targets; `consent` is the
  // explicit health-data acknowledgement captured before generation.
  pregnancy?: 'no' | 'pregnant' | 'breastfeeding' | null;
  consent?: boolean;
  // P0 safety intake — asked in the main flow; hard-stop answers are
  // referred out (see safety.ts), never sold a plan.
  tryingToConceive?: boolean;
  eatingDisorder?: boolean;
  diabetesType?: DiabetesType | null;
  medication?: MedicationFlag[];
  appetite?: Appetite | null;
  menopauseStatus?: MenopauseStatus | null;
  /** Diagnosed conditions, top level (mirrored into deepScan.conditions). */
  conditions?: ConditionSign[];
  // Food-style preference — local | mixed | western (plan-builder + AI prompts)
  cuisinePref?: 'local' | 'mixed' | 'western' | null;
}

/** A nutrient/food priority derived from the Signal Interpretation Engine. */
export interface SignalPriority {
  nutrient: string;   // e.g. 'Omega-3 (EPA/DHA)'
  why: string;        // one-line evidence-flavored reason
  foods: string[];    // example local-food anchors
}

/** Deterministic output of the Signal Interpretation Engine (vital-signals.ts). */
export interface NutritionStrategy {
  signalsDetected: string[];                  // human-readable signal labels
  emphasize: SignalPriority[];                // top nutrient priorities
  reduce: SignalPriority[];                   // things to cut/limit + why
  mealTiming: string[];                       // evidence-flavored timing rules
  thermalScore: number;                       // -3 (strongly warming) .. +3 (strongly cooling)
  thermalNote: string;                        // body-heat × weather fusion explanation
  protocols: { mood: string[]; gut: string[]; detox: string[]; recovery: string[] };
  targetAdjust: { calories: number; note: string }[]; // applied deltas + reasons
  redFlags: string[];                         // 'consult your doctor' style notes
  coachSummary: string;                       // shown in the report
}

/** Resumable AI-upgrade state — advanced one bounded chunk per /api/plan poll. */
export interface PlanUpgradeState {
  phase: 'days' | 'audit' | 'done';
  drafts: (DayPlan | null)[]; // AI drafts by day index; null = pending/failed
  attempts: number[];         // generation attempts per day
  lockUntil?: number;         // ms epoch — cross-poll mutex
  startedAt: number;
}

export interface PlanResult {
  engine: 'ai' | 'database';
  days: DayPlan[];
  targets: MacroTargets;
  weatherNote?: string | null;
  insight?: string | null;
  audit?: AuditReport | null;
  strategy?: NutritionStrategy | null;
  upgrade?: PlanUpgradeState;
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
  /** ISO timestamp — the honest founder-window deadline (campaign start + 14 days) */
  campaignEndsAt?: string;
  /** runner launch pool — real paid runner payments, no synthetic drift */
  runnerSpots?: number;
  runnerClaimed?: number;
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
