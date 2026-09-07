// ─────────────────────────────────────────────────────────────
// DATABASE PLAN BUILDER — composes 7-day plans from the global
// Recipe DB when the AI engine is unavailable. Filters by diet,
// allergies, cuisine proximity, weather fit and macro targets.
// ─────────────────────────────────────────────────────────────
import { Prisma, Recipe } from '@prisma/client';
import { db } from '@/lib/db';
import { Diet, MacroTargets, MealType, NutritionStrategy, OnboardingAnswers, PlanResult, WeatherSnapshot } from './types';
import { findCountry } from './countries';
import { cycleInsight } from './nasm';
import { strategyTagBoosts } from './vital-signals';

const DIET_RANK: Record<string, string[]> = {
  vegan: ['vegan'],
  vegetarian: ['vegan', 'vegetarian'],
  pescatarian: ['vegan', 'vegetarian', 'pescatarian'],
  halal: ['vegan', 'vegetarian', 'pescatarian', 'halal', 'omnivore'],
  omnivore: ['vegan', 'vegetarian', 'pescatarian', 'halal', 'omnivore', 'keto'],
  keto: ['keto', 'omnivore', 'pescatarian', 'vegetarian'],
};

/** Cuisine clusters that feel "local" for each supported cuisine cluster */
const CUISINE_AFFINITY: Record<string, string[]> = {
  asian: ['asian', 'indian', 'middle_eastern'],
  indian: ['indian', 'middle_eastern', 'asian'],
  middle_eastern: ['middle_eastern', 'mediterranean', 'indian'],
  mediterranean: ['mediterranean', 'middle_eastern', 'western'],
  western: ['western', 'mediterranean'],
  african: ['african', 'middle_eastern'],
  latin_american: ['latin_american', 'western'],
};

interface R extends Recipe { ingredientsParsed: { item: string; amount: string }[]; instructionsParsed: string[]; tagsParsed: string[] }

function hydrate(r: Recipe): R {
  return {
    ...r,
    ingredientsParsed: safeJson<{ item: string; amount: string }[]>(r.ingredients, []),
    instructionsParsed: safeJson<string[]>(r.instructions, []),
    tagsParsed: safeJson<string[]>(r.tags, []),
  };
}
function safeJson<T>(s: string, fallback: T): T {
  try { return JSON.parse(s) as T; } catch { return fallback; }
}

function passesFilters(r: R, a: OnboardingAnswers): boolean {
  // allergen exclusion — hard filter
  if (a.allergies.some((al) => r.tagsParsed.includes(al))) return false;
  // diet compatibility
  const okDiets = DIET_RANK[a.diet] ?? DIET_RANK.omnivore;
  if (!okDiets.includes(r.diet)) return false;
  if (a.diet === 'keto' && r.carbs > 30) return false;
  if (a.diet === 'halal' && r.tagsParsed.includes('pork')) return false;
  // cooking time
  if (r.prepMinutes > a.cookingTime + 15) return false;
  return true;
}

function scoreRecipe(
  r: R,
  a: OnboardingAnswers,
  weather: WeatherSnapshot | null,
  strategy: NutritionStrategy | null,
): number {
  let s = 0;
  const c = findCountry(a.country);
  const affinity = CUISINE_AFFINITY[c?.cuisine ?? 'western'] ?? ['western'];
  if (affinity.includes(r.cuisine)) s += 6;
  if (r.country === a.country) s += 10;
  if (weather && r.tempFit === weather.foodStrategy) s += 4;
  if (weather && weather.band === 'hot' && r.tagsParsed.includes('cooling')) s += 2;
  if (weather && (weather.band === 'cold' || weather.band === 'freezing') && r.tempFit === 'warming') s += 2;
  if (a.goal === 'fat_loss' && r.tagsParsed.includes('high_protein')) s += 2;
  if (a.goal === 'muscle_gain' && r.tagsParsed.includes('high_protein')) s += 2;
  if ((a.cyclePhase === 'menstrual' || a.stressLevel === 'high') && r.tagsParsed.includes('iron_rich')) s += 2;
  if (a.stressLevel === 'high' && r.tagsParsed.includes('probiotic')) s += 1;
  // Deep Health Scan — signal-driven tag boosts (thermal fusion, nutrient priorities, protocols)
  if (strategy) {
    const boosts = strategyTagBoosts(strategy, weather);
    for (const tag of r.tagsParsed) s += boosts[tag] ?? 0;
  }
  // protein density (g per 100 kcal) — keeps plans inside the audited protein band
  s += Math.min(5, (r.protein / Math.max(80, r.calories)) * 10) * (a.goal === 'fat_loss' || a.goal === 'muscle_gain' ? 1.4 : 1);
  return s;
}

const SLOT_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export async function buildPlanFromDatabase(
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  strategy?: NutritionStrategy | null,
): Promise<PlanResult> {
  const all = await db.recipe.findMany();
  const recipes = all.map(hydrate).filter((r) => passesFilters(r, answers));

  const bySlot: Record<MealType, R[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
  for (const r of recipes) (bySlot[r.mealType as MealType] ?? bySlot.lunch).push(r);
  // guarantee every slot has candidates: relax cooking time if a slot is empty
  for (const slot of SLOT_ORDER) {
    if (bySlot[slot].length === 0) {
      const relaxed = all.map(hydrate).filter(
        (r) => r.mealType === slot &&
          !answers.allergies.some((al) => r.tagsParsed.includes(al)) &&
          (DIET_RANK[a0(answers)] ?? []).includes(r.diet),
      );
      bySlot[slot] = relaxed;
    }
  }
  function a0(x: OnboardingAnswers) { return x.diet; }

  const scale = (m: number, k: number) => Math.max(5, Math.round(m * k));

  const buildMeal = (r: R, si: number, i: number, dayIdx: number) => {
    const slotBudget = [0.25, 0.30, 0.30, 0.15][si] * targets.calories;
    const k = Math.min(1.4, Math.max(0.6, slotBudget / Math.max(120, r.calories)));
    return {
      id: `d${dayIdx + 1}-${slotOrderFor(si)}`,
      slot: slotOrderFor(si),
      name: r.name,
      localName: r.localName,
      emoji: r.emoji,
      cuisine: r.cuisine,
      country: r.country,
      calories: scale(r.calories, k),
      protein: scale(r.protein, k),
      carbs: scale(r.carbs, k),
      fat: scale(r.fat, k),
      fiber: scale(r.fiber, k),
      prepMinutes: r.prepMinutes,
      ingredients: r.ingredientsParsed,
      instructions: r.instructionsParsed,
      tags: r.tagsParsed,
      tempFit: r.tempFit,
      why: r.tempFit === 'cooling' && weather?.band === 'hot'
        ? `Cooling pick for today's heat — hydrating and light on digestion (${r.country.toLowerCase()} classic).`
        : r.tempFit === 'warming' && (weather?.band === 'cold' || weather?.band === 'freezing')
          ? `Warming pick for cold weather — hearty ${r.country.toLowerCase()} comfort.`
          : `${r.country} favorite matched to your ${answers.goal.replace('_', ' ')} target and local pantry.`,
    };
  };
  function slotOrderFor(si: number) { return SLOT_ORDER[si]; }

  const days = Array.from({ length: 7 }, (_, i) => {
    // rotate through ALL candidates so the week maximizes variety
    const picks: (R | null)[] = SLOT_ORDER.map((slot, si) => {
      const pool = bySlot[slot];
      if (pool.length === 0) return null;
      const scored = pool
        .map((r) => ({ r, s: scoreRecipe(r, answers, weather, strategy ?? null) }))
        .sort((x, y) => y.s - x.s);
      const topN = Math.min(scored.length, 8);
      return scored[(i * 3 + si * 2) % topN].r;
    });

    // protein top-up pass: if the day is short on protein, swap the
    // lunch/dinner picks for the most protein-dense candidates available
    const scaledGain = (r: R, si: number) => {
      const slotBudget = [0.25, 0.30, 0.30, 0.15][si] * targets.calories;
      const k = Math.min(1.4, Math.max(0.6, slotBudget / Math.max(120, r.calories)));
      return { k, gain: r.protein * k };
    };
    const dayProtein = picks.reduce((acc, r, si) => (r ? acc + scaledGain(r, si).gain : acc), 0);
    if (dayProtein < targets.protein * 0.9) {
      for (const si of [1, 2]) { // lunch, dinner
        const pool = bySlot[SLOT_ORDER[si]];
        if (pool.length === 0) continue;
        const best = pool
          .map((r) => ({ r, gain: scaledGain(r, si).gain }))
          .sort((x, y) => y.gain - x.gain)[0];
        const currentGain = picks[si] ? scaledGain(picks[si]!, si).gain : 0;
        if (best && best.gain > currentGain * 1.15) picks[si] = best.r;
      }
    }

    // carb top-up pass: protein-dense picks starve carbs — swap the snack
    // (then breakfast) for the most carb-dense candidate that keeps protein
    const scaledCarbs = (r: R, si: number) => {
      const { k } = scaledGain(r, si);
      return r.carbs * k + 0.5 * r.protein * k; // favor carb-forward, protein-keeping picks
    };
    const dayCarbs = picks.reduce((acc, r, si) => (r ? acc + r.carbs * scaledGain(r, si).k : acc), 0);
    if (dayCarbs < targets.carbs * 0.85) {
      for (const si of [3, 0]) { // snack, breakfast
        const pool = bySlot[SLOT_ORDER[si]];
        if (pool.length === 0) continue;
        const best = pool
          .map((r) => ({ r, gain: scaledCarbs(r, si) }))
          .sort((x, y) => y.gain - x.gain)[0];
        const currentGain = picks[si] ? scaledCarbs(picks[si]!, si) : 0;
        if (best && best.gain > currentGain * 1.2) picks[si] = best.r;
      }
    }

    const dayMeals = picks
      .map((r, si) => (r ? buildMeal(r, si, i, i) : null))
      .filter(Boolean) as PlanResult['days'][number]['meals'];

    const totals = dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories, protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );
    return { day: i + 1, label: `Day ${i + 1} · ${DAY_LABELS[i]}`, meals: dayMeals, totals };
  });

  const c = findCountry(answers.country);
  const ci = cycleInsight(answers.gender === 'female' ? answers.cyclePhase : null);
  const signalNote = strategy?.signalsDetected.length
    ? ` Deep Scan fused ${strategy.signalsDetected.length} living signal${strategy.signalsDetected.length > 1 ? 's' : ''} into the recipe scoring (${strategy.thermalNote.toLowerCase()}).`
    : '';
  return {
    engine: 'database',
    days,
    targets,
    weatherNote: weather ? `${weather.temperature}°C · ${weather.description} → ${weather.foodStrategy} foods prioritized` : null,
    insight: `Built from ${recipes.length} verified ${c?.name ?? answers.country}-region recipes using your NASM macro targets (${targets.calories} kcal · ${targets.protein}g protein).${ci ? ' ' + ci : ''}${signalNote}`,
    strategy: strategy ?? null,
  };
}
