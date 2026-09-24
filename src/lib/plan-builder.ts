// ─────────────────────────────────────────────────────────────
// DATABASE PLAN BUILDER — composes 7-day plans from the global
// Recipe DB when the AI engine is unavailable. Filters by diet,
// allergies, cuisine proximity, weather fit and macro targets.
//
// Quality contract (independently audited — Task 15):
//  · usage-aware rotation → no recipe more than ~2×/week
//  · per-slot macro-distance fit → days land inside the audited
//    carb/fat bands, not just the calorie band
//  · keto days are scaled inside a 30 g carb envelope
//  · empty slot pools borrow cross-slot → no missing meals
//  · client-favorite recipes (likedRecipes) lock into their slot
// ─────────────────────────────────────────────────────────────
import { Recipe } from '@prisma/client';
import { db } from '@/lib/db';
import { Diet, MacroTargets, Meal, MealType, NutritionStrategy, OnboardingAnswers, PlanResult, WeatherSnapshot } from './types';
import { findCountry } from './countries';
import { cycleInsight, isHeatDay } from './nasm';
import { strategyTagBoosts } from './vital-signals';
import { culturePackFor, passesCultureFilter, isPackLocal, MIXED_MAX_INTL_PER_DAY } from './culture';
import { classifyMealRole, slotRoleIssues } from './meal-roles';
import type { MealRole, MealSlot } from './meal-roles';

// ── Phase 1 hardening constants (ADR-0002/0005) ─────────────────
/** Hard weekly repetition cap per recipe — enforced at SELECTION time. */
export const MAX_USES_PER_WEEK = 2;

/** Vegetarian diets must never see fish-text ingredients (K2 mitigation —
 *  the DB stays frozen; this mirrors the audit's vegetarian violation regex
 *  so build-time and audit-time agree). */
const NON_VEGETARIAN_TEXT = /\bfish\b|maldive|sprat|anchov|sardine|mackerel|\btuna\b|\bsalmon\b/i;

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

export interface R extends Recipe { ingredientsParsed: { item: string; amount: string }[]; instructionsParsed: string[]; tagsParsed: string[] }

/** Pork derivatives + cooking alcohol — hidden in names/ingredients, not tags. */
const NON_HALAL = /pork|bacon|ham\b|prosciutto|pancetta|chorizo|pepperoni|salami|lard|wine|beer|rum|liqueur|brandy|mirin|sake|cooking alcohol/i;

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

export function passesFilters(r: R, a: OnboardingAnswers): boolean {
  // allergen exclusion — hard filter
  if (a.allergies.some((al) => r.tagsParsed.includes(al))) return false;
  // diet compatibility
  const okDiets = DIET_RANK[a.diet] ?? DIET_RANK.omnivore;
  if (!okDiets.includes(r.diet)) return false;
  if (a.diet === 'keto' && r.carbs > 30) return false;
  // vegetarian: fish-text guard (mirrors the audit's vegetarian violation
  // regex — e.g. the vegetarian-tagged kiribath row with "Maldive fish")
  if ((a.diet === 'vegetarian' || a.diet === 'vegan') && NON_VEGETARIAN_TEXT.test(`${r.name} ${r.ingredients}`)) return false;
  // halal: no pork derivatives or alcohol anywhere in the dish — the recipe
  // DB has no halal tag, so match text like the audit's diet gate does
  // (a "pork"-tagged-only filter let a bacon Cobb Salad through).
  if (a.diet === 'halal') {
    if (r.tagsParsed.includes('pork')) return false;
    if (NON_HALAL.test(r.name) || NON_HALAL.test(r.ingredients) || NON_HALAL.test(r.tagsParsed.join(' '))) return false;
  }
  // cooking time
  if (r.prepMinutes > a.cookingTime + 15) return false;
  // culture hard filter (ADR-0002): cuisinePref=local + country pack →
  // pack-local recipes only. No pack / mixed / western → unchanged.
  const pack = culturePackFor(a.country);
  if (!passesCultureFilter(r.country, pack, a.cuisinePref)) return false;
  return true;
}

/** Deterministic meal-role classification for a hydrated recipe. */
export function roleOf(r: R): MealRole {
  return classifyMealRole({ name: r.name, localName: r.localName, tags: r.tagsParsed, mealType: r.mealType, id: r.id });
}

/** True when the recipe may stand alone in the given slot (hard matrix). */
export function roleValidForSlot(r: R, slot: MealSlot): boolean {
  return slotRoleIssues(roleOf(r), slot, r.name).length === 0;
}

export function scoreRecipe(
  r: R,
  a: OnboardingAnswers,
  weather: WeatherSnapshot | null,
  strategy: NutritionStrategy | null,
): number {
  let s = 0;
  const c = findCountry(a.country);
  const affinity = CUISINE_AFFINITY[c?.cuisine ?? 'western'] ?? ['western'];
  // food-style preference scales the local pull: local = full weight,
  // mixed = half, western = none (with a western tilt instead)
  const pref = a.cuisinePref ?? 'local';
  const localWeight = pref === 'local' ? 1 : pref === 'mixed' ? 0.5 : 0;
  if (affinity.includes(r.cuisine)) s += Math.round(6 * localWeight);
  if (r.country === a.country) s += Math.round(10 * localWeight);
  if (pref === 'western' && (r.cuisine === 'western' || r.cuisine === 'mediterranean')) s += 5;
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

/** Load + hydrate every recipe, then apply the client's hard filters. */
export async function loadFilteredRecipes(answers: OnboardingAnswers): Promise<R[]> {
  const all = await db.recipe.findMany();
  return all.map(hydrate).filter((r) => passesFilters(r, answers));
}

const SLOT_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const SLOT_SHARE = [0.25, 0.30, 0.30, 0.15];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** When a slot pool is empty, borrow the nearest compatible slot's pool. */
const BORROW_FROM: Record<MealType, MealType[]> = {
  dinner: ['lunch', 'breakfast', 'snack'],
  lunch: ['dinner', 'breakfast', 'snack'],
  breakfast: ['lunch', 'snack', 'dinner'],
  snack: ['breakfast', 'lunch', 'dinner'],
};

const isKetoClient = (a: OnboardingAnswers) => a.diet === 'keto' || a.macroPref === 'keto';

/** Portion scale for a recipe in a slot — kcal fit, keto-carb-envelope capped. */
export function scaleK(r: R, si: number, targets: MacroTargets, a: OnboardingAnswers): number {
  const slotBudget = SLOT_SHARE[si] * targets.calories;
  let k = Math.min(1.4, Math.max(0.6, slotBudget / Math.max(120, r.calories)));
  if (isKetoClient(a) && r.carbs > 0) {
    // the whole day must stay ≤ ~30 g carbs — cap this meal's share of it
    const carbBudget = Math.max(4, SLOT_SHARE[si] * 30 * 0.8);
    k = Math.min(k, Math.max(0.5, carbBudget / r.carbs));
  }
  return k;
}

/** Weighted macro deviation of a scaled recipe from its slot's P/C/F budget. */
export function macroDistance(r: R, k: number, si: number, targets: MacroTargets): number {
  const bp = Math.max(8, SLOT_SHARE[si] * targets.protein);
  const bc = Math.max(8, SLOT_SHARE[si] * targets.carbs);
  const bf = Math.max(6, SLOT_SHARE[si] * targets.fat);
  const dp = Math.abs(r.protein * k - bp) / bp;
  const dc = Math.abs(r.carbs * k - bc) / bc;
  const df = Math.abs(r.fat * k - bf) / bf;
  return dp * 0.4 + dc * 0.35 + df * 0.25;
}

/** Hydrated recipe → plan Meal (shared by the builder and the swap API). */
export function recipeToMeal(
  r: R,
  slot: MealType,
  si: number,
  targets: MacroTargets,
  a: OnboardingAnswers,
  weather: WeatherSnapshot | null,
  dayIdx: number,
  opts?: { liked?: boolean; borrowed?: boolean; scale?: number },
): Meal {
  const k = opts?.scale ?? scaleK(r, si, targets, a);
  const scale = (m: number) => Math.max(5, Math.round(m * k));
  const why = opts?.liked
    ? `One of your loved picks — locked into the plan and scaled to your targets.`
    : opts?.borrowed
      ? `Adapted from our ${r.mealType} collection to keep every meal on-target.`
      : r.tempFit === 'cooling' && weather?.band === 'hot'
        ? `Cooling pick for today's heat — hydrating and light on digestion (${r.country.toLowerCase()} classic).`
        : r.tempFit === 'warming' && (weather?.band === 'cold' || weather?.band === 'freezing')
          ? `Warming pick for cold weather — hearty ${r.country.toLowerCase()} comfort.`
          : `${r.country} favorite matched to your ${a.goal.replace('_', ' ')} target and local pantry.`;
  return {
    id: `d${dayIdx + 1}-${slot}`,
    recipeId: r.id,
    slot,
    name: r.name,
    localName: r.localName,
    emoji: r.emoji,
    cuisine: r.cuisine,
    country: r.country,
    calories: scale(r.calories),
    protein: scale(r.protein),
    carbs: scale(r.carbs),
    fat: scale(r.fat),
    fiber: scale(r.fiber),
    prepMinutes: r.prepMinutes,
    ingredients: r.ingredientsParsed,
    instructions: r.instructionsParsed,
    tags: r.tagsParsed,
    tempFit: r.tempFit,
    why,
  };
}

export async function buildPlanFromDatabase(
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  strategy?: NutritionStrategy | null,
  opts?: { rotationSalt?: number },
): Promise<PlanResult> {
  const rotationSalt = Math.abs(Math.round(opts?.rotationSalt ?? 0));
  const allRecipes = await db.recipe.findMany();
  const filtered = allRecipes.map(hydrate).filter((r) => passesFilters(r, answers));
  const roles = new Map<string, MealRole>(filtered.map((r) => [r.id, roleOf(r)]));
  const pack = culturePackFor(answers.country);
  const mixedMode = !!pack && (answers.cuisinePref ?? 'local') === 'mixed';

  // Role-valid pools FIRST (hard slot×role matrix, Phase 1): a condiment or
  // leafy side can never be a slot candidate; a staple alone cannot be a main.
  const bySlot: Record<MealType, R[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
  for (const r of filtered) {
    if (slotRoleIssues(roles.get(r.id)!, r.mealType as MealSlot, r.name).length === 0)
      (bySlot[r.mealType as MealType] ?? bySlot.lunch).push(r);
  }
  // guarantee every slot has candidates — a borrowed dish must ALSO be
  // role-valid for the TARGET slot; never borrow a role-invalid meal.
  for (const slot of SLOT_ORDER) {
    if (bySlot[slot].length === 0) {
      const relaxed = filtered.filter((r) => r.mealType === slot && slotRoleIssues(roles.get(r.id)!, slot, r.name).length === 0);
      if (relaxed.length) { bySlot[slot] = relaxed; continue; }
      for (const alt of BORROW_FROM[slot]) {
        const borrowable = bySlot[alt].filter((r) => slotRoleIssues(roles.get(r.id)!, slot, r.name).length === 0);
        if (borrowable.length) { bySlot[slot] = borrowable; break; }
      }
    }
  }
  // liked-favorite lookup — a favorite that cannot validly occupy its own
  // slot (hard role matrix) is not locked into the plan
  const likedIds = answers.likedRecipes ?? [];
  const allById = new Map(allRecipes.map((r) => [r.id, r]));
  const likedRecipes = likedIds
    .map((id) => allById.get(id))
    .filter((r): r is Recipe => !!r)
    .map(hydrate)
    .filter((r) => passesFilters(r, answers))
    .filter((r) => slotRoleIssues(roleOf(r), r.mealType as MealSlot, r.name).length === 0);

  const usage = new Map<string, number>();
  const timesUsed = (r: R) => usage.get(r.id) ?? 0;

  const days = Array.from({ length: 7 }, (_, i) => {
    const picks: (R | null)[] = [null, null, null, null];
    const borrowed: (boolean | null)[] = [null, null, null, null];
    const likedPick: (boolean | null)[] = [null, null, null, null];
    const kOverride: (number | null)[] = [null, null, null, null];

    // ── liked lock-in: rotate favorites across the week ──
    for (let li = 0; li < likedRecipes.length; li++) {
      const cand = likedRecipes[(i + li) % likedRecipes.length];
      const si = SLOT_ORDER.indexOf(cand.mealType as MealType);
      if (si >= 0 && !picks[si]) { picks[si] = cand; likedPick[si] = true; break; }
    }

    // ── rotation + macro-fit pick for the open slots ──
    const intlCount = () => picks.filter((r) => r && !isPackLocal(r.country, pack)).length;
    // headroom if the dish at `replacedIdx` (about to be swapped out) leaves
    const intlHeadroom = (replacedIdx: number) =>
      intlCount() - (picks[replacedIdx] && !isPackLocal(picks[replacedIdx]!.country, pack) ? 1 : 0) < MIXED_MAX_INTL_PER_DAY;
    const intlAllowed = (r: R, replacedIdx: number) =>
      !mixedMode || isPackLocal(r.country, pack) || intlHeadroom(replacedIdx);
    for (let si = 0; si < 4; si++) {
      if (picks[si]) continue;
      const slot = SLOT_ORDER[si];
      const pool = bySlot[slot];
      if (pool.length === 0) continue;
      // repetition cap + mixed-mode international cap enforced BEFORE scoring
      const underCap = pool.filter((r) => timesUsed(r) < MAX_USES_PER_WEEK);
      const eligible = underCap.filter((r) => intlAllowed(r, si));
      // degraded fallback only when the cap would empty the pool entirely
      const finalPool = eligible.length ? eligible : (underCap.length ? underCap : pool);
      const scored = finalPool
        .map((r) => {
          const k = scaleK(r, si, targets, answers);
          const dist = macroDistance(r, k, si, targets);
          const usagePenalty = 5 * timesUsed(r); // selection-time repetition pressure
          return { r, s: scoreRecipe(r, answers, weather, strategy ?? null) - 10 * dist - usagePenalty };
        })
        .sort((x, y) => y.s - x.s);
      const topK = scored.slice(0, Math.min(6, scored.length));
      // rotation salt (deterministic per profile) shifts tie-breaking so the
      // safe-retry ladder produces a genuinely different, still-ordered pick
      const shift = topK.length ? (rotationSalt + i * 7 + si) % topK.length : 0;
      const rotated = shift ? [...topK.slice(shift), ...topK.slice(0, shift)] : topK;
      // usage-aware: least-reused among the strongest candidates — kills the
      // same-recipe-every-day pattern the old modulo rotation produced
      const chosen = rotated.reduce((best, x) => (timesUsed(x.r) < timesUsed(best.r) ? x : best), rotated[0]).r;
      const isBorrowed = chosen.mealType !== slot;
      picks[si] = chosen;
      borrowed[si] = isBorrowed;
    }

    // protein top-up pass: if the day is short on protein, swap the
    // lunch/dinner picks for the most protein-dense candidates available —
    // and when the pick is already the densest, scale it harder (k up to 1.5)
    const scaledGain = (r: R, si: number) => (kOverride[si] ?? scaleK(r, si, targets, answers)) * r.protein;
    const dayProtein = picks.reduce((acc, r, si) => (r ? acc + scaledGain(r, si) : acc), 0);
    if (dayProtein < targets.protein * 0.9) {
      const usageOf = (r: R) => usage.get(r.id) ?? 0;
      for (const si of [1, 2, 3]) { // lunch, dinner, snack
        const slot = SLOT_ORDER[si];
        const pool = bySlot[slot];
        if (pool.length === 0 || likedPick[si]) continue;
        // the top-up pass RESPECTS the weekly repetition cap AND the
        // mixed-mode international cap: it may never swap in a dish that
        // violates either
        const ranked = pool
          .filter((r) =>
            timesUsed(r) < MAX_USES_PER_WEEK
            && r.id !== picks[si]?.id
            && intlAllowed(r, si))
          .map((r) => ({ r, gain: scaleK(r, si, targets, answers) * r.protein }))
          .sort((x, y) => y.gain - x.gain);
        const bestGain = ranked[0]?.gain ?? 0;
        // near-equivalent gains (≥85% of best) rotate by usage — the old
        // deterministic best-pick re-created the same-recipe-every-day pattern
        const nearBest = ranked.filter((x) => x.gain >= bestGain * 0.85);
        const best = nearBest.reduce((acc, x) => (usageOf(x.r) < usageOf(acc.r) ? x : acc), nearBest[0]);
        const currentGain = picks[si] ? scaledGain(picks[si]!, si) : 0;
        if (best && best.gain > currentGain * 1.15) {
          picks[si] = best.r;
          borrowed[si] = best.r.mealType !== slot;
        } else if (picks[si] && picks[si]!.protein / picks[si]!.calories >= 0.075) {
          // protein-dense-for-its-diet anchor — portion up toward the band
          // (0.075 g/kcal catches seitan/tofu-class whole foods; vegan pools
          // never reach the 0.14+ density of meat plans)
          kOverride[si] = 1.5;
        }
      }
    }

    // carb top-up pass: protein-dense picks starve carbs — swap the snack
    // (then breakfast) for the most carb-dense candidate that keeps protein.
    // Runs ONLY once protein is in band — within a fixed calorie budget the
    // two compete, and protein safety wins (audited priority order).
    const scaledCarbs = (r: R, si: number) => {
      const k = scaleK(r, si, targets, answers);
      return r.carbs * k + 0.5 * r.protein * k; // favor carb-forward, protein-keeping picks
    };
    const dayCarbs = picks.reduce((acc, r, si) => (r ? acc + r.carbs * scaleK(r, si, targets, answers) : acc), 0);
    if (dayProtein >= targets.protein * 0.9 && dayCarbs < targets.carbs * 0.75) {
      for (const si of [3, 0]) { // snack, breakfast
        const pool = bySlot[SLOT_ORDER[si]];
        if (pool.length === 0 || likedPick[si]) continue;
        const best = pool
          .filter((r) => timesUsed(r) < MAX_USES_PER_WEEK && r.id !== picks[si]?.id && intlAllowed(r, si))
          .map((r) => ({ r, gain: scaledCarbs(r, si) }))
          .sort((x, y) => y.gain - x.gain)[0];
        const currentGain = picks[si] ? scaledCarbs(picks[si]!, si) : 0;
        if (best && best.gain > currentGain * 1.2) { picks[si] = best.r; borrowed[si] = best.r.mealType !== SLOT_ORDER[si]; }
      }
    }

    const dayMeals = picks
      .map((r, si) => (r ? recipeToMeal(r, SLOT_ORDER[si], si, targets, answers, weather, i, {
        liked: !!likedPick[si], borrowed: !!borrowed[si], scale: kOverride[si] ?? undefined,
      }) : null))
      .filter((m): m is Meal => !!m);
    for (const r of picks) if (r) usage.set(r.id, timesUsed(r) + 1);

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
  const likedNote = likedRecipes.length ? ` ${likedRecipes.length} of your loved picks are locked into the week.` : '';
  return {
    engine: 'database',
    days,
    targets,
    weatherNote: weather
      ? `${weather.temperature}°C · ${weather.description} → ${isHeatDay(weather.temperature)
          ? 'HEAT PROTOCOL (El Niño days): drink first — water target is raised, cooling meals and extra electrolytes (king coconut, lime with salt) prioritized; keep the midday meal light. '
          : ''}${weather.foodStrategy} foods prioritized`
      : null,
    insight: `Built from ${filtered.length} verified ${c?.name ?? answers.country}-region recipes using your NASM macro targets (${targets.calories} kcal · ${targets.protein}g protein).${ci ? ' ' + ci : ''}${signalNote}${likedNote}`,
    strategy: strategy ?? null,
  };
}
