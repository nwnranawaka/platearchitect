// ─────────────────────────────────────────────────────────────
// AI DIET ENGINE — OpenAI-compatible prompt logic
// Generates a 7-day NASM-standard meal plan using STRICTLY local
// foods from the user's country, weather-synced, allergy-safe.
//
// Runtime: portable AI client (z-ai SDK in the sandbox, any
// OpenAI-compatible endpoint via AI_API_KEY/AI_BASE_URL in prod),
// backend only. Falls back to the database plan builder on error.
// ─────────────────────────────────────────────────────────────
import { chatCompletion } from './ai-client';
import { MacroTargets, MealType, NutritionStrategy, OnboardingAnswers, PlanResult, WeatherSnapshot, DayPlan, Meal } from './types';
import { GOAL_LABEL, DIET_LABEL, WORKOUT_FREQ_LABEL, cycleInsight } from './nasm';
import { strategyPromptBlock } from './vital-signals';
import { findCountry } from './countries';

// ── 1. SYSTEM PROMPT — the "NASM nutritionist" contract ──────────
export const SYSTEM_PROMPT = `You are "Plate Architect" — a NASM Certified Nutrition Coach (CNC) and world-class culinary database. You design 7-day meal plans that respect NASM standards and local food culture.

NON-NEGOTIABLE RULES:
1. LOCAL FOODS ONLY: every meal must be a real, everyday dish or ingredient combination available in supermarkets and markets of the user's country/city. Use local dish names where natural. Never suggest imported "health-food" items the user cannot find locally.
2. WEATHER SYNCING: when current temperature is hot (>28°C) prioritize cooling, hydrating foods (salads, ceviche-style, smoothies, cold soups). When cold (<15°C) prioritize warming, hearty dishes (stews, soups, roasts). Mild → balanced.
3. NASM MACRO ACCURACY: each DAY's totals must land within ±5% of the provided calorie target and macro targets. Distribute roughly: breakfast 25%, lunch 30%, dinner 30%, snacks 15%.
4. ALLERGY SAFETY: exclude every listed allergen completely — including hidden sources (e.g. peanuts in satay, wheat in soy sauce, dairy in ghee).
5. DIET COMPLIANCE: vegan = zero animal products; vegetarian = dairy/eggs ok; halal = no pork, no alcohol, no gelatin; keto = <30g net carbs/day; pescatarian = fish ok, no meat.
6. LIFESTYLE SYNC: meals must fit the available cooking time (total per day ≤ their cooking time × 2, single meals ≤ cooking time). Sync to sleep/stress (magnesium-rich evening meals if poor sleep; limit caffeine suggestions). Honor menstrual cycle phase when provided: menstrual → iron-rich; luteal → magnesium + slight carb comfort within targets; follicular → lean protein + complex carbs; ovulatory → energy-dense around training.
7. TRAINING SYNC: strength/athlete users get a post-workout protein emphasis (30-40g per meal near training). Cardio/HIIT users get strategic carbs.
8. PORTIONS: give realistic gram amounts in ingredients for the stated calories.

OUTPUT FORMAT — return ONLY valid minified JSON matching exactly this TypeScript type:
{
  "days": [{ "day": 1, "label": "Day 1", "meals": [{ "slot": "breakfast|lunch|dinner|snack", "name": "dish name", "localName": "local script name or null", "emoji": "single food emoji", "calories": number, "protein": number, "carbs": number, "fat": number, "fiber": number, "prepMinutes": number, "ingredients": [{ "item": string, "amount": string }], "instructions": ["step 1", "step 2"], "tempFit": "cooling|warming|any", "why": "one sentence: why this meal fits goal/weather/cycle" }], "totals": { "calories": number, "protein": number, "carbs": number, "fat": number, "fiber": number } }],
  "insight": "2-3 sentence coach summary referencing their goal, country, weather and one lifestyle factor"
}
Exactly 7 days. Each day: 4 meals (breakfast, lunch, dinner, snack). No markdown, no code fences, JSON only.`;

// ── 2. USER PROMPT — embed all 15 answers + environment ──────────
export function buildUserPrompt(
  a: OnboardingAnswers,
  t: MacroTargets,
  weather: WeatherSnapshot | null,
  strategy?: NutritionStrategy | null,
): string {
  const c = findCountry(a.country);
  const lines: string[] = [
    'CLIENT PROFILE (from assessment):',
    `1. Primary goal: ${GOAL_LABEL[a.goal] ?? a.goal}`,
    `2. Country: ${a.country} (city: ${a.city}) — use dishes, produce, brands and market staples common in ${a.city}.`,
    c ? `   Cuisine cluster: ${c.cuisine}, climate: ${c.climate}.` : '',
    weather ? `3. CURRENT WEATHER in ${a.city}: ${weather.temperature}°C, ${weather.description}. Food strategy: ${weather.foodStrategy.toUpperCase()} (${weather.band}).` : '3. Weather unavailable — use balanced seasonal foods.',
    `4. Dietary preference: ${DIET_LABEL[a.diet] ?? a.diet}`,
    `5. Allergies/restrictions (STRICT): ${a.allergies.length ? a.allergies.join(', ') : 'none'}`,
    `6. Age: ${a.age}`,
    `7. Sex: ${a.gender}`,
    `8. Body: ${a.weightKg} kg / ${a.heightCm} cm`,
    `9. Workout frequency (NASM scale): ${WORKOUT_FREQ_LABEL[a.workoutFreq]}`,
    `10. Training style: ${a.workoutType}`,
    `11. Sleep: ${a.sleepHours} h per night`,
    `12. Stress: ${a.stressLevel}`,
    a.gender === 'female' && a.cyclePhase ? `13. Menstrual cycle phase: ${a.cyclePhase} — sync nutrition accordingly.` : '13. Menstrual cycle: n/a',
    `14. Macro preference: ${a.macroPref.replace('_', '-')}`,
    `15. Cooking time available: ~${a.cookingTime} min per meal session.`,
    a.likedRecipeNames?.length
      ? `16. Client favorites (pre-locked): ${a.likedRecipeNames.join(', ')}. Include ONE of these dishes today if macros allow — keep it authentic and inside the macro bands.`
      : '',
    a.cuisinePref && a.cuisinePref !== 'local'
      ? `17. FOOD STYLE preference: ${a.cuisinePref === 'mixed' ? 'MIXED — local dishes as the base with global variety mixed in' : 'WESTERN — international, western-leaning plates (ingredients still realistically available in the client\'s city)'}. Honor it.`
      : '',
    '',
    ...strategyPromptBlock(strategy ?? null),
    '',
    'DAILY TARGETS (hit within ±5%):',
    `- Calories: ${t.calories} kcal`,
    `- Protein: ${t.protein} g | Carbs: ${t.carbs} g | Fat: ${t.fat} g`,
    `- Hydration note: ~${t.water} L water/day`,
    '',
    'Generate the 7-day JSON plan now. JSON only.',
  ];
  return lines.filter(Boolean).join('\n');
}

// ── 3. PARSER — resilient JSON extraction ────────────────────────
function extractJsonObject(raw: string): Record<string, unknown> | null {
  try {
    let s = raw.trim();
    // strip code fences / leading prose
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const first = s.indexOf('{');
    const last = s.lastIndexOf('}');
    if (first === -1 || last === -1) return null;
    s = s.slice(first, last + 1);
    try {
      const obj = JSON.parse(s);
      return obj && typeof obj === 'object' ? (obj as Record<string, unknown>) : null;
    } catch {
      // light repair for common model slips: raw control chars in strings,
      // trailing commas, unquoted "amount" values like 30g — then retry once
      const repaired = s
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
        .replace(/[\r\n\t]/g, ' ')
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/("(?:amount|item)"\s*:\s*)([0-9][^,"{}\[\]]*)/g, '$1"$2"');
      const obj = JSON.parse(repaired);
      return obj && typeof obj === 'object' ? (obj as Record<string, unknown>) : null;
    }
  } catch {
    return null;
  }
}

/**
 * SALVAGE — balanced-brace scan for complete meal objects inside a
 * truncated/garbled day output. Meal objects live one level inside the
 * outer wrapper, so we walk a stack and test EVERY closed object.
 */
function salvageMeals(raw: string): RawMeal[] | null {
  const meals: RawMeal[] = [];
  const stack: number[] = [];
  let inStr = false, esc = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') stack.push(i);
    else if (ch === '}') {
      const start = stack.pop();
      if (start === undefined) continue;
      const candidate = raw.slice(start, i + 1);
      // per-object repair for unquoted amounts like "amount":30g
      const fixed = candidate.replace(/("(?:amount|item)"\s*:\s*)([0-9][^,"{}\[\]]*)/g, '$1"$2"');
      try {
        const obj = JSON.parse(fixed) as Record<string, unknown>;
        // a meal has a name + calories/ingredients; wrappers/totals don't
        if (obj && 'name' in obj && ('calories' in obj || 'ingredients' in obj) && !('meals' in obj)) {
          meals.push(obj as unknown as RawMeal);
        }
      } catch { /* incomplete object — skip */ }
    }
  }
  return meals.length >= 3 ? meals : null;
}

export function parsePlanJson(raw: string): { days: unknown[]; insight?: string } | null {
  const obj = extractJsonObject(raw);
  if (!obj || !Array.isArray(obj.days) || obj.days.length < 1) return null;
  return obj as { days: unknown[]; insight?: string };
}

/** Single-day parser: requires a "meals" array (used by per-day engine). */
export function parseDayJson(raw: string): { meals: RawMeal[]; insight?: string } | null {
  const obj = extractJsonObject(raw);
  if (obj && Array.isArray(obj.meals) && obj.meals.length >= 3) {
    return { meals: obj.meals as RawMeal[], insight: obj.insight as string | undefined };
  }
  // fallback: salvage complete meal objects from truncated output
  const salvaged = salvageMeals(raw);
  if (salvaged) return { meals: salvaged };
  return null;
}

// ── 3b. PER-DAY PROMPTS — one compact call per day (parallel) ────
const DAY_THEMES = [
  'classic local staples',
  'seafood or coastal emphasis (skip if it conflicts with diet/allergies)',
  'plant-forward with legumes and local vegetables',
  'street-food classics made healthy',
  'high-protein training-day emphasis',
  'comfort classics with lighter cooking methods',
  'family-style sharing dishes, weekend feel',
];

export const DAY_SYSTEM_PROMPT = `You are "Plate Architect" — a NASM Certified Nutrition Coach (CNC). You design ONE day of a 7-day meal plan that respects NASM standards and local food culture.

NON-NEGOTIABLE RULES:
1. LOCAL FOODS ONLY: every meal must be a real, everyday dish or ingredient combination available in supermarkets and markets of the user's country/city. Use local dish names where natural. Never suggest imported "health-food" items the user cannot find locally.
2. WEATHER SYNCING: when current temperature is hot (>28°C) prioritize cooling, hydrating foods (salads, smoothies, cold soups). When cold (<15°C) prioritize warming, hearty dishes (stews, soups, roasts). Mild → balanced.
3. NASM MACRO ACCURACY: the DAY's totals must land within ±5% of the provided calorie and macro targets. Rough split: breakfast 25%, lunch 30%, dinner 30%, snack 15%.
4. ALLERGY SAFETY: exclude every listed allergen completely — including hidden sources (e.g. peanuts in satay, wheat in soy sauce, dairy in ghee).
5. DIET COMPLIANCE: vegan = zero animal products; vegetarian = dairy/eggs ok; halal = no pork, no alcohol, no gelatin; keto = <30g net carbs/day; pescatarian = fish ok, no meat.
6. LIFESTYLE SYNC: meals must fit the available cooking time. Sync to sleep/stress (magnesium-rich evening meals if poor sleep). Honor menstrual cycle phase when provided: menstrual → iron-rich; luteal → magnesium + slight carb comfort; follicular → lean protein + complex carbs; ovulatory → energy-dense around training.
7. TRAINING SYNC: strength/athlete users get 30-40g protein per meal near training. Cardio/HIIT users get strategic carbs.
8. PORTIONS: realistic gram amounts in ingredients for the stated calories.
9. VITAL SIGNALS: when a "VITAL SIGNALS ANALYSIS" block is present, treat it as binding — prioritize its listed nutrients/foods via natural local dishes, respect its timing and thermal rules, and follow its protocols. Never mention the scan or diagnosis in output text.
10. COMPACT OUTPUT (provider caps output tokens): max 3 ingredients, max 2 SHORT instruction steps (≤7 words each), "why" ≤ 8 words. Keep the whole JSON under 1400 characters — brevity beats completeness.

OUTPUT — return ONLY valid minified JSON, exactly this shape for ONE day:
{"meals":[{"slot":"breakfast|lunch|dinner|snack","name":"dish name","localName":"local script name or null","emoji":"single food emoji","calories":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"prepMinutes":0,"ingredients":[{"item":"...","amount":"100g"}],"instructions":["step 1","step 2"],"tempFit":"cooling|warming|any","why":"one short sentence why this meal fits"}],"insight":"one sentence tying this day to the goal, weather and lifestyle"}
Exactly 4 meals: breakfast, lunch, dinner, snack. No markdown, no code fences, JSON only.`;

export function buildDayUserPrompt(
  a: OnboardingAnswers,
  t: MacroTargets,
  weather: WeatherSnapshot | null,
  dayNumber: number,
  corrections?: string[],
  strategy?: NutritionStrategy | null,
): string {
  const c = findCountry(a.country);
  const lines: string[] = [
    `CLIENT PROFILE (assessment) — design DAY ${dayNumber} of 7.`,
    `Day ${dayNumber} theme: ${DAY_THEMES[(dayNumber - 1) % DAY_THEMES.length]}. Keep it distinct from other days.`,
    `1. Primary goal: ${GOAL_LABEL[a.goal] ?? a.goal}`,
    `2. Country: ${a.country} (city: ${a.city}) — use dishes, produce, brands and market staples common in ${a.city}.`,
    c ? `   Cuisine cluster: ${c.cuisine}, climate: ${c.climate}.` : '',
    weather ? `3. CURRENT WEATHER in ${a.city}: ${weather.temperature}°C, ${weather.description}. Food strategy: ${weather.foodStrategy.toUpperCase()} (${weather.band}).` : '3. Weather unavailable — use balanced seasonal foods.',
    `4. Dietary preference: ${DIET_LABEL[a.diet] ?? a.diet}`,
    `5. Allergies/restrictions (STRICT): ${a.allergies.length ? a.allergies.join(', ') : 'none'}`,
    `6-8. Client: ${a.age}y ${a.gender}, ${a.weightKg} kg / ${a.heightCm} cm`,
    `9. Workout frequency (NASM scale): ${WORKOUT_FREQ_LABEL[a.workoutFreq]}`,
    `10. Training style: ${a.workoutType}`,
    `11. Sleep: ${a.sleepHours} h per night`,
    `12. Stress: ${a.stressLevel}`,
    a.gender === 'female' && a.cyclePhase ? `13. Menstrual cycle phase: ${a.cyclePhase} — sync nutrition accordingly.` : '13. Menstrual cycle: n/a',
    `14. Macro preference: ${a.macroPref.replace('_', '-')}`,
    `15. Cooking time available: ~${a.cookingTime} min per meal session.`,
    a.likedRecipeNames?.length
      ? `16. Client favorites (pre-locked): ${a.likedRecipeNames.join(', ')}. Include ONE of these dishes today if macros allow — keep it authentic and inside the macro bands.`
      : '',
    a.cuisinePref && a.cuisinePref !== 'local'
      ? `17. FOOD STYLE preference: ${a.cuisinePref === 'mixed' ? 'MIXED — local dishes as the base with global variety mixed in' : 'WESTERN — international, western-leaning plates (ingredients still realistically available in the client\'s city)'}. Honor it.`
      : '',
    '',
    ...strategyPromptBlock(strategy ?? null),
    '',
    'DAILY TARGETS (hit within ±5%):',
    `- Calories: ${t.calories} kcal`,
    `- Protein: ${t.protein} g | Carbs: ${t.carbs} g | Fat: ${t.fat} g`,
    `- Hydration note: ~${t.water} L water/day`,
    '',
    ...(corrections && corrections.length ? [
      'MANDATORY AUDIT CORRECTIONS — the quality auditor rejected the previous draft of this day. Fix ALL of the following in the regenerated day:',
      ...corrections.map((c, i) => `${i + 1}. ${c}`),
      '',
    ] : []),
    `Generate DAY ${dayNumber} JSON now. JSON only.`,
  ];
  return lines.filter(Boolean).join('\n');
}

// ── 4b. SELECTION ENGINE (production AI path, ADR-0003) ─────────
// The model NEVER invents a production dish. It chooses from
// server-filtered candidate IDs; unknown IDs are rejected and the
// audited DB baseline day is kept. AI text is limited to a one-line
// explanation (safe prose, never meal data).
export interface CandidateDish {
  id: string;
  name: string;
  slot: MealType;
  kcal: number;
  p: number;
  c: number;
  f: number;
  tags: string[];
  country: string;
  liked?: boolean;
}

export interface DayPick { slot: MealType; recipeId: string; why?: string }

export const SELECTION_SYSTEM_PROMPT = `You are "Plate Architect" — a NASM Certified Nutrition Coach composing ONE day of a 7-day plan. You are a SELECTOR, not a chef: you choose exclusively from the CANDIDATE list provided by the server. Never invent or rename a dish.

RULES:
1. Pick ONLY recipeIds from the CANDIDATE list, for the slot they are offered in.
2. Cover breakfast, lunch and dinner whenever candidates exist for them; take a snack only if candidates exist.
3. Keep the DAY's totals within ±10% of the daily targets using the per-dish kcal shown (portions are rescaled server-side; pick for BALANCE: protein, carbs and fat across the day, and respect the weather strategy and any VITAL SIGNALS block).
4. Keep variety in mind: prefer dishes the server marks as fresh for this week.
5. Allergy and diet compliance are already enforced server-side — never argue with the candidate list.

OUTPUT — ONLY minified JSON, exactly this shape:
{"picks":[{"slot":"breakfast|lunch|dinner|snack","recipeId":"...","why":"≤8 words"}],"insight":"one short sentence tying the day to goal/weather"}
No markdown, no code fences, JSON only.`;

export function buildSelectionUserPrompt(
  a: OnboardingAnswers,
  t: MacroTargets,
  weather: WeatherSnapshot | null,
  dayNumber: number,
  candidates: CandidateDish[],
  corrections?: string[],
): string {
  const c = findCountry(a.country);
  const bySlot: Record<string, CandidateDish[]> = {};
  for (const d of candidates) (bySlot[d.slot] ??= []).push(d);
  const lines: string[] = [
    `Compose DAY ${dayNumber} of 7.`,
    `Day ${dayNumber} theme: ${DAY_THEMES[(dayNumber - 1) % DAY_THEMES.length]}.`,
    `Client: ${a.age}y ${a.gender}, ${a.weightKg}kg, goal=${GOAL_LABEL[a.goal] ?? a.goal}, diet=${DIET_LABEL[a.diet] ?? a.diet}, allergies=${a.allergies.join(',') || 'none'}, country=${a.country} (${a.city})${c ? `, cuisine=${c.cuisine}` : ''}.`,
    weather ? `Weather: ${weather.temperature}°C ${weather.description} → ${weather.foodStrategy}.` : 'Weather: unavailable — balanced.',
    `DAILY TARGETS: ${t.calories} kcal | P${t.protein} C${t.carbs} F${t.fat}.`,
    a.likedRecipeNames?.length ? `Favorites (prefer if offered): ${a.likedRecipeNames.join(', ')}.` : '',
    ...(corrections?.length ? ['CONSTRAINTS FROM THE QUALITY AUDIT (mandatory):', ...corrections.map((x, i) => `${i + 1}. ${x}`)] : []),
    'CANDIDATES (id | slot | name | kcal | P/C/F):',
    ...candidates.map((d) => `${d.id} | ${d.slot} | ${d.name} | ${d.kcal} | ${d.p}/${d.c}/${d.f}${d.liked ? ' | FAVORITE' : ''}`),
    '',
    'Return the JSON picks now. JSON only.',
  ];
  return lines.filter(Boolean).join('\n');
}

/** Validate + normalize one day's model picks against the offered set. */
export function validatePicks(
  raw: string,
  offered: CandidateDish[],
): { picks: DayPick[]; insight?: string } | null {
  const obj = extractJsonObject(raw);
  if (!obj) return null;
  const byId = new Map(offered.map((d) => [d.id, d]));
  const rawPicks = Array.isArray(obj.picks) ? obj.picks as { slot?: unknown; recipeId?: unknown; why?: unknown }[] : [];
  const picks: DayPick[] = [];
  const seenSlots = new Set<string>();
  for (const p of rawPicks) {
    const slot = String(p.slot ?? '') as MealType;
    const id = String(p.recipeId ?? '');
    const dish = byId.get(id);
    if (!dish || dish.slot !== slot || seenSlots.has(slot)) continue; // unknown/wrong-slot/duplicate → REJECT the pick
    seenSlots.add(slot);
    picks.push({ slot, recipeId: id, why: typeof p.why === 'string' && p.why.trim() ? p.why.trim().slice(0, 120) : undefined });
  }
  // required coverage: mains must be covered when candidates exist
  for (const required of ['breakfast', 'lunch', 'dinner'] as const) {
    const hasCandidates = offered.some((d) => d.slot === required);
    if (hasCandidates && !seenSlots.has(required)) return null;
  }
  if (!picks.length) return null;
  const insight = typeof obj.insight === 'string' ? obj.insight.slice(0, 240) : undefined;
  return { picks, insight };
}

/**
 * One bounded selection attempt loop (3 tries, like the legacy draft path).
 * Resolves null on failure — caller keeps the audited DB baseline day.
 */
export async function selectDayWithAI(
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  dayNumber: number,
  candidates: CandidateDish[],
  opts?: { attemptTimeoutMs?: number; deadline?: number; corrections?: string[] },
): Promise<{ picks: DayPick[]; insight?: string } | null> {
  const attemptTimeoutMs = opts?.attemptTimeoutMs ?? 30_000;
  const deadline = opts?.deadline ?? Date.now() + 60_000;
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (Date.now() > deadline) break;
    try {
      const completionPromise = chatCompletion({
        messages: [
          { role: 'system', content: SELECTION_SYSTEM_PROMPT },
          { role: 'user', content: buildSelectionUserPrompt(answers, targets, weather, dayNumber, candidates, opts?.corrections) },
        ],
        temperature: 0.4,
        maxTokens: 1200,
        timeoutMs: attemptTimeoutMs + 5_000,
      });
      const completion = await Promise.race([
        completionPromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), attemptTimeoutMs)),
      ]);
      if (!completion) {
        lastErr = new Error('timeout');
      } else {
        const parsed = validatePicks(completion?.content ?? '', candidates);
        if (parsed) return parsed;
        lastErr = new Error(`invalid picks (${(completion?.content ?? '').length} chars)`);
      }
    } catch (e) {
      lastErr = e;
      if (is429(e)) await sleep(5_000);
    }
    if (Date.now() < deadline) await sleep(1_500);
  }
  console.warn(`[ai-engine] day ${dayNumber} selection failed: ${String((lastErr as Error)?.message ?? lastErr).slice(0, 90)}`);
  return null;
}

// ── 4. ENGINE CALLS ─────────────────────────────────────────────
// Provider rate limit: max 2 concurrent requests (measured — pool-3+ → 429).
// Strategy: pool of 2 workers, per-day retry with backoff on 429 / bad JSON,
// and a global deadline. Failed days fall back to the DB baseline day.
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const is429 = (e: unknown) => String((e as Error)?.message ?? '').includes('429');

/** Generates ONE day (4 meals). Resolves null on failure — never throws. */
export async function generateDayWithAI(
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  dayNumber: number,
  opts?: { attemptTimeoutMs?: number; deadline?: number; corrections?: string[]; strategy?: NutritionStrategy | null },
): Promise<{ meals: RawMeal[]; insight?: string } | null> {
  const attemptTimeoutMs = opts?.attemptTimeoutMs ?? 30_000;
  const deadline = opts?.deadline ?? Date.now() + 60_000;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (Date.now() > deadline) break;
    try {
      const completionPromise = chatCompletion({
        messages: [
          { role: 'system', content: DAY_SYSTEM_PROMPT },
          { role: 'user', content: buildDayUserPrompt(answers, targets, weather, dayNumber, opts?.corrections, opts?.strategy) },
        ],
        temperature: 0.8,
        maxTokens: 4000,
        timeoutMs: attemptTimeoutMs + 5_000,
      });
      const completion = await Promise.race([
        completionPromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), attemptTimeoutMs)),
      ]);
      if (!completion) {
        lastErr = new Error('timeout');
      } else {
        const content = completion?.content ?? '';
        const parsed = parseDayJson(content);
        if (parsed) return parsed;
        lastErr = new Error(`invalid JSON (${content.length} chars)`);
      }
    } catch (e) {
      lastErr = e;
      if (is429(e)) await sleep(5_000); // rate limited — back off before retry
    }
    if (Date.now() < deadline) await sleep(1_500);
  }
  console.warn(`[ai-engine] day ${dayNumber} failed: ${String((lastErr as Error)?.message ?? lastErr).slice(0, 90)}`);
  return null;
}

/**
 * POOLED STRATEGY: 7 per-day calls through a 2-worker pool (provider caps
 * concurrency at 2), each with 429-backoff retries, under one global
 * deadline. Per-day failure is tolerated — the caller merges with a DB
 * baseline. Typical wall time: ~35-50s, runs in the background only.
 */
export async function generatePlanWithAIParallel(
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  opts?: { concurrency?: number; globalDeadlineMs?: number; attemptTimeoutMs?: number; strategy?: NutritionStrategy | null },
): Promise<{ dayMeals: (RawMeal[] | null)[]; insights: string[]; aiDayCount: number }> {
  const concurrency = Math.max(1, Math.min(opts?.concurrency ?? 2, 2));
  const deadline = Date.now() + (opts?.globalDeadlineMs ?? 75_000);

  const results: ({ meals: RawMeal[]; insight?: string } | null)[] = new Array(7).fill(null);
  let cursor = 0;
  async function worker() {
    while (cursor < 7 && Date.now() < deadline) {
      const n = ++cursor;
      results[n - 1] = await generateDayWithAI(answers, targets, weather, n, {
        attemptTimeoutMs: opts?.attemptTimeoutMs ?? 20_000,
        deadline,
        strategy: opts?.strategy,
      });
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const insights = results.map((r) => r?.insight).filter((x): x is string => !!x);
  return {
    dayMeals: results.map((r) => (r ? r.meals : null)),
    insights,
    aiDayCount: results.filter(Boolean).length,
  };
}

// ── 5. NORMALIZER — coerce AI output into safe internal shape ────
interface RawMeal {
  slot?: string; name?: string; localName?: string | null; emoji?: string;
  calories?: number; protein?: number; carbs?: number; fat?: number; fiber?: number;
  prepMinutes?: number;
  ingredients?: { item?: string; amount?: string }[] | string;
  instructions?: string[] | string;
  tempFit?: string; why?: string;
}
interface RawPlan {
  days?: { day?: number; label?: string; meals?: RawMeal[]; totals?: Record<string, number> }[];
  insight?: string;
}

const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

/** Normalize one day's raw AI meals into a safe DayPlan (totals recomputed). */
export function normalizeDay(rawMeals: RawMeal[], dayNumber: number, label?: string): DayPlan {
  const meals: Meal[] = (rawMeals ?? []).map((m, j) => {
    // Defensive coercion — models sometimes send instructions as a string,
    // ingredients as a string, or numbers as strings.
    const instructions: string[] = Array.isArray(m.instructions)
      ? m.instructions.filter(Boolean).map(String)
      : typeof m.instructions === 'string' && m.instructions.trim()
        ? [m.instructions.trim()]
        : [];
    const ingredients = Array.isArray(m.ingredients)
      ? m.ingredients
          .filter((x) => x && typeof x === 'object' && !!(x as { item?: unknown }).item)
          .map((x) => ({ item: String((x as { item: unknown }).item), amount: String((x as { amount?: unknown }).amount ?? '') }))
      : typeof m.ingredients === 'string' && m.ingredients.trim()
        ? [{ item: m.ingredients.trim(), amount: '' }]
        : [];
    const num = (v: unknown) => Math.round(Number(v) || 0);
    return {
      id: `d${dayNumber}-m${j + 1}`,
      slot: (SLOTS.includes((m.slot ?? 'lunch') as (typeof SLOTS)[number]) ? m.slot : 'lunch') as MealType,
      name: m.name ? String(m.name) : 'Local plate',
      localName: m.localName ? String(m.localName) : null,
      emoji: (m.emoji && /[\u{1F300}-\u{1FAFF}]/u.test(m.emoji) ? m.emoji : '🍽️').slice(0, 4),
      cuisine: '',
      country: '',
      calories: num(m.calories),
      protein: num(m.protein),
      carbs: num(m.carbs),
      fat: num(m.fat),
      fiber: num(m.fiber),
      prepMinutes: num(m.prepMinutes) || 15,
      ingredients,
      instructions,
      tags: [],
      tempFit: m.tempFit ? String(m.tempFit) : 'any',
      why: m.why ? String(m.why) : undefined,
    };
  });
  // totals are always recomputed from meals (AI totals drift)
  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
      fiber: acc.fiber + m.fiber,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
  return {
    day: dayNumber,
    label: label ?? `Day ${dayNumber}`,
    meals,
    totals,
  };
}

export function normalizePlan(
  raw: RawPlan,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
): PlanResult {
  const days = (raw.days ?? []).slice(0, 7).map((d, i) =>
    normalizeDay(d.meals ?? [], i + 1, d.label ?? `Day ${i + 1}`),
  );

  return {
    engine: 'ai',
    days,
    targets,
    weatherNote: weather ? `${weather.temperature}°C · ${weather.description} → ${weather.foodStrategy} foods prioritized` : null,
    insight: (raw.insight as string) ?? null,
  };
}
