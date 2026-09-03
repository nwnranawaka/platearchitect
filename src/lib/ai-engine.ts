// ─────────────────────────────────────────────────────────────
// AI DIET ENGINE — OpenAI-compatible prompt logic
// Generates a 7-day NASM-standard meal plan using STRICTLY local
// foods from the user's country, weather-synced, allergy-safe.
//
// Runtime: z-ai-web-dev-sdk (OpenAI-compatible chat completions),
// backend only. Falls back to the database plan builder on error.
// ─────────────────────────────────────────────────────────────
import ZAI from 'z-ai-web-dev-sdk';
import { MacroTargets, OnboardingAnswers, PlanResult, WeatherSnapshot } from './types';
import { GOAL_LABEL, DIET_LABEL, WORKOUT_FREQ_LABEL, cycleInsight } from './nasm';
import { findCountry } from './countries';

// ── 1. SYSTEM PROMPT — the "NASM nutritionist" contract ──────────
export const SYSTEM_PROMPT = `You are "AI Diet Architect" — a NASM Certified Nutrition Coach (CNC) and world-class culinary database. You design 7-day meal plans that respect NASM standards and local food culture.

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
): string {
  const c = findCountry(a.country);
  const lines: string[] = [
    'CLIENT PROFILE (from 15-question NASM assessment):',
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
export function parsePlanJson(raw: string): { days: unknown[]; insight?: string } | null {
  try {
    let s = raw.trim();
    // strip code fences / leading prose
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const first = s.indexOf('{');
    const last = s.lastIndexOf('}');
    if (first === -1 || last === -1) return null;
    s = s.slice(first, last + 1);
    const obj = JSON.parse(s);
    if (!obj || !Array.isArray(obj.days) || obj.days.length < 1) return null;
    return obj;
  } catch {
    return null;
  }
}

// ── 4. ENGINE CALL ───────────────────────────────────────────────
export async function generatePlanWithAI(
  answers: OnboardingAnswers,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
  timeoutMs = 100_000, // graceful budget — DB fallback covers slow/failed calls
): Promise<PlanResult | null> {
  try {
    const zai = await ZAI.create();
    const completionPromise = zai.chat.completions.create({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(answers, targets, weather) },
      ],
      thinking: { type: 'disabled' },
      temperature: 0.7,
      max_tokens: 16000,
    });

    const completion = await Promise.race([
      completionPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!completion) {
      console.warn('[ai-engine] timeout — falling back to database builder');
      return null;
    }

    const content = completion.choices[0]?.message?.content ?? '';
    const parsed = parsePlanJson(content);
    if (!parsed) return null;
    return normalizePlan(parsed as RawPlan, targets, weather);
  } catch (e) {
    console.error('[ai-engine] generation failed:', e);
    return null;
  }
}

// ── 5. NORMALIZER — coerce AI output into safe internal shape ────
interface RawMeal {
  slot?: string; name?: string; localName?: string | null; emoji?: string;
  calories?: number; protein?: number; carbs?: number; fat?: number; fiber?: number;
  prepMinutes?: number;
  ingredients?: { item?: string; amount?: string }[];
  instructions?: string[];
  tempFit?: string; why?: string;
}
interface RawPlan {
  days?: { day?: number; label?: string; meals?: RawMeal[]; totals?: Record<string, number> }[];
  insight?: string;
}

const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export function normalizePlan(
  raw: RawPlan,
  targets: MacroTargets,
  weather: WeatherSnapshot | null,
): PlanResult {
  const days = (raw.days ?? []).slice(0, 7).map((d, i) => {
    const meals = (d.meals ?? []).map((m, j) => ({
      id: `d${i + 1}-m${j + 1}`,
      slot: (SLOTS.includes((m.slot ?? 'lunch') as (typeof SLOTS)[number]) ? m.slot : 'lunch') as string,
      name: m.name ?? 'Local plate',
      localName: m.localName ?? null,
      emoji: (m.emoji && /[\u{1F300}-\u{1FAFF}]/u.test(m.emoji) ? m.emoji : '🍽️').slice(0, 4),
      cuisine: '',
      country: '',
      calories: Math.round(m.calories ?? 0),
      protein: Math.round(m.protein ?? 0),
      carbs: Math.round(m.carbs ?? 0),
      fat: Math.round(m.fat ?? 0),
      fiber: Math.round(m.fiber ?? 0),
      prepMinutes: Math.round(m.prepMinutes ?? 15),
      ingredients: (m.ingredients ?? []).filter(x => x?.item).map(x => ({ item: String(x.item), amount: String(x.amount ?? '') })),
      instructions: (m.instructions ?? []).filter(Boolean).map(String),
      tags: [],
      tempFit: m.tempFit ?? 'any',
      why: m.why ?? null,
    }));
    // per-day totals: prefer AI totals, else recompute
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
      day: i + 1,
      label: d.label ?? `Day ${i + 1}`,
      meals,
      totals: d.totals && typeof d.totals.calories === 'number'
        ? { calories: Math.round(d.totals.calories), protein: Math.round(d.totals.protein ?? 0), carbs: Math.round(d.totals.carbs ?? 0), fat: Math.round(d.totals.fat ?? 0), fiber: Math.round(d.totals.fiber ?? 0) }
        : totals,
    };
  });

  return {
    engine: 'ai',
    days,
    targets,
    weatherNote: weather ? `${weather.temperature}°C · ${weather.description} → ${weather.foodStrategy} foods prioritized` : null,
    insight: (raw.insight as string) ?? null,
  };
}
