'use client';

// ═══════════════════════════════════════════════════════════════
// ONBOARDING QUESTIONNAIRE — 16-question NASM assessment + 8-signal
// Deep Health Scan (energy · mood · body heat · digestion · exposome
// · conditions · recovery/immunity · cravings).
// God Mode UI · Black / Gold / Cyan
// Endowment-engine: every answer deepens investment in the plan.
// ═══════════════════════════════════════════════════════════════
import { useCallback, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import {
  ChevronLeft, Target, Globe2, Leaf, ShieldAlert, Cake,
  User, Scale, Dumbbell, Zap, Moon, Brain, Flower2, PieChart, Timer, Check,
  BatteryCharging, Smile, ThermometerSun, Soup, Wind, Stethoscope, ShieldPlus, Cookie, ScanSearch,
} from 'lucide-react';
import { COUNTRIES, ALLERGENS } from '@/lib/countries';
import { WORKOUT_FREQ_LABEL } from '@/lib/nasm';
import { EMPTY_DEEP_SCAN, } from '@/lib/types';
import type { OnboardingAnswers } from '@/lib/types';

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
  age: 28,
  gender: 'male',
  weightKg: 75,
  heightCm: 175,
  workoutFreq: '3_4',
  workoutType: 'mixed',
  sleepHours: 7,
  stressLevel: 'moderate',
  cyclePhase: null,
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
  { v: 'strength', label: 'Strength', icon: '🏋️' },
  { v: 'cardio', label: 'Cardio', icon: '🏃' },
  { v: 'hiit', label: 'HIIT', icon: '⚡' },
  { v: 'mixed', label: 'Mixed', icon: '🔀' },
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
  { v: 'balanced', label: 'Balanced', desc: '30P / 40C / 30F', icon: '⚖️' },
  { v: 'high_protein', label: 'High Protein', desc: '42P / 30C / 28F', icon: '🥩' },
  { v: 'low_carb', label: 'Low Carb', desc: '38P / 20C / 42F', icon: '🚫🍞' },
  { v: 'keto', label: 'Keto', desc: '28P / 5C / 67F', icon: '🥑' },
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
  { icon: Moon, title: 'Sleep', sub: 'Under 6h? We raise protein to protect lean mass.' },
  { icon: Brain, title: 'Stress level', sub: 'High stress raises cortisol — your plan counters it.' },
  { icon: Flower2, title: 'Menstrual cycle phase (optional)', sub: 'Hormone-synced nutrition — iron, magnesium & carb timing.' },
  { icon: PieChart, title: 'Macro split preference', sub: 'NASM-compliant ranges — pick your style.' },
  { icon: Timer, title: 'Cooking time per meal', sub: 'Your plan fits your real life.' },
  // ── Deep Health Scan ──
  { icon: ScanSearch, title: 'Deep Health Scan — unlocked', sub: '8 living signals most nutritionists never ask. 90 seconds. Every answer rewires your plan.' },
  { icon: BatteryCharging, title: 'When does your energy dip?', sub: 'Blood-sugar kinetics decide your crash — we architect meals around your dip pattern.' },
  { icon: Smile, title: 'How have you been feeling?', sub: 'The gut–brain axis is real science (SMILES trial) — mood signals shape your food architecture.', optional: true },
  { icon: ThermometerSun, title: 'How does your body run — hot or cold?', sub: 'Your thermal constitution is fused with live weather to steer cooling vs warming meals.' },
  { icon: Soup, title: 'How is your digestion?', sub: 'Bloating, reflux, regularity — the gut protocol shapes fiber pacing and cooking methods.', optional: true },
  { icon: Wind, title: 'What does your body process daily?', sub: 'Alcohol, smoke, late screens, processed foods, pollution — your detox-support load, honestly measured.', optional: true },
  { icon: Stethoscope, title: 'Any diagnosed conditions?', sub: 'Each condition rewires the plan — PCOS goes low-GI, cholesterol goes soluble-fiber, BP goes DASH. Stored privately, never shared.', optional: true },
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
const AUTO_ADVANCE = new Set([0, 2, 3, 4, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17, 19, 23, 24]);
// multi-select steps that offer a skip shortcut
const SKIPPABLE = new Set([18, 20, 21, 22]);
const TOTAL_Q = 24; // 16 core + 8 scan (intro screen not counted)

function questionIndex(step: number): number {
  if (step <= 15) return step + 1;      // 1..16
  if (step === 16) return 16;           // intro holds at 16
  return step - 1;                       // 17..24
}

export default function OnboardingQuestionnaire({ onComplete, onExit, submitting, error }: Props) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<OnboardingAnswers>(DEFAULTS);
  const [weatherPreview, setWeatherPreview] = useState<string | null>(null);

  const set = useCallback(<K extends keyof OnboardingAnswers>(k: K, v: OnboardingAnswers[K]) => {
    setA((p) => ({ ...p, [k]: v }));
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

  const pick = (fn: () => void) => () => { fn(); if (AUTO_ADVANCE.has(step)) setTimeout(next, 240); };

  const canContinue = useMemo(() => {
    switch (step) {
      case 0: return !!a.goal;
      case 1: return !!a.country;
      case 2: return a.city.trim().length >= 2;
      case 3: return true;
      case 4: return !!a.diet;
      case 5: return true;
      case 6: return a.age >= 14 && a.age <= 90;
      case 7: return !!a.gender;
      case 8: return a.weightKg >= 30 && a.weightKg <= 300 && a.heightCm >= 120 && a.heightCm <= 230;
      case 9: return !!a.workoutFreq;
      case 10: return !!a.workoutType;
      case 11: return a.sleepHours >= 3 && a.sleepHours <= 12;
      case 12: return !!a.stressLevel;
      case 13: return true; // optional
      case 14: return !!a.macroPref;
      case 15: return !!a.cookingTime;
      default: return true; // Deep Scan: intro + 8 optional signals
    }
  }, [step, a]);

  const finish = () => { if (canContinue && !submitting) onComplete(a); };
  const meta = STEP_META[Math.min(step, STEP_META.length - 1)];
  const Icon = meta.icon;

  return (
    <div className="god-root min-h-screen flex flex-col">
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
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#a8842a] via-[#f5c84c] to-[#00e5ff]"
                animate={{ width: `${(questionIndex(step) / TOTAL_Q) * 100}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            </div>
          </div>
        </div>
      </header>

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
                <Icon className="h-5 w-5 text-[#f5c84c]" />
              </div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-white/35 font-semibold">
                {step >= 24 ? 'Final Question' : step === 16 ? 'Deep Health Scan' : `Question ${questionIndex(step)}`}
              </div>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-1.5">
              {meta.title}
            </h1>
            <p className="text-white/45 text-sm sm:text-[15px] mb-8 max-w-xl">
              {meta.sub}
            </p>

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
                <CloudSunIcon className="h-8 w-8 text-[#00e5ff]" />
                <div className="text-lg font-semibold">Live weather sync enabled</div>
                <div className="text-white/50 text-sm max-w-md">
                  When you generate your plan, we pull the current forecast for{' '}
                  <span className="text-[#f5c84c] font-medium">{a.city || COUNTRIES.find((c) => c.name === a.country)?.city || 'your city'}</span>{' '}
                  and adapt meals: 32°C → ceviche &amp; smoothies · 5°C → tagines &amp; stews.
                </div>
                {weatherPreview && (
                  <div className="mt-1 px-4 py-2 rounded-full bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#7df3ff] text-sm god-cyan-glow-pulse">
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
                  {ALLERGENS.map((al) => {
                    const on = a.allergies.includes(al.id);
                    return (
                      <Option key={al.id} selected={on}
                        onClick={() => set('allergies', on ? a.allergies.filter((x) => x !== al.id) : [...a.allergies, al.id])}
                        emoji={al.icon} label={al.label} multi />
                    );
                  })}
                </OptionGrid>
                <button onClick={pick(() => set('allergies', []))}
                  className="mt-4 text-sm text-white/40 hover:text-[#f5c84c] transition-colors underline underline-offset-4">
                  I have no allergies
                </button>
              </>
            )}

            {step === 6 && (
              <div className="max-w-xs">
                <NumberField value={a.age} onChange={(v) => set('age', v)} suffix="years" min={14} max={90} />
              </div>
            )}

            {step === 7 && (
              <OptionGrid cols={2}>
                <Option selected={a.gender === 'male'} onClick={pick(() => set('gender', 'male'))} emoji="👨" label="Male" />
                <Option selected={a.gender === 'female'} onClick={pick(() => set('gender', 'female'))} emoji="👩" label="Female" />
              </OptionGrid>
            )}

            {step === 8 && (
              <div className="grid sm:grid-cols-2 gap-4 max-w-lg">
                <NumberField value={a.weightKg} onChange={(v) => set('weightKg', v)} suffix="kg" min={30} max={300} step={0.5} />
                <NumberField value={a.heightCm} onChange={(v) => set('heightCm', v)} suffix="cm" min={120} max={230} />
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
              <OptionGrid cols={4}>
                {WORKOUT_TYPE_OPTS.map((o) => (
                  <Option key={o.v} selected={a.workoutType === o.v} onClick={pick(() => set('workoutType', o.v))}
                    emoji={o.icon} label={o.label} />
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
                  className="[&_[data-slot=slider-range]]:bg-gradient-to-r [&_[data-slot=slider-range]]:from-[#a8842a] [&_[data-slot=slider-range]]:to-[#f5c84c]"
                  aria-label="Sleep hours" />
                <div className="flex justify-between text-[11px] text-white/30 mt-2"><span>3h</span><span>12h</span></div>
                {a.sleepHours < 6 && (
                  <p className="mt-4 text-sm text-[#7df3ff] bg-[#00e5ff]/8 border border-[#00e5ff]/25 rounded-xl px-4 py-3">
                    Sleep debt detected → your plan will raise protein to protect lean mass and add magnesium-rich dinners.
                  </p>
                )}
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
              <>
                {a.gender !== 'female' ? (
                  <div className="god-panel rounded-2xl p-6 text-center text-white/45">
                    This question applies to female clients — skipped for your profile.
                  </div>
                ) : (
                  <OptionGrid cols={2}>
                    {CYCLE_OPTS.map((o) => (
                      <Option key={o.v} selected={a.cyclePhase === o.v} onClick={pick(() => set('cyclePhase', o.v))}
                        label={o.label} desc={o.desc} />
                    ))}
                  </OptionGrid>
                )}
                {a.gender === 'female' && (
                  <button onClick={pick(() => set('cyclePhase', null))}
                    className="mt-4 text-sm text-white/40 hover:text-[#f5c84c] transition-colors underline underline-offset-4">
                    Prefer not to say
                  </button>
                )}
              </>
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
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#00e5ff]/20 to-transparent border border-[#00e5ff]/30 flex items-center justify-center">
                    <ScanSearch className="h-6 w-6 text-[#00e5ff]" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-lg">Deep Health Scan</div>
                    <div className="text-[11px] uppercase tracking-[0.2em] text-[#7df3ff]">Architect tier · unlocked for you</div>
                  </div>
                </div>
                <p className="text-white/55 text-sm leading-relaxed">
                  Basic apps stop at height and weight. We map <b className="text-white">8 living signals</b> — energy dips, mood,
                  thermal constitution, digestion, toxin load, conditions, recovery &amp; immunity (including vaccination windows)
                  and cravings — then fuse them with live weather into one nutrition strategy.
                </p>
                <div className="grid grid-cols-2 gap-2 mt-5">
                  {['Blood-sugar timing', 'Mood & gut–brain', 'Cooling vs warming', 'Gut protocol', 'Detox support load', 'Condition-aware rules', 'Recovery nutrition', 'Craving blunting'].map((s) => (
                    <div key={s} className="flex items-center gap-2 text-xs text-white/50 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                      <Check className="h-3.5 w-3.5 text-[#f5c84c] shrink-0" /> {s}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-white/30 mt-4">
                  ~90 seconds · every question optional · answers stay private (see our <a href="/privacy" className="underline hover:text-white/50">privacy policy</a>).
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
                selected={a.deepScan?.conditions ?? []}
                onToggle={(v) => {
                  const cur = a.deepScan?.conditions ?? [];
                  const nextArr = cur.includes(v as typeof CONDITION_OPTS[number]['v']) ? cur.filter((x) => x !== v) : [...cur, v];
                  set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), conditions: nextArr as typeof cur });
                }}
                onSkip={() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), conditions: [] })}
                skipLabel="Skip — prefer not to share"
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
              <OptionGrid cols={2}>
                {CRAVING_OPTS.map((o) => (
                  <Option key={o.v} selected={a.deepScan?.cravings === o.v}
                    onClick={pick(() => set('deepScan', { ...(a.deepScan ?? EMPTY_DEEP_SCAN), cravings: o.v }))}
                    emoji={o.icon} label={o.label} desc={o.desc} />
                ))}
              </OptionGrid>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* footer */}
      <footer className="sticky bottom-0 border-t border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <div className="flex-1 text-xs text-white/35">
            {step >= 24
              ? 'Final step — your plan is one tap away'
              : step === 16
                ? '8 signals · ~90 seconds · all optional'
                : `${Math.max(0, TOTAL_Q - questionIndex(step))} questions left · ~${Math.max(1, (TOTAL_Q - questionIndex(step)) * 10)}s`}
          </div>
          {error && <div className="text-red-400 text-xs mr-2">{error}</div>}
          {step === 24 ? (
            <Button onClick={finish} disabled={!canContinue || submitting}
              className="god-btn-gold font-semibold rounded-xl h-12 px-8 disabled:opacity-40">
              {submitting ? 'Building…' : 'Generate My Plan'} {!submitting && <Check className="ml-1 h-4 w-4" />}
            </Button>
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
function OptionGrid({ cols, children }: { cols: 1 | 2 | 3 | 4; children: React.ReactNode }) {
  const c = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[cols];
  return <div className={`grid ${c} gap-3`}>{children}</div>;
}

/** Multi-select grid with a skip shortcut — used by the Deep Health Scan. */
function MultiGrid({ options, selected, onToggle, onSkip, skipLabel }: {
  options: readonly { v: string; label: string; icon?: string; desc?: string }[];
  selected: readonly string[];
  onToggle: (v: string) => void;
  onSkip: () => void;
  skipLabel: string;
}) {
  return (
    <>
      <OptionGrid cols={2}>
        {options.map((o) => (
          <Option key={o.v} selected={selected.includes(o.v)} onClick={() => onToggle(o.v)}
            emoji={o.icon} label={o.label} desc={o.desc} multi />
        ))}
      </OptionGrid>
      <button onClick={onSkip}
        className="mt-4 text-sm text-white/40 hover:text-[#f5c84c] transition-colors underline underline-offset-4">
        {skipLabel}
      </button>
    </>
  );
}

function Option({ selected, onClick, emoji, label, desc, big, multi }: {
  selected: boolean; onClick: () => void; emoji?: string; label: string;
  desc?: string; big?: boolean; multi?: boolean;
}) {
  return (
    <button onClick={onClick} aria-pressed={selected}
      className={`god-option rounded-2xl text-left p-4 flex items-center gap-3 ${selected ? 'god-option-selected' : ''}`}>
      {emoji && <span className={big ? 'text-3xl' : 'text-2xl'} aria-hidden>{emoji}</span>}
      <span className="min-w-0">
        <span className={`block font-semibold truncate ${big ? 'text-base' : 'text-sm'}`}>{label}</span>
        {desc && <span className="block text-xs text-white/40 mt-0.5 truncate">{desc}</span>}
      </span>
      {selected && (
        <span className="ml-auto shrink-0 h-5 w-5 rounded-full bg-[#f5c84c] flex items-center justify-center">
          <Check className="h-3.5 w-3.5 text-black" strokeWidth={3} />
        </span>
      )}
      {multi && !selected && <Check className="ml-auto h-4 w-4 text-white/15" />}
    </button>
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

function NumberField({ value, onChange, suffix, min, max, step = 1 }: {
  value: number; onChange: (v: number) => void; suffix: string; min: number; max: number; step?: number;
}) {
  return (
    <div className="god-panel rounded-2xl p-5 text-center">
      <div className="font-display text-4xl font-bold god-text-gold tabular-nums">{value}</div>
      <div className="text-white/40 text-xs uppercase tracking-widest mt-1">{suffix}</div>
      <div className="flex items-center justify-center gap-3 mt-4">
        <Button variant="outline" size="icon" aria-label={`Decrease ${suffix}`}
          onClick={() => onChange(Math.max(min, +(value - step).toFixed(1)))}
          className="rounded-full border-white/15 text-white/70 bg-transparent hover:bg-white/5 hover:text-white">−</Button>
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={(e) => onChange(Number(e.target.value))} aria-label={suffix}
          className="w-40 accent-[#f5c84c]" />
        <Button variant="outline" size="icon" aria-label={`Increase ${suffix}`}
          onClick={() => onChange(Math.min(max, +(value + step).toFixed(1)))}
          className="rounded-full border-white/15 text-white/70 bg-transparent hover:bg-white/5 hover:text-white">+</Button>
      </div>
    </div>
  );
}
