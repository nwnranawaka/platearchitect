'use client';

// ═══════════════════════════════════════════════════════════════
// ONBOARDING QUESTIONNAIRE — 16-question NASM assessment + 8-signal
// Deep Health Scan (energy · mood · body heat · digestion · exposome
// · conditions · recovery/immunity · cravings).
// God Mode UI · Black / Gold / Cyan
// Endowment-engine: every answer deepens investment in the plan.
// ═══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import {
  ChevronLeft, Target, Globe2, Leaf, ShieldAlert, Cake,
  User, Scale, Dumbbell, Zap, Moon, Brain, Flower2, PieChart, Timer, Check,
  BatteryCharging, Smile, ThermometerSun, Soup, Wind, Stethoscope, ShieldPlus, Cookie, ScanSearch,
  Sparkles, Flame, Heart, Mail, UtensilsCrossed,
} from 'lucide-react';
import { COUNTRIES } from '@/lib/countries';
import { ALLERGEN_OPTIONS, hardStopReason } from '@/lib/safety';
import { WORKOUT_FREQ_LABEL } from '@/lib/nasm';
import { EMPTY_DEEP_SCAN, } from '@/lib/types';
import type { ConditionSign, MedicationFlag, OnboardingAnswers } from '@/lib/types';

interface Props {
  onComplete: (answers: OnboardingAnswers) => void;
  onExit: () => void;
  submitting?: boolean;
  error?: string | null;
}

const DEFAULTS: OnboardingAnswers = {
  goal: 'fat_loss',
  country: '',
  city: '',
  diet: 'omnivore',
  allergies: [],
  age: 0,
  gender: '' as OnboardingAnswers['gender'],
  weightKg: 0,
  heightCm: 0,
  workoutFreq: '3_4',
  workoutType: 'mixed',
  sleepHours: 7,
  stressLevel: 'moderate',
  cyclePhase: null,
  pregnancy: null,
  macroPref: 'balanced',
  cookingTime: 30,
  deepScan: EMPTY_DEEP_SCAN,
};

// ── option builders ──────────────────────────────────────────────
const GOAL_OPTS = [
  { v: 'fat_loss', label: 'Fat Loss', desc: 'Reveal definition, drop body fat %', icon: '🔥' },
  { v: 'muscle_gain', label: 'Muscle Gain', desc: 'Build lean mass, get stronger', icon: '💪' },
  { v: 'maintenance', label: 'Maintenance', desc: 'Recomp & sustain your physique', icon: '⚖️' },
] as const;

const DIET_OPTS = [
  { v: 'omnivore', label: 'Omnivore', icon: '🍗' },
  { v: 'vegan', label: 'Vegan', icon: '🌱' },
  { v: 'vegetarian', label: 'Vegetarian', icon: '🥗' },
  { v: 'halal', label: 'Halal', icon: '☪️' },
  { v: 'keto', label: 'Keto', icon: '🥑' },
  { v: 'pescatarian', label: 'Pescatarian', icon: '🐟' },
] as const;

const WORKOUT_TYPE_OPTS = [
  { v: 'strength', label: 'Strength', desc: 'Weights / resistance', icon: '🏋️' },
  { v: 'cardio', label: 'Cardio', desc: 'Run, cycle, swim', icon: '🏃' },
  { v: 'hiit', label: 'HIIT', desc: 'Intervals', icon: '⚡' },
  { v: 'mixed', label: 'Mixed', desc: 'A bit of everything', icon: '🔀' },
  { v: 'none', label: 'No training', desc: 'I do not train right now', icon: '🛋️' },
] as const;

const APPETITE_OPTS = [
  { v: 'low', label: 'Low', desc: 'Often forget to eat / small meals fill me' },
  { v: 'normal', label: 'Normal', desc: 'Hungry at mealtimes, satisfied after' },
  { v: 'high', label: 'High', desc: 'Hungry often, large portions' },
  { v: 'variable', label: 'Variable', desc: 'Swings day to day' },
] as const;

const MENOPAUSE_OPTS = [
  { v: 'premenopausal', label: 'Not menopausal', desc: '' },
  { v: 'perimenopause', label: 'Perimenopause', desc: 'Cycle changing' },
  { v: 'menopause', label: 'Menopause', desc: 'No period 12+ months' },
  { v: 'postmenopause', label: 'Postmenopause', desc: '' },
  { v: 'prefer_not_say', label: 'Prefer not to say', desc: '' },
] as const;

const MEDICATION_OPTS = [
  { v: 'none', label: 'No medication', icon: '✅' },
  { v: 'insulin', label: 'Insulin', icon: '💉' },
  { v: 'sulfonylurea', label: 'Sulfonylurea (gliclazide etc.)', icon: '💊' },
  { v: 'metformin', label: 'Metformin', icon: '💊' },
  { v: 'glp1', label: 'GLP-1 (Ozempic etc.)', icon: '💉' },
  { v: 'blood_pressure', label: 'Blood pressure', icon: '🩺' },
  { v: 'cholesterol', label: 'Cholesterol / statin', icon: '🫀' },
  { v: 'thyroid', label: 'Thyroid', icon: '🦋' },
  { v: 'other', label: 'Other medication', icon: '📋' },
] as const;

const DIABETES_TYPE_OPTS = [
  { v: 'type1', label: 'Type 1', desc: '' },
  { v: 'type2', label: 'Type 2', desc: '' },
  { v: 'prediabetes', label: 'Pre-diabetes', desc: '' },
  { v: 'gestational', label: 'Gestational', desc: '' },
  { v: 'not_sure', label: 'Not sure', desc: '' },
] as const;

const STRESS_OPTS = [
  { v: 'low', label: 'Low', icon: '😌' },
  { v: 'moderate', label: 'Moderate', icon: '😐' },
  { v: 'high', label: 'High', icon: '😣' },
] as const;

const CYCLE_OPTS = [
  { v: 'menstrual', label: 'Menstrual', desc: 'Iron-focus days' },
  { v: 'follicular', label: 'Follicular', desc: 'Energy rising' },
  { v: 'ovulatory', label: 'Ovulatory', desc: 'Peak strength' },
  { v: 'luteal', label: 'Luteal', desc: 'Magnesium + comfort' },
] as const;

const MACRO_OPTS = [
  { v: 'balanced', label: 'Balanced', desc: 'Protein by goal · balanced carbs/fat', icon: '⚖️' },
  { v: 'high_protein', label: 'High Protein', desc: 'Top of your protein range', icon: '🥩' },
  { v: 'low_carb', label: 'Low Carb', desc: '~20% of calories from carbs', icon: '🚫🍞' },
  { v: 'keto', label: 'Keto', desc: '≤30 g carbs / day', icon: '🥑' },
] as const;

const COOK_OPTS = [
  { v: 15, label: '15 min', desc: 'Minimal — grab & go' },
  { v: 30, label: '30 min', desc: 'Quick & balanced' },
  { v: 45, label: '45 min', desc: 'Home chef basics' },
  { v: 60, label: '60+ min', desc: 'I love cooking' },
] as const;

// ── Deep Health Scan option sets ───────────────────────────────
const ENERGY_OPTS = [
  { v: 'steady', label: 'Steady all day', desc: 'Energy holds from wake-up to bed', icon: '🌊' },
  { v: 'morning_crash', label: 'Morning crash', desc: 'Foggy or drained before noon', icon: '🌅' },
  { v: 'afternoon_slump', label: 'Afternoon slump', desc: 'The 2–4 pm wall hits hard', icon: '🕑' },
  { v: 'evening_fatigue', label: 'Evening fatigue', desc: 'Empty by early evening', icon: '🌆' },
  { v: 'all_day_fatigue', label: 'All-day fatigue', desc: 'Running low from morning to night', icon: '🪫' },
] as const;

const MOOD_OPTS = [
  { v: 'stressed', label: 'Stressed', icon: '😣' },
  { v: 'anxious', label: 'Anxious', icon: '😰' },
  { v: 'low_flat', label: 'Low / flat', icon: '🌧️' },
  { v: 'irritable_hungry', label: 'Irritable when hungry', icon: '😡' },
  { v: 'mood_swings', label: 'Mood swings', icon: '🎢' },
  { v: 'wired_nights', label: 'Tired but wired at night', icon: '🌐' },
  { v: 'positive_stable', label: 'Stable & positive', icon: '😊' },
] as const;

const BODYHEAT_OPTS = [
  { v: 'runs_hot', label: 'I run hot', desc: 'Warm hands, sweat easily, thirst often', icon: '🔥' },
  { v: 'runs_cold', label: 'I run cold', desc: 'Cold hands & feet, dislike A/C', icon: '❄️' },
  { v: 'balanced', label: 'Balanced', desc: 'Comfortable in most temperatures', icon: '⚖️' },
  { v: 'fluctuates', label: 'It fluctuates', desc: 'Sometimes hot, sometimes cold', icon: '🌗' },
] as const;

const DIGEST_OPTS = [
  { v: 'bloating', label: 'Bloating', icon: '🎈' },
  { v: 'irregular', label: 'Irregular', icon: '⏳' },
  { v: 'sensitive_stomach', label: 'Sensitive stomach', icon: '🌸' },
  { v: 'heartburn', label: 'Heartburn / reflux', icon: '🔥' },
  { v: 'none', label: 'No issues', icon: '✅' },
] as const;

const EXPOSURE_OPTS = [
  { v: 'alcohol_weekly', label: 'Alcohol weekly', icon: '🍷' },
  { v: 'smoker_vape', label: 'Smoker / vaper', icon: '🚬' },
  { v: 'late_screens', label: 'Late-night screens', icon: '📱' },
  { v: 'processed_heavy', label: 'Processed foods often', icon: '🍟' },
  { v: 'low_sun', label: 'Low sun exposure', icon: '🏢' },
  { v: 'city_pollution', label: 'Heavy city pollution', icon: '🌫️' },
  { v: 'none_minimal', label: 'None of these', icon: '🌿' },
] as const;

const CONDITION_OPTS = [
  { v: 'pcos', label: 'PCOS', icon: '🌸' },
  { v: 'diabetes', label: 'Diabetes / pre-diabetes', icon: '🩸' },
  { v: 'high_cholesterol', label: 'High cholesterol', icon: '🫀' },
  { v: 'high_bp', label: 'High blood pressure', icon: '💯' },
  { v: 'thyroid', label: 'Thyroid condition', icon: '🦋' },
  { v: 'anemia', label: 'Iron deficiency / anemia', icon: '🩹' },
  { v: 'ibs_gerd', label: 'IBS / GERD', icon: '🌿' },
  { v: 'migraines', label: 'Migraines', icon: '⚡' },
  { v: 'fatty_liver', label: 'Fatty liver', icon: '🫁' },
  { v: 'kidney_disease', label: 'Kidney disease', icon: '🫘' },
  { v: 'none', label: 'None diagnosed', icon: '✅' },
] as const;

const RECOVERY_OPTS = [
  { v: 'healthy', label: 'Fully healthy', desc: 'No recent illness or vaccination', icon: '💪' },
  { v: 'post_vaccine_week', label: 'Vaccinated this week', desc: 'COVID/flu shot within 7 days — we ease recovery meals in', icon: '💉' },
  { v: 'covid_recovering', label: 'Recovering from COVID / flu', desc: 'Appetite-aware, protein & zinc protected', icon: '🤒' },
  { v: 'long_haul', label: 'Long-haul fatigue', desc: 'Post-viral fatigue — plan holds maintenance calories, zero deficit', icon: '🛌' },
  { v: 'prefer_not_say', label: 'Prefer not to say', desc: 'Skip this signal — your plan stays fully capable', icon: '🔒' },
] as const;

const CRAVING_OPTS = [
  { v: 'sweets', label: 'Sweets', desc: 'Chocolate, dessert, sugar', icon: '🍫' },
  { v: 'salty', label: 'Salty', desc: 'Chips, fried, savory snacks', icon: '🧂' },
  { v: 'both', label: 'Both, afternoon-heavy', desc: 'Peaks between lunch and dinner', icon: '⚖️' },
  { v: 'minimal', label: 'Minimal cravings', desc: 'Appetite runs steady', icon: '🧘' },
] as const;

const STEP_META = [
  { icon: Target, title: 'What is your primary goal?', sub: 'NASM principle: every plan begins with a measurable outcome.' },
  { icon: Globe2, title: 'Where do you live?', sub: 'Your plan uses strictly local foods from markets near you.' },
  { icon: Globe2, title: 'Which city?', sub: 'City-level accuracy for local dishes & weather sync.' },
  { icon: CloudSunIcon, title: 'Climate & weather sync', sub: 'We fetch live weather for your city — hot days get cooling foods, cold days get warming stews.' },
  { icon: Leaf, title: 'Dietary preference', sub: 'Your ethics & faith, respected in every meal.' },
  { icon: ShieldAlert, title: 'Allergies & restrictions', sub: 'We exclude these completely — including hidden sources.' },
  { icon: Cake, title: 'Your age', sub: 'BMR precision via the Mifflin-St Jeor equation.' },
  { icon: User, title: 'Biological sex', sub: 'Required for accurate energy math.' },
  { icon: Scale, title: 'Weight & height', sub: 'Determines protein floors and calorie targets.' },
  { icon: Dumbbell, title: 'Workout frequency', sub: 'NASM activity scaling — be honest, not aspirational.' },
  { icon: Zap, title: 'Training style', sub: 'Carbs and protein are timed around your training.' },
  { icon: Moon, title: 'Sleep & appetite', sub: 'Under 6h? Protein moves up inside your range to protect lean mass. Appetite shapes meal size and timing.' },
  { icon: Brain, title: 'Stress level', sub: 'High stress raises cortisol — your plan counters it.' },
  { icon: Flower2, title: 'Health conditions & safety', sub: 'Required for a safe plan — conditions and medication change targets, and some answers mean we refer you to specialist care instead of selling a plan.' },
  { icon: PieChart, title: 'Macro split preference', sub: 'NASM-compliant ranges — pick your style.' },
  { icon: Timer, title: 'Cooking time per meal', sub: 'Your plan fits your real life.' },
  // ── Deep Health Scan ──
  { icon: ScanSearch, title: 'Deep Health Scan — unlocked', sub: '8 living signals most nutritionists never ask. 90 seconds. Every answer rewires your plan.' },
  { icon: BatteryCharging, title: 'When does your energy dip?', sub: 'Blood-sugar kinetics decide your crash — we architect meals around your dip pattern.' },
  { icon: Smile, title: 'How have you been feeling?', sub: 'The gut–brain axis is real science (SMILES trial) — mood signals shape your food architecture.', optional: true },
  { icon: ThermometerSun, title: 'How does your body run — hot or cold?', sub: 'Your thermal constitution is fused with live weather to steer cooling vs warming meals.' },
  { icon: Soup, title: 'How is your digestion?', sub: 'Bloating, reflux, regularity — the gut protocol shapes fiber pacing and cooking methods.', optional: true },
  { icon: Wind, title: 'What does your body process daily?', sub: 'Alcohol, smoke, late screens, processed foods, pollution — your detox-support load, honestly measured.', optional: true },
  { icon: Stethoscope, title: 'Confirm your conditions', sub: 'Already answered in the main flow — adjust here if needed. PCOS goes low-GI, cholesterol goes soluble-fiber, BP goes DASH (sodium ≤1500 mg/day). Stored privately, never shared.' },
  { icon: ShieldPlus, title: 'Recovery & immunity status?', sub: 'Vaccinated this week, recovering from illness, or long-haul fatigue — recovery nutrition changes everything. Always optional.', optional: true },
  { icon: Cookie, title: 'What do you crave?', sub: 'Cravings are chemistry, not weakness — we blunt them with structure, not willpower.', optional: true },
];

function CloudSunIcon(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className}>
      <path d="M12 2v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="M20 12h2" /><path d="m19.07 4.93-1.41 1.41" />
      <path d="M15.947 12.65a4 4 0 0 0-5.925-4.128" /><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" />
    </svg>
  );
}

// step indices that auto-advance after selection
const AUTO_ADVANCE = new Set([0, 2, 3, 4, 6, 7, 9, 10, 11, 12, 14, 15, 17, 19, 23, 24]); // 13 = safety step, never auto-advance
// auto-advance steps where the user should get a beat to read their insight flash
const SAVOR_MS = 850;
// multi-select steps that offer a skip shortcut
const SKIPPABLE = new Set([18, 20, 21]); // 22 conditions: mandatory in main flow, not skippable
const TOTAL_Q = 24; // 16 core + 8 scan (intro screen not counted)

// steps whose answer produces a personal "the engine is already working" insight
const INSIGHT_STEPS = new Set([0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24]);

function questionIndex(step: number): number {
  if (step <= 15) return step + 1;      // 1..16
  if (step === 16) return 16;           // intro holds at 16
  return step - 1;                       // 17..24
}

/**
 * LIVE INSIGHT ENGINE — turns each answer into an immediate, personal
 * callback so the user feels the engine processing their profile while
 * they type. Honest by construction: every line maps to a real behavior
 * in nasm.ts / vital-signals.ts / plan-builder.ts.
 */
function insightFor(step: number, a: OnboardingAnswers): string | null {
  switch (step) {
    case 0:
      if (a.goal === 'fat_loss') return 'Gradual pace (0.25–0.5% body weight/week) with hard calorie floors — lean mass stays protected.';
      if (a.goal === 'muscle_gain') return 'Lean-mass surplus of 220–440 kcal/day, protein-anchored.';
      return 'Recomp calories — composition first, scale second.';
    case 1:
      return a.country ? `Local-only menu locked to ${a.country} markets.` : null;
    case 2:
      return a.city.trim() ? `${a.city.trim()} weather will steer your daily menu.` : null;
    case 4:
      if (a.diet === 'vegan') return 'Vegan: B12, iron & complete proteins engineered in.';
      if (a.diet === 'vegetarian') return 'Lacto-ovo proteins + iron pairing rules applied.';
      if (a.diet === 'halal') return 'Halal-only proteins · zero alcohol in cooking.';
      if (a.diet === 'keto') return 'Keto guard: <30g net carbs monitored daily.';
      if (a.diet === 'pescatarian') return 'Omega-3 anchor 3× / week (fatty fish rotation).';
      return null;
    case 5:
      return a.allergies.length
        ? `${a.allergies.length} allergen${a.allergies.length > 1 ? 's' : ''} → hidden-source scan enabled (satay, soy sauce, ghee…).`
        : null;
    case 6:
      return a.age >= 60 ? '60+ → maintenance protein set at 1.0–1.2 g/kg to protect muscle.' : null;
    case 8:
      return 'Mifflin-St Jeor BMR computed — targets are now yours alone.';
    case 9:
      if (a.workoutFreq === '5_6' || a.workoutFreq === 'athlete') return 'Carbs timed around your training windows.';
      if (a.workoutFreq === 'sedentary') return 'Sedentary-adjusted TDEE — no fake activity credit.';
      return null;
    case 10:
      if (a.workoutType === 'none') return 'No training — targets use your real activity level, no fake exercise credit.';
      if (a.workoutType === 'strength') return 'Post-workout protein 30–40g scheduled near sessions.';
      if (a.workoutType === 'cardio' || a.workoutType === 'hiit') return 'Strategic carbs slotted around session days.';
      return null;
    case 12:
      if (a.stressLevel === 'high') return 'Cortisol counter armed: magnesium + vitamin-C rich picks.';
      return null;
    case 14: {
      const m = MACRO_OPTS.find((o) => o.v === a.macroPref);
      return m ? `Split locked: ${m.desc}.` : null;
    }
    case 15:
      return a.cookingTime <= 15 ? '15-minute recipes only — grab-&-go compliant.' : null;
    case 17:
      if (a.deepScan?.energyPattern === 'afternoon_slump') return 'Front-loaded calories — the 2–4 pm wall gets engineered out.';
      if (a.deepScan?.energyPattern === 'morning_crash') return 'Protein-anchored breakfast incoming.';
      if (a.deepScan?.energyPattern === 'all_day_fatigue') return 'Iron + B12 priority scan enabled.';
      if (a.deepScan?.energyPattern === 'evening_fatigue') return 'Dinner load lightened, lunch strengthened.';
      return null;
    case 18: {
      const m = a.deepScan?.mood ?? [];
      if (m.includes('stressed') || m.includes('anxious')) return 'Magnesium + omega-3 priorities armed (gut–brain protocol).';
      if (m.includes('irritable_hungry')) return 'Blood-sugar steadying: protein-paced meals.';
      return null;
    }
    case 19:
      if (a.deepScan?.bodyHeat === 'runs_hot') return 'Cooling bias fused with live weather.';
      if (a.deepScan?.bodyHeat === 'runs_cold') return 'Warming bias fused with live weather.';
      return null;
    case 20: {
      const d = a.deepScan?.digestion ?? [];
      if (d.includes('heartburn')) return 'Reflux rules: lighter dinners, zero late load.';
      if (d.includes('bloating')) return 'Fiber-ramp pacing enabled.';
      return null;
    }
    case 21: {
      const n = a.deepScan?.exposome?.length ?? 0;
      return n ? `Detox load: ${n} signal${n > 1 ? 's' : ''} → cruciferous & citrus priorities.` : null;
    }
    case 13:
    case 22: {
      const c = a.conditions?.length ? a.conditions : (a.deepScan?.conditions ?? []);
      if (c.includes('pcos')) return 'PCOS rewire: low-GI carbs, −10% → healthy fats.';
      if (c.includes('diabetes')) return 'Diabetes rules: low-GI + tightened carb timing.';
      if (c.includes('high_cholesterol')) return 'Soluble fiber (oats, legumes) prioritized.';
      if (c.includes('high_bp')) return 'DASH pattern: potassium up, sodium ceiling set.';
      if (c.includes('thyroid')) return 'Selenium & iodine sources slotted in.';
      if (c.includes('anemia')) return 'Iron pairings: heme sources + vitamin-C boosters.';
      if (c.includes('fatty_liver')) return 'Liver-support pattern: med-style fats, refined carbs down.';
      return null;
    }
    case 23:
      if (a.deepScan?.recovery === 'long_haul') return 'Maintenance calories locked — deficit blocked (BDA guidance).';
      if (a.deepScan?.recovery === 'covid_recovering') return 'Recovery mode: protein & zinc protected.';
      if (a.deepScan?.recovery === 'post_vaccine_week') return 'Recovery-ease meals slotted for the week.';
      return null;
    case 24:
      if (a.deepScan?.cravings === 'sweets') return 'The 4 pm sugar dip gets a structured sweet.';
      if (a.deepScan?.cravings === 'salty') return 'Crunchy-salty swaps, protein-first.';
      return null;
    default:
      return null;
  }
}

/** Plan-precision meter — every answer measurably sharpens the architecture. */
function precisionOf(step: number, a: OnboardingAnswers): number {
  const answered = Math.min(questionIndex(step), TOTAL_Q);
  const scan = a.deepScan ?? EMPTY_DEEP_SCAN;
  let signals = 0;
  if (scan.energyPattern) signals++;
  if ((scan.mood?.length ?? 0) > 0) signals++;
  if (scan.bodyHeat) signals++;
  if ((scan.digestion?.length ?? 0) > 0) signals++;
  if ((scan.exposome?.length ?? 0) > 0) signals++;
  if ((scan.conditions?.length ?? 0) > 0) signals++;
  if (scan.recovery) signals++;
  if (scan.cravings) signals++;
  return Math.min(99, Math.round(22 + (answered / TOTAL_Q) * 69 + signals));
}

function precisionLabel(p: number): string {
  if (p < 45) return 'Core profile';
  if (p < 72) return 'Metabolism mapped';
  if (p < 86) return 'Signal-fused';
  return 'Fully specified';
}

/** Milestone copy shown as a transient celebration when entering these steps. */
const MILESTONES: Record<number, string> = {
  8: 'Halfway — your metabolism profile is mapped ⚡',
  16: 'Architect tier unlocked — Deep Scan worth +8% precision',
  24: 'Fully specified — audit engine queued for your plan ✓',
};

export default function OnboardingQuestionnaire({ onComplete, onExit, submitting, error }: Props) {
  const [step, setStep] = useState(0);
  const [consentOk, setConsentOk] = useState(false); // AUDIT Phase 6: explicit consent gate
  const [referral, setReferral] = useState<string | null>(null); // P0 hard-stop copy
  useEffect(() => { void import('@/lib/campaign').then((c) => c.track('assessment_start')); }, []);
  const [a, setA] = useState<OnboardingAnswers>(() => {
    // social sign-in identity (from a pending session) prefills contact fields
    try {
      const pending = JSON.parse(window.localStorage.getItem('pa-pending-contact') ?? 'null') as { name?: string; email?: string } | null;
      if (pending?.email) return { ...DEFAULTS, fullName: pending.name ?? '', email: pending.email };
    } catch { /* fresh */ }
    // /lk landing preset — assessment opens on Sri Lanka
    try {
      const preset = window.localStorage.getItem('pa-country-preset');
      if (preset) return { ...DEFAULTS, country: preset, city: preset === 'Sri Lanka' ? 'Colombo' : '' };
    } catch { /* fresh */ }
    return DEFAULTS;
  });
  const [weatherPreview, setWeatherPreview] = useState<string | null>(null);
  const [founders, setFounders] = useState<{ claimed: number; left: number } | null>(null);
  // "meals you love" picker (final step) — endowment: locked into the plan
  const [liked, setLiked] = useState<string[]>([]);
  const [likedCands, setLikedCands] = useState<LikedCandidate[]>([]);
  const likedFetched = useRef(false);

  useEffect(() => {
    if (step !== 24 || likedFetched.current) return;
    likedFetched.current = true;
    fetch(`/api/recipes/liked-candidates?diet=${encodeURIComponent(a.diet)}&country=${encodeURIComponent(a.country)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (Array.isArray(j?.candidates)) setLikedCands(j.candidates); })
      .catch(() => {});
  }, [step, a.diet, a.country]);

  const toggleLiked = useCallback((id: string) => {
    setLiked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 20 ? prev : [...prev, id]));
  }, []);

  // live, honest social proof — real server counters
  useEffect(() => {
    fetch('/api/scarcity')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (typeof j?.claimed === 'number') {
          setFounders({ claimed: j.claimed, left: Math.max(0, j.totalSpots - j.claimed) });
        }
      })
      .catch(() => {});
  }, []);

  // milestone celebration — derived from the step itself: visible while the
  // milestone step is on screen, gone the moment the user moves on.
  const milestone = MILESTONES[step] ?? null;

  const precision = precisionOf(step, a);
  const insight = INSIGHT_STEPS.has(step) ? insightFor(step, a) : null;
  // Sinhala reassurance strip for users arriving from the /lk landing
  const fromLk = useMemo(() => {
    try { return window.localStorage.getItem('pa-country-preset') === 'Sri Lanka'; } catch { return false; }
  }, []);

  const set = useCallback(<K extends keyof OnboardingAnswers>(k: K, v: OnboardingAnswers[K]) => {
    setA((p) => ({ ...p, [k]: v }));
  }, []);

  // Conditions live top-level (main flow, mandatory) and mirror into
  // the Deep Scan copy. 'none' is exclusive.
  const toggleCondition = useCallback((v: ConditionSign) => {
    setA((p) => {
      const cur = p.conditions ?? [];
      const next = v === 'none'
        ? (cur.includes('none') ? [] : ['none' as ConditionSign])
        : cur.includes(v) ? cur.filter((x) => x !== v) : [...cur.filter((x) => x !== 'none'), v];
      return {
        ...p, conditions: next,
        diabetesType: next.includes('diabetes') ? p.diabetesType : null,
        deepScan: { ...(p.deepScan ?? EMPTY_DEEP_SCAN), conditions: next },
      };
    });
  }, []);
  const toggleMedication = useCallback((v: MedicationFlag) => {
    setA((p) => {
      const cur = p.medication ?? [];
      const next = v === 'none'
        ? (cur.includes('none') ? [] : ['none' as MedicationFlag])
        : cur.includes(v) ? cur.filter((x) => x !== v) : [...cur.filter((x) => x !== 'none'), v];
      return { ...p, medication: next };
    });
  }, []);

  const next = useCallback(() => {
    if (step === 1 && a.country) {
      // preview weather live after country selection
      const c = COUNTRIES.find((x) => x.name === a.country);
      if (c) {
        fetch(`/api/weather?country=${encodeURIComponent(a.country)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => { if (j?.temperature !== undefined) setWeatherPreview(`${j.temperature}°C · ${j.description}`); })
          .catch(() => {});
      }
    }
    if (step < 24) setStep(step + 1);
  }, [step, a.country]);

  const back = () => setStep(Math.max(0, step - 1));

  const pick = (fn: () => void) => () => {
    fn();
    if (AUTO_ADVANCE.has(step)) setTimeout(next, INSIGHT_STEPS.has(step) ? SAVOR_MS : 240);
  };

  const canContinue = useMemo(() => {
    switch (step) {
      case 0: return !!a.goal;
      case 1: return !!a.country;
      case 2: return a.city.trim().length >= 2;
      case 3: return true;
      case 4: return !!a.diet;
      case 5: return true;
      case 6: return a.age >= 18 && a.age <= 90; // <18 = hard-stop referral, shown inline
      case 7: return !!a.gender;
      case 8: return a.weightKg >= 30 && a.weightKg <= 300 && a.heightCm >= 120 && a.heightCm <= 230
        && a.weightKg / ((a.heightCm / 100) ** 2) >= 18.5; // BMI <18.5 = referral
      case 9: return !!a.workoutFreq;
      case 10: return !!a.workoutType;
      case 11: return a.sleepHours >= 3 && a.sleepHours <= 12 && !!a.appetite;
      case 12: return !!a.stressLevel;
      case 13: // mandatory safety intake; hard-stop answers block with referral copy
        return (a.conditions?.length ?? 0) > 0
          && (a.medication?.length ?? 0) > 0
          && a.eatingDisorder !== undefined
          && (!a.conditions?.includes('diabetes') || !!a.diabetesType)
          && (a.gender !== 'female' || (a.pregnancy !== null && a.pregnancy !== undefined && a.tryingToConceive !== undefined))
          && !hardStopReason(a);
      case 14: return !!a.macroPref;
      case 15: return !!a.cookingTime;
      default:
        // final step requires a name + valid email (WhatsApp optional)
        if (step >= 24) {
          const nameOk = (a.fullName ?? '').trim().length >= 2;
          const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((a.email ?? '').trim());
          return nameOk && emailOk && consentOk; // AUDIT: explicit consent is required
        }
        return true; // Deep Scan: intro + 8 optional signals
    }
  }, [step, a, consentOk]);

  const finish = () => {
    if (!canContinue || submitting) return;
    const stop = hardStopReason(a); // backstop: referral, never a plan/paywall
    if (stop) { setReferral(stop); return; }
    onComplete({
      ...a, likedRecipes: liked, cuisinePref: a.cuisinePref ?? 'local', consent: consentOk,
      deepScan: { ...(a.deepScan ?? EMPTY_DEEP_SCAN), conditions: a.conditions ?? a.deepScan?.conditions ?? [] },
    });
  };
  const meta = STEP_META[Math.min(step, STEP_META.length - 1)];
  const Icon = meta.icon;

  return (
    <div className="god-root min-h-screen flex flex-col relative overflow-hidden">
      {/* ambient aurora — the page breathes while the user thinks */}
      <div className="god-aurora-blob god-aurora-gold" aria-hidden />
      <div className="god-aurora-blob god-aurora-cyan" aria-hidden />

      {/* header */}
      <header className="sticky top-0 z-20 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={step === 0 ? onExit : back} aria-label="Go back"
            className="text-white/60 hover:text-white hover:bg-white/5 -ml-2">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <div className="flex justify-between text-[11px] tracking-[0.18em] uppercase text-white/40 mb-1.5">
              <span className="god-text-gold font-semibold">{step >= 16 ? 'Deep Health Scan' : 'NASM Assessment'}</span>
              <span>{step >= 24 ? 'Ready' : `${questionIndex(step)} / ${TOTAL_Q}`}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar"
              aria-valuenow={Math.round((questionIndex(step) / TOTAL_Q) * 100)} aria-valuemin={0} aria-valuemax={100}>
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#7CB23D] via-[#C8F169] to-[#8FE8B0]"
                animate={{ width: `${(questionIndex(step) / TOTAL_Q) * 100}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            </div>
          </div>
          {/* plan-precision meter — every answer measurably sharpens the plan */}
          <div className="flex items-center gap-2 shrink-0" title="How precisely your plan can be architected">
            <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="3.5" />
              <motion.circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#precisionGrad)" strokeWidth="3.5"
                strokeLinecap="round" strokeDasharray={2 * Math.PI * 15.5}
                animate={{ strokeDashoffset: 2 * Math.PI * 15.5 * (1 - precision / 100) }}
                transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
              <defs>
                <linearGradient id="precisionGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#C8F169" />
                  <stop offset="100%" stopColor="#8FE8B0" />
                </linearGradient>
              </defs>
            </svg>
            <div className="leading-none text-right">
              <div className="text-sm font-bold god-text-gold tabular-nums">{precision}%</div>
              <div className="text-[9px] uppercase tracking-[0.14em] text-white/35 mt-0.5">{precisionLabel(precision)}</div>
            </div>
          </div>
        </div>
      </header>

      {/* Sinhala reassurance strip for /lk arrivals (assessment itself is English) */}
      {fromLk && (
        <div className="w-full bg-[#C8F169]/8 border-b border-[#C8F169]/20 px-4 py-2 text-center text-[12px] text-[#C8F169]/90" role="note">
          🇱🇰 දිගටම ප්‍රශ්නවලට උත්තර දෙන්න — මිනිත්තු 4යි. අවසානයේ ඔබේ රට, නගරය සහ ආහාර විලාසය (දේශීය/මිශ්‍ර/බටහිර) තෝරාගන්න.
        </div>
      )}

      {/* body */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <AnimatePresence mode="wait">
          <motion.section key={step}
            initial={{ opacity: 0, x: 42, filter: 'blur(4px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -42, filter: 'blur(4px)' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="h-11 w-11 rounded-xl god-panel flex items-center justify-center god-panel-gold">
                <Icon className="h-5 w-5 text-[#C8F169]" />
              </div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-white/35 font-semibold">
                {step >= 24 ? 'Final Question' : step === 16 ? 'Deep Health Scan' : `Question ${questionIndex(step)}`}
              </div>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-1.5">
              {meta.title}
            </h1>
            <p className="text-white/45 text-sm sm:text-[15px] mb-6 max-w-xl">
              {meta.sub}
            </p>

            {/* live insight — the engine reacts to every answer in real time */}
            <AnimatePresence mode="wait">
              {insight && (
                <motion.div key={`${step}:${insight}`}
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="god-insight-chip rounded-xl px-4 py-2.5 flex items-start gap-2.5 mb-7 max-w-xl"
                  role="status">
                  <Sparkles className="h-4 w-4 text-[#C9F5DB] mt-0.5 shrink-0" aria-hidden />
                  <span className="text-[13px] leading-snug text-white/80">{insight}</span>
                </motion.div>
              )}
            </AnimatePresence>
            {!insight && <div className="mb-7" aria-hidden />}

            {/* ── STEP BODIES ── */}
            {step === 0 && (
              <OptionGrid cols={1}>
                {GOAL_OPTS.map((o) => (
                  <Option key={o.v} selected={a.goal === o.v} onClick={pick(() => set('goal', o.v))}
                    emoji={o.icon} label={o.label} desc={o.desc} big />
                ))}
              </OptionGrid>
            )}

            {step === 1 && (
              <>
                <CountryPicker value={a.country} onChange={(c) => {
                  set('country', c);
                  const def = COUNTRIES.find((x) => x.name === c)?.city;
                  if (def && !a.city.trim()) set('city', def);
                }} />
                <p className="text-[11px] text-white/30 mt-3">
                  46 countries · global recipe database covers 7 cuisine clusters
                </p>
              </>
            )}

            {step === 2 && (
              <div className="max-w-sm">
                <Input value={a.city} onChange={(e) => set('city', e.target.value)}
                  placeholder={COUNTRIES.find((c) => c.name === a.country)?.city ?? 'Your city'}
                  className="god-input h-12 rounded-xl text-base" aria-label="City" />
                {COUNTRIES.find((c) => c.name === a.country) && (
                  <p className="text-[11px] text-white/30 mt-2">
                    Suggested: {COUNTRIES.find((c) => c.name === a.country)?.city} · press Continue
                  </p>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="god-panel rounded-2xl p-6 flex flex-col items-center text-center gap-3">
                <CloudSunIcon className="h-8 w-8 text-[#8FE8B0]" />
                <div className="text-lg font-semibold">Live weather sync enabled</div>
                <div className="text-white/50 text-sm max-w-md">
                  When you generate your plan, we pull the current forecast for{' '}
                  <span className="text-[#C8F169] font-medium">{a.city || COUNTRIES.find((c) => c.name === a.country)?.city || 'your city'}</span>{' '}
                  and adapt meals: 32°C → ceviche &amp; smoothies · 5°C → tagines &amp; stews.
                </div>
                {weatherPreview && (
                  <div className="mt-1 px-4 py-2 rounded-full bg-[#8FE8B0]/10 border border-[#8FE8B0]/30 text-[#C9F5DB] text-sm god-cyan-glow-pulse">
                    {weatherPreview} right now
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <OptionGrid cols={3}>
                {DIET_OPTS.map((o) => (
                  <Option key={o.v} selected={a.diet === o.v} onClick={pick(() => set('diet', o.v))}
                    emoji={o.icon} label={o.label} />
                ))}
              </OptionGrid>
            )}

            {step === 5 && (
              <>
                <OptionGrid cols={2}>
                  {ALLERGEN_OPTIONS.map((al) => {
                    const on = a.allergies.includes(al.id);
                    return (
                      <Option key={al.id} selected={on}
                        onClick={() => set('allergies', on ? a.allergies.filter((x) => x !== al.id) : [...a.allergies, al.id])}
                        emoji={al.icon} label={al.label} multi />
                    );
                  })}
                </OptionGrid>
                <button onClick={pick(() => set('allergies', []))}
                  className="mt-4 text-sm text-white/40 hover:text-[#C8F169] transition-colors underline underline-offset-4">
                  I have no allergies
                </button>
              </>
            )}

            {step === 6 && (
              <div className="max-w-xs">
                <NumberField value={a.age} onChange={(v) => set('age', v)} suffix="years" min={14} max={90} placeholder="Your age" />
                {a.age > 0 && a.age < 18 && (
                  <p className="mt-4 text-sm text-amber-200 bg-amber-400/10 border border-amber-300/30 rounded-xl px-4 py-3" role="alert">
                    Plate Architect is for adults (18+). Growing bodies need pediatric-guided nutrition — please work with your doctor or a registered dietitian instead of an app-set target.
                  </p>
                )}
              </div>
            )}

            {step === 7 && (
              <OptionGrid cols={2}>
                <Option selected={a.gender === 'male'} onClick={pick(() => set('gender', 'male'))} emoji="👨" label="Male" />
                <Option selected={a.gender === 'female'} onClick={pick(() => set('gender', 'female'))} emoji="👩" label="Female" />
              </OptionGrid>
            )}

            {step === 8 && (
              <div className="max-w-lg">
                <div className="grid sm:grid-cols-2 gap-4">
                  <NumberField value={a.weightKg} onChange={(v) => set('weightKg', v)} suffix="kg" min={30} max={300} step={0.5} placeholder="Weight" />
                  <NumberField value={a.heightCm} onChange={(v) => set('heightCm', v)} suffix="cm" min={120} max={230} placeholder="Height" />
                </div>
                {a.weightKg >= 30 && a.heightCm >= 120 && a.weightKg / ((a.heightCm / 100) ** 2) < 18.5 && (
                  <p className="mt-4 text-sm text-amber-200 bg-amber-400/10 border border-amber-300/30 rounded-xl px-4 py-3" role="alert">
                    Your BMI is below the healthy range (18.5), so we can&apos;t safely set general targets here. Please work with your doctor or a registered dietitian who can build a plan around your needs.
                  </p>
                )}
              </div>
            )}

            {step === 9 && (
              <OptionGrid cols={1}>
                {(Object.keys(WORKOUT_FREQ_LABEL) as (keyof typeof WORKOUT_FREQ_LABEL)[]).map((k) => (
                  <Option key={k} selected={a.workoutFreq === k} onClick={pick(() => set('workoutFreq', k))}
                    label={WORKOUT_FREQ_LABEL[k]} big />
                ))}
              </OptionGrid>
            )}

            {step === 10 && (
              <OptionGrid cols={3}>
                {WORKOUT_TYPE_OPTS.map((o) => (
                  <Option key={o.v} selected={a.workoutType === o.v} onClick={pick(() => set('workoutType', o.v))}
                    emoji={o.icon} label={o.label} desc={o.desc} />
                ))}
              </OptionGrid>
            )}

            {step === 11 && (
              <div className="max-w-md">
                <div className="flex items-baseline justify-between mb-4">
                  <div className="font-display text-4xl font-bold god-text-gold">{a.sleepHours}h</div>
                  <div className="text-white/40 text-sm">per night</div>
                </div>
                <Slider value={[a.sleepHours]} min={3} max={12} step={0.5}
                  onValueChange={(v) => set('sleepHours', v[0])}
                  className="[&_[data-slot=slider-range]]:bg-gradient-to-r [&_[data-slot=slider-range]]:from-[#7CB23D] [&_[data-slot=slider-range]]:to-[#C8F169]"
                  aria-label="Sleep hours" />
                <div className="flex justify-between text-[11px] text-white/30 mt-2"><span>3h</span><span>12h</span></div>
                {a.sleepHours < 6 && (
                  <p className="mt-4 text-sm text-[#C9F5DB] bg-[#8FE8B0]/8 border border-[#8FE8B0]/25 rounded-xl px-4 py-3">
                    Sleep debt detected → protein moves up inside your range to protect lean mass, with magnesium-rich dinners.
                  </p>
                )}
                <div className="mt-8">
                  <div className="text-sm font-semibold text-white/70 mb-2.5">How is your appetite, usually?</div>
                  <OptionGrid cols={2}>
                    {APPETITE_OPTS.map((o) => (
                      <Option key={o.v} selected={a.appetite === o.v} onClick={() => set('appetite', o.v)}
                        label={o.label} desc={o.desc} />
                    ))}
                  </OptionGrid>
                </div>
              </div>
            )}

            {step === 12 && (
              <OptionGrid cols={3}>
                {STRESS_OPTS.map((o) => (
                  <Option key={o.v} selected={a.stressLevel === o.v} onClick={pick(() => set('stressLevel', o.v))}
                    emoji={o.icon} label={o.label} />
                ))}
              </OptionGrid>
            )}

            {step === 13 && (
              <div className="space-y-8">
                {/* Conditions — mandatory in the main flow, not Deep-Scan-only */}
                <div>
                  <div className="text-sm font-semibold text-white/70 mb-2.5">
                    Any diagnosed conditions? <span className="text-white/35 font-normal">(required — choose None if none apply)</span>
                  </div>
                  <OptionGrid cols={2}>
                    {CONDITION_OPTS.map((o) => (
                      <Option key={o.v} selected={(a.conditions ?? []).includes(o.v)}
                        onClick={() => toggleCondition(o.v)}
                        emoji={o.icon} label={o.label} multi />
                    ))}
                  </OptionGrid>
                </div>

                {a.conditions?.includes('diabetes') && (
                  <div>
                    <div className="text-sm font-semibold text-white/70 mb-2.5">Which type of diabetes?</div>
                    <OptionGrid cols={3}>
                      {DIABETES_TYPE_OPTS.map((o) => (
                        <Option key={o.v} selected={a.diabetesType === o.v}
                          onClick={() => set('diabetesType', o.v)} label={o.label} />
                      ))}
                    </OptionGrid>
                  </div>
                )}

                <div>
                  <div className="text-sm font-semibold text-white/70 mb-2.5">
                    Medication <span className="text-white/35 font-normal">(required — food changes can interact with some medicines)</span>
                  </div>
                  <OptionGrid cols={2}>
                    {MEDICATION_OPTS.map((o) => (
                      <Option key={o.v} selected={(a.medication ?? []).includes(o.v)}
                        onClick={() => toggleMedication(o.v)}
                        emoji={o.icon} label={o.label} multi />
                    ))}
                  </OptionGrid>
                </div>

                <div>
                  <div className="text-sm font-semibold text-white/70 mb-2.5">
                    Do you have a current or past eating disorder?
                  </div>
                  <OptionGrid cols={2}>
                    <Option selected={a.eatingDisorder === false} onClick={() => set('eatingDisorder', false)} label="No" />
                    <Option selected={a.eatingDisorder === true} onClick={() => set('eatingDisorder', true)} label="Yes" desc="We will refer you to specialist care" />
                  </OptionGrid>
                </div>

                {a.gender === 'female' && (
                  <>
                    <div>
                      <div className="text-sm font-semibold text-white/70 mb-2.5">Menopause status</div>
                      <OptionGrid cols={2}>
                        {MENOPAUSE_OPTS.map((o) => (
                          <Option key={o.v} selected={a.menopauseStatus === o.v}
                            onClick={() => {
                              set('menopauseStatus', o.v);
                              if (o.v === 'menopause' || o.v === 'postmenopause') set('cyclePhase', null);
                            }}
                            label={o.label} desc={o.desc} />
                        ))}
                      </OptionGrid>
                    </div>

                    {/* Cycle question skipped at 55+ or in/after menopause */}
                    {a.age < 55 && a.menopauseStatus !== 'menopause' && a.menopauseStatus !== 'postmenopause' ? (
                      <div>
                        <div className="text-sm font-semibold text-white/70 mb-2.5">
                          Menstrual cycle phase <span className="text-white/35 font-normal">(optional)</span>
                        </div>
                        <OptionGrid cols={2}>
                          {CYCLE_OPTS.map((o) => (
                            <Option key={o.v} selected={a.cyclePhase === o.v} onClick={() => set('cyclePhase', o.v)}
                              label={o.label} desc={o.desc} />
                          ))}
                        </OptionGrid>
                        <button onClick={() => set('cyclePhase', null)}
                          className="mt-3 text-sm text-white/40 hover:text-[#C8F169] transition-colors underline underline-offset-4">
                          Prefer not to say
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-white/40">Cycle-phase questions skipped — they don&apos;t apply at 55+ or in/after menopause.</p>
                    )}

                    <div>
                      <div className="text-sm font-semibold text-white/70 mb-2.5">
                        Are you pregnant or breastfeeding? <span className="text-white/35 font-normal">(required)</span>
                      </div>
                      <OptionGrid cols={3}>
                        {([{ v: 'no', label: 'No', desc: '' }, { v: 'pregnant', label: 'Pregnant', desc: 'Specialist referral' }, { v: 'breastfeeding', label: 'Breastfeeding', desc: 'Specialist referral' }] as const).map((o) => (
                          <Option key={o.v} selected={a.pregnancy === o.v} onClick={() => set('pregnancy', o.v)}
                            label={o.label} desc={o.desc} />
                        ))}
                      </OptionGrid>
                    </div>

                    <div>
                      <div className="text-sm font-semibold text-white/70 mb-2.5">Are you trying to conceive?</div>
                      <OptionGrid cols={2}>
                        <Option selected={a.tryingToConceive === false} onClick={() => set('tryingToConceive', false)} label="No" />
                        <Option selected={a.tryingToConceive === true} onClick={() => set('tryingToConceive', true)} label="Yes" desc="Specialist referral" />
                      </OptionGrid>
                    </div>
                  </>
                )}

                {/* Hard-stop referral — no plan, no paywall; change an answer if tapped by mistake */}
                {hardStopReason(a) && (
                  <p className="text-sm text-amber-200 bg-amber-400/10 border border-amber-300/30 rounded-xl px-4 py-3" role="alert">
                    {hardStopReason(a)}
                  </p>
                )}
              </div>
            )}

            {step === 14 && (
              <OptionGrid cols={2}>
                {MACRO_OPTS.map((o) => (
                  <Option key={o.v} selected={a.macroPref === o.v} onClick={pick(() => set('macroPref', o.v))}
                    emoji={o.icon} label={o.label} desc={o.desc} />
                ))}
              </OptionGrid>
            )}

            {step === 15 && (
              <OptionGrid cols={2}>
                {COOK_OPTS.map((o) => (
                  <Option key={o.v} selected={a.cookingTime === o.v} onClick={pick(() => set('cookingTime', o.v))}
                    label={o.label} desc={o.desc} />
                ))}
              </OptionGrid>
            )}

            {/* ── DEEP HEALTH SCAN — 8 living signals ── */}
            {step === 16 && (
              <div className="god-panel rounded-3xl p-8 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#8FE8B0]/20 to-transparent border border-[#8FE8B0]/30 flex items-center justify-center">
                    <ScanSearch className="h-6 w-6 text-[#8FE8B0]" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-lg">Deep Health Scan</div>
                    <div className="text-[11px] uppercase tracking-[0.2em] text-[#C9F5DB]">Architect tier · unlocked for you</div>
                  </div>
                </div>
                <p className="text-white/55 text-sm leading-relaxed">
                  Basic apps stop at height and weight. We map <b className="text-white">8 living signals</b> — energy dips, mood,
                  thermal constitution, digestion, exposure load, conditions, recovery &amp; immunity (including vaccination windows)
                  and cravings — then fuse them with live weather into one nutrition strategy.
                </p>
                <div className="grid grid-cols-2 gap-2 mt-5">
                  {['Blood-sugar timing', 'Mood & gut–brain', 'Cooling vs warming', 'Gut protocol', 'Detox support load', 'Condition-aware rules', 'Recovery nutrition', 'Craving blunting'].map((s) => (
                    <div key={s} className="flex items-center gap-2 text-xs text-white/50 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                      <Check className="h-3.5 w-3.5 text-[#C8F169] shrink-0" /> {s}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-white/30 mt-4">
                  ~90 seconds · every question optional · answers stay private (see our <a href="/privacy" className="underline hover:text-white/50">privacy policy</a>).
                </p>
                {/* V3.1 quick intake — the honest fast path: the 16 core
                    questions are done; the Deep Scan is OPTIONAL and can be
                    completed later from the dashboard. No constraints are
                    weakened (all skipped fields default to "not shared"). */}
                <button
                  onClick={() => setStep(24)}
                  className="god-touch mt-4 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-white/70 transition hover:border-[#C8F169]/40 hover:text-[#C8F169]">
                  Short on time? Skip the Deep Scan — finish with the 16 core questions (~2 min total)
                </button>
                <p className="text-[10px] text-white/25 mt-2">
                  Your plan is complete and fully audited either way — the Scan adds signal-tuned refinements you can add later.
                </p>
              </div>
            )}

            {step === 17 && (
              <OptionGrid cols={1}>
                {ENERGY_OPTS.map((o) => (
                  <Option key={o.v} selected={a.deepScan?.energyPattern === o.v}
                    onClick={pick(() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), energyPattern: o.v }))}
                    emoji={o.icon} label={o.label} desc={o.desc} big />
                ))}
              </OptionGrid>
            )}

            {step === 18 && (
              <MultiGrid
                options={MOOD_OPTS}
                selected={a.deepScan?.mood ?? []}
                onToggle={(v) => {
                  const cur = a.deepScan?.mood ?? [];
                  const nextArr = cur.includes(v as typeof MOOD_OPTS[number]['v']) ? cur.filter((x) => x !== v) : [...cur, v];
                  set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), mood: nextArr as typeof cur });
                }}
                onSkip={() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), mood: [] })}
                skipLabel="Skip — mood is fine"
              />
            )}

            {step === 19 && (
              <OptionGrid cols={2}>
                {BODYHEAT_OPTS.map((o) => (
                  <Option key={o.v} selected={a.deepScan?.bodyHeat === o.v}
                    onClick={pick(() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), bodyHeat: o.v }))}
                    emoji={o.icon} label={o.label} desc={o.desc} />
                ))}
              </OptionGrid>
            )}

            {step === 20 && (
              <MultiGrid
                options={DIGEST_OPTS}
                selected={a.deepScan?.digestion ?? []}
                onToggle={(v) => {
                  const cur = a.deepScan?.digestion ?? [];
                  const nextArr = cur.includes(v as typeof DIGEST_OPTS[number]['v']) ? cur.filter((x) => x !== v) : [...cur, v];
                  set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), digestion: nextArr as typeof cur });
                }}
                onSkip={() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), digestion: [] })}
                skipLabel="Skip — digestion is fine"
              />
            )}

            {step === 21 && (
              <MultiGrid
                options={EXPOSURE_OPTS}
                selected={a.deepScan?.exposome ?? []}
                onToggle={(v) => {
                  const cur = a.deepScan?.exposome ?? [];
                  const nextArr = cur.includes(v as typeof EXPOSURE_OPTS[number]['v']) ? cur.filter((x) => x !== v) : [...cur, v];
                  set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), exposome: nextArr as typeof cur });
                }}
                onSkip={() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), exposome: [] })}
                skipLabel="Skip — minimal exposure"
              />
            )}

            {step === 22 && (
              <MultiGrid
                options={CONDITION_OPTS}
                selected={a.conditions ?? a.deepScan?.conditions ?? []}
                onToggle={(v) => toggleCondition(v as ConditionSign)}
              />
            )}

            {step === 23 && (
              <OptionGrid cols={1}>
                {RECOVERY_OPTS.map((o) => (
                  <Option key={o.v} selected={a.deepScan?.recovery === o.v}
                    onClick={pick(() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), recovery: o.v }))}
                    emoji={o.icon} label={o.label} desc={o.desc} big />
                ))}
              </OptionGrid>
            )}

            {step === 24 && (
              <>
                <OptionGrid cols={2}>
                  {CRAVING_OPTS.map((o) => (
                    <Option key={o.v} selected={a.deepScan?.cravings === o.v}
                      onClick={pick(() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), cravings: o.v }))}
                      emoji={o.icon} label={o.label} desc={o.desc} />
                  ))}
                </OptionGrid>
                {/* meals you love — locked into the plan, swap-able later */}
                <LikedPicker candidates={likedCands} liked={liked} onToggle={toggleLiked} />
                {/* food-style preference — shapes the whole plan */}
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
                  className="mt-4 god-panel rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <UtensilsCrossed className="h-4 w-4 text-[#C8F169]" aria-hidden />
                    <span className="text-[11px] uppercase tracking-[0.2em] text-white/45 font-semibold">Food style</span>
                    <span className="ml-auto text-[10px] text-white/30">ආහාර විලාසය</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { v: 'local', t: 'Local · දේශීය', d: 'Your country\'s dishes first' },
                      { v: 'mixed', t: 'Mixed · මිශ්‍ර', d: 'Local base + global variety' },
                      { v: 'western', t: 'Western · බටහිර', d: 'International-leaning plates' },
                    ] as const).map(o => (
                      <button key={o.v} type="button" onClick={pick(() => set('cuisinePref', o.v))}
                        aria-pressed={(a.cuisinePref ?? 'local') === o.v}
                        className={`rounded-xl border p-3 text-left transition-all ${((a.cuisinePref ?? 'local') === o.v)
                          ? 'border-[#C8F169]/60 bg-[#C8F169]/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'}`}>
                        <div className={`text-xs font-bold ${(a.cuisinePref ?? 'local') === o.v ? 'text-[#C8F169]' : 'text-white/70'}`}>{o.t}</div>
                        <div className="text-[10px] text-white/35 mt-0.5">{o.d}</div>
                      </button>
                    ))}
                  </div>
                </motion.div>
                {referral && (
                  <p className="mt-4 text-sm text-amber-200 bg-amber-400/10 border border-amber-300/30 rounded-xl px-4 py-3" role="alert">{referral}</p>
                )}
                {/* contact — powers the emailed plan + personalization */}
                <ContactCard a={a} set={set} />
                {/* endowment recap — the user sees exactly what they architected */}
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
                  className="mt-6 god-panel god-panel-gold rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Flame className="h-4 w-4 text-[#C8F169]" aria-hidden />
                    <span className="text-[11px] uppercase tracking-[0.2em] text-white/45 font-semibold">Your architecture spec</span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {[
                      GOAL_OPTS.find((g) => g.v === a.goal)?.label ?? a.goal,
                      `${a.city || COUNTRIES.find((c) => c.name === a.country)?.city || a.country}, ${a.country}`,
                      DIET_OPTS.find((d) => d.v === a.diet)?.label ?? a.diet,
                      a.allergies.length ? `${a.allergies.length} allergen-free` : 'Allergen-safe',
                      `${MACRO_OPTS.find((m) => m.v === a.macroPref)?.label ?? 'Balanced'} macros`,
                      `${a.deepScan ? Object.values(a.deepScan).filter((v) => (Array.isArray(v) ? v.length : v) ? true : false).length : 0}/8 signals`,
                      `${precision}% precision`,
                    ].map((chip) => (
                      <span key={chip} className="god-spec-chip rounded-full px-3 py-1.5 text-white/75">{chip}</span>
                    ))}
                  </div>
                  <p className="text-[11px] text-white/35 mt-3">
                    Tap <span className="text-[#C8F169]">Generate My Plan</span> — NASM math, live weather and the 29-gate audit run in about a minute.
                  </p>
                </motion.div>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* milestone celebration — transient, honest, tied to real progress */}
      <AnimatePresence>
        {milestone && (
          <motion.div key={milestone}
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 god-milestone rounded-2xl px-6 py-3.5 relative overflow-hidden"
            role="status">
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" aria-hidden />
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#C8F169] shrink-0" aria-hidden />
              <span className="text-sm font-semibold text-white/90">{milestone}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* footer */}
      <footer className="sticky bottom-0 border-t border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <div className="flex-1 text-xs text-white/35">
            {step >= 24
              ? 'Final step — your plan is one tap away'
              : step === 16
                ? '8 signals · ~90 seconds · all optional'
                : `${Math.max(0, TOTAL_Q - questionIndex(step))} questions left · ~${Math.max(1, (TOTAL_Q - questionIndex(step)) * 10)}s`}
            {founders && (
              <span className="hidden sm:inline text-white/25">
                {' · '}
                <Flame className="inline h-3 w-3 text-[#C8F169]/70 -mt-0.5" aria-hidden />{' '}
                {founders.claimed} plans architected · {founders.left} founding spots left
              </span>
            )}
          </div>
          {error && <div className="text-red-400 text-xs mr-2">{error}</div>}
          {step === 24 ? (
            <div className="flex items-center gap-3">
              {/* AUDIT Phase 6: explicit health-data consent — the privacy
                 policy promised it; the UI now collects it for real. */}
              <label className="flex items-start gap-2 text-[11px] text-white/45 max-w-md cursor-pointer">
                <input type="checkbox" checked={consentOk} onChange={(e) => setConsentOk(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#C8F169]" />
                <span>
                  I confirm my answers are accurate and I understand Plate Architect provides{' '}
                  <a href="/disclaimer" target="_blank" rel="noopener noreferrer" className="underline hover:text-white/70">general nutrition information, not medical advice</a>{' '}
                  (required).
                </span>
              </label>
              <Button onClick={finish} disabled={!canContinue || submitting}
                className="god-btn-gold font-semibold rounded-xl h-12 px-8 disabled:opacity-40 shrink-0">
                {submitting ? 'Building…' : 'Generate My Plan'} {!submitting && <Check className="ml-1 h-4 w-4" />}
              </Button>
            </div>
          ) : (
            <Button onClick={next} disabled={!canContinue}
              className="god-btn-gold font-semibold rounded-xl h-12 px-8 disabled:opacity-40">
              {step === 15 ? 'Unlock Deep Scan' : 'Continue'}
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}

// ── building blocks ──────────────────────────────────────────────

/** "Meals you love" — optional multi-select from diet-compliant local recipes. */
interface LikedCandidate { id: string; name: string; emoji: string; calories: number; protein: number; mealType: string; country: string }

/** Final-step contact card — name + email required, WhatsApp optional. */
function ContactCard({ a, set }: {
  a: OnboardingAnswers;
  set: <K extends keyof OnboardingAnswers>(k: K, v: OnboardingAnswers[K]) => void;
}) {
  const email = (a.email ?? '').trim();
  const emailOk = email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
      className="mt-4 god-panel god-panel-gold rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-1.5">
        <Mail className="h-4 w-4 text-[#C8F169]" aria-hidden />
        <span className="text-[11px] uppercase tracking-[0.2em] text-white/45 font-semibold">Where should we send your plan?</span>
      </div>
      <p className="text-[11px] text-white/40 mb-4">
        Your audited plan, targets and daily coach brief land in your inbox — plus your founder-price guarantee. WhatsApp is optional, for plan updates.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="pa-name" className="text-[10px] uppercase tracking-wider text-white/40 font-bold mb-1 block">Your name *</label>
          <Input id="pa-name" autoComplete="name" value={a.fullName ?? ''} onChange={e => set('fullName', e.target.value)}
            placeholder="Nuwan Perera" className="bg-white/5 border-white/10 rounded-xl" />
        </div>
        <div>
          <label htmlFor="pa-email" className="text-[10px] uppercase tracking-wider text-white/40 font-bold mb-1 block">Email *</label>
          <Input id="pa-email" type="email" autoComplete="email" value={a.email ?? ''} onChange={e => set('email', e.target.value)}
            placeholder="you@email.com" aria-invalid={email !== '' && !emailOk}
            className={`bg-white/5 rounded-xl ${emailOk ? 'border-white/10' : 'border-red-400/50'}`} />
          {email !== '' && !emailOk && <div className="text-[10px] text-red-400 mt-1">Enter a valid email — your plan is delivered there.</div>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pa-wa" className="text-[10px] uppercase tracking-wider text-white/40 font-bold mb-1 block">WhatsApp (optional)</label>
          <Input id="pa-wa" type="tel" autoComplete="tel" value={a.whatsapp ?? ''} onChange={e => set('whatsapp', e.target.value)}
            placeholder="+94 77 123 4567" className="bg-white/5 border-white/10 rounded-xl" />
        </div>
      </div>
      <p className="text-[10px] text-white/30 mt-3">We never share your data. One-tap unsubscribe in every email. See our <a href="/privacy" className="underline hover:text-white/60">privacy policy</a>.</p>
    </motion.div>
  );
}

function LikedPicker({ candidates, liked, onToggle }: {
  candidates: LikedCandidate[];
  liked: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
      className="mt-6 god-panel rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-[#C8F169]" aria-hidden />
          <span className="text-[11px] uppercase tracking-[0.2em] text-white/45 font-semibold">Meals you love</span>
        </div>
        <span className="text-[10px] text-white/30">{liked.length ? `${liked.length}/20 locked in` : 'optional · pick up to 20'}</span>
      </div>
      <p className="text-[11px] text-white/40 mb-3">
        Tap the dishes you already love — the engine locks them into your week (scaled to your targets), and they rank first when you swap any meal later.
      </p>
      {candidates.length === 0 ? (
        <div className="text-xs text-white/30 py-2">Loading local favorites…</div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {candidates.map((c) => {
            const on = liked.includes(c.id);
            return (
              <button key={c.id} onClick={() => onToggle(c.id)} aria-pressed={on}
                className={`rounded-full px-3 py-1.5 text-xs border transition-all ${on
                  ? 'border-[#C8F169]/60 bg-[#C8F169]/12 text-[#C8F169] god-cyan-glow-pulse'
                  : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white/85'}`}>
                {c.emoji} {c.name} <span className="text-white/30">· {c.calories} kcal</span>
              </button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

function OptionGrid({ cols, children }: { cols: 1 | 2 | 3 | 4; children: React.ReactNode }) {
  const c = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[cols];
  return <div className={`grid ${c} gap-3`}>{children}</div>;
}

/** Multi-select grid with a skip shortcut — used by the Deep Health Scan. */
function MultiGrid({ options, selected, onToggle, onSkip, skipLabel }: {
  options: readonly { v: string; label: string; icon?: string; desc?: string }[];
  selected: readonly string[];
  onToggle: (v: string) => void;
  onSkip?: () => void;
  skipLabel?: string;
}) {
  return (
    <>
      <OptionGrid cols={2}>
        {options.map((o) => (
          <Option key={o.v} selected={selected.includes(o.v)} onClick={() => onToggle(o.v)}
            emoji={o.icon} label={o.label} desc={o.desc} multi />
        ))}
      </OptionGrid>
      {onSkip && skipLabel && (
        <button onClick={onSkip}
          className="mt-4 text-sm text-white/40 hover:text-[#C8F169] transition-colors underline underline-offset-4">
          {skipLabel}
        </button>
      )}
    </>
  );
}

function Option({ selected, onClick, emoji, label, desc, big, multi }: {
  selected: boolean; onClick: () => void; emoji?: string; label: string;
  desc?: string; big?: boolean; multi?: boolean;
}) {
  return (
    <motion.button onClick={onClick} aria-pressed={selected}
      whileTap={{ scale: 0.965 }}
      className={`god-option rounded-2xl text-left p-4 flex items-center gap-3 transition-shadow ${selected ? 'god-option-selected god-cyan-glow-pulse' : ''}`}>
      {emoji && <span className={big ? 'text-3xl' : 'text-2xl'} aria-hidden>{emoji}</span>}
      <span className="min-w-0">
        <span className={`block font-semibold truncate ${big ? 'text-base' : 'text-sm'}`}>{label}</span>
        {desc && <span className="block text-xs text-white/40 mt-0.5 truncate">{desc}</span>}
      </span>
      {selected && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 24 }}
          className="ml-auto shrink-0 h-5 w-5 rounded-full bg-[#C8F169] flex items-center justify-center">
          <Check className="h-3.5 w-3.5 text-black" strokeWidth={3} />
        </motion.span>
      )}
      {multi && !selected && <Check className="ml-auto h-4 w-4 text-white/15" />}
    </motion.button>
  );
}

function CountryPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(s) || c.city.toLowerCase().includes(s)) : COUNTRIES;
  }, [q]);
  return (
    <div>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search country…"
        className="god-input h-11 rounded-xl mb-3" aria-label="Search countries" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[380px] overflow-y-auto god-scrollbar pr-1" role="listbox" aria-label="Countries">
        {list.map((c) => (
          <button key={c.code} role="option" aria-selected={value === c.name}
            onClick={() => onChange(c.name)}
            className={`god-option rounded-xl px-3 py-2.5 flex items-center gap-2 text-sm ${value === c.name ? 'god-option-selected' : ''}`}>
            <span className="text-xl" aria-hidden>{c.flag}</span>
            <span className="truncate">{c.name}</span>
          </button>
        ))}
        {list.length === 0 && <div className="col-span-full text-center text-white/35 text-sm py-8">No countries match “{q}”</div>}
      </div>
    </div>
  );
}

function NumberField({ value, onChange, suffix, min, max, step = 1, placeholder }: {
  value: number; onChange: (v: number) => void; suffix: string; min: number; max: number; step?: number; placeholder?: string;
}) {
  // tap-to-type: the big number IS the input (numeric keyboard on mobile).
  // Sliders proved too imprecise on phones — steppers remain for nudging.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    setDraft(null);
  };
  return (
    <div className="god-panel rounded-2xl p-5 text-center">
      <input
        type="text" inputMode="decimal" autoComplete="off"
        value={draft ?? (value ? String(value) : '')}
        placeholder={placeholder ?? suffix}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d.]/g, ''))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        aria-label={`Your ${suffix}`}
        className="w-full bg-transparent border-none outline-none text-center font-display text-5xl font-bold god-text-gold tabular-nums focus:bg-[#C8F169]/5 rounded-xl py-1"
      />
      <div className="text-white/40 text-xs uppercase tracking-widest mt-1">{suffix} — type or tap ±</div>
      <div className="flex items-center justify-center gap-4 mt-4">
        <Button variant="outline" size="icon" aria-label={`Decrease ${suffix}`}
          onClick={() => onChange(value ? Math.max(min, +(value - step).toFixed(1)) : 0)}
          className="rounded-full border-white/15 text-white/70 bg-transparent hover:bg-white/5 hover:text-white h-12 w-12 text-xl">−</Button>
        <Button variant="outline" size="icon" aria-label={`Increase ${suffix}`}
          onClick={() => onChange(value ? Math.min(max, +(value + step).toFixed(1)) : min)}
          className="rounded-full border-white/15 text-white/70 bg-transparent hover:bg-white/5 hover:text-white h-12 w-12 text-xl">+</Button>
      </div>
      <div className="text-[10px] text-white/25 mt-3 tabular-nums">{min}–{max} {suffix}</div>
    </div>
  );
}
