// ─────────────────────────────────────────────────────────────
// AI AUDIT ENGINE — the Trust Layer.
// NOTHING reaches a client without passing this pipeline:
//
//   1. DETERMINISTIC AUDIT — 23 named checks executed in code
//      (energy bands, macro bands, medical safety floors, allergen
//      synonym scan, diet-compliance scan, macro math, realism,
//      portion completeness, meal-role/culture validity).
//      Free, instant, cannot be fooled by confident prose.
//   2. AUTO-REPAIR — deterministic fixes: portion rescaling toward
//      targets, day replacement from the verified recipe DB for
//      unfixable violations (allergens / diet breaches).
//   3. AI AUDITOR — an independent adversarial LLM pass (clinical
//      dietitian persona, WHO/NASM/ACSM checklist) reviewing the
//      week for what regexes can't see: medical logic, micronutrient
//      coverage, feasibility, hidden conflicts. Fails OPEN.
//   4. AI CORRECTOR — severe findings are fed back into per-day
//      regeneration with mandatory correction instructions, then
//      re-audited. Days that still fail fall back to the DB day.
//
// The final AuditReport is stored with the plan and surfaced in the
// UI ("Verified by the AI Audit Engine · score") — radical
// transparency no template app offers.
// ─────────────────────────────────────────────────────────────
import { chatCompletion } from './ai-client';
import {
  AuditIssue, AuditReport, DayPlan, MacroTargets, Meal, NutritionStrategy, OnboardingAnswers, WeatherSnapshot,
} from './types';
import { calcBMR } from './nasm';
import { classifyMealRole, slotRoleIssues } from './meal-roles';
import type { MealSlot } from './meal-roles';
import { culturePackFor } from './culture';

// ── 1. ALLERGEN & DIET SYNONYM SCANNERS ─────────────────────────
const ALLERGEN_SYNONYMS: Record<string, RegExp> = {
  peanut: /peanut|groundnut|arachis|satay|saté|kacang/i,
  'tree nuts': /almond|hazelnut|walnut|cashew|pecan|pistachio|macadamia|brazil\s?nut|pine\s?nut|marzipan|praline|nut\s?(butter|milk)/i,
  dairy: /(?<!peanut |cocoa |shea )\bbutter\b(?!nut|\s?squash)|\bmilk\b|cheese|yog?urt|ghee|whey|casein|paneer|kefir|mascarpone|mozzarella|\bfeta\b|parmesan|cheddar|halloumi|ricotta|\bcream\b|custard/i,
  eggs: /\begg(s)?\b(?!plant)|mayonn(ais)e|\bmayo\b|meringue|omelet|omelette|frittata|hollandaise|\baioli\b|eggnog/i,
  gluten: /\bwheat\b|barley|\brye\b|spelt|farro|bulgur|couscous|semolina|\bbread|pasta|noodle|\bflour\b|soy sauce|tortilla|\bpita\b|\bnaan\b|\broti\b|seitan|breadcrumb|cracker|biscuit|\boats?\b|dumpling|bun\b/i,
  soy: /\bsoy\b|soya|tofu|tempeh|edamame|\bmiso\b|natto/i,
  fish: /\bsalmon\b|\btuna\b|\bcod\b|tilapia|\bfish\b|mackerel|sardine|anchov|trout|sea\s?bass|snapper|halibut|baccala|ceviche|sushi|fish sauce|worcest/i,
  shellfish: /shrimp|prawn|\bcrab\b|lobster|clam|mussel|oyster|scallop|squid|calamari|octopus|crayfish|langoustine|shellfish|cockle/i,
  sesame: /sesame|tahini|za'?atar/i,
};

/**
 * UI allergen ids (countries.ts ALLERGENS: nuts/dairy/gluten/shellfish/
 * fish/soy/egg/sesame) → synonym-map keys. The legacy direct lookup missed
 * 'nuts' and 'egg' (map keys are 'peanut'/'tree nuts'/'eggs'), silently
 * degrading those users to literal substring matching (e.g. satay slipped
 * a nut allergy). The canonical union restores the synonym engine.
 */
const ALLERGEN_ID_ALIASES: Record<string, string[]> = {
  nuts: ['peanut', 'tree nuts'],
  egg: ['eggs'],
  dairy: ['dairy'],
  gluten: ['gluten'],
  shellfish: ['shellfish'],
  fish: ['fish'],
  soy: ['soy'],
  sesame: ['sesame'],
};

function allergenHit(al: string, text: string): boolean {
  const keys = ALLERGEN_ID_ALIASES[al.toLowerCase()] ?? [al.toLowerCase()];
  const sources = keys.map((k) => ALLERGEN_SYNONYMS[k]?.source).filter((s): s is string => !!s);
  if (sources.length) return new RegExp(sources.join('|'), 'i').test(text);
  return al.length > 2 && text.toLowerCase().includes(al.toLowerCase());
}

const DIET_VIOLATIONS: Record<string, RegExp> = {  vegan: /(?<!soya )\bmeat\b|beef|pork|chicken|turkey|duck|veal|lamb|mutton|goat\b|bacon|\bham\b|sausage|salami|pepperoni|chorizo|prosciutto|steak|liver|gelatin|\bfish\b|salmon|tuna|shrimp|anchov|sardine|mackerel|\bmilk\b|cheese|yog?urt|ghee|(?<!peanut |cocoa |shea )\bbutter\b|whey|casein|\begg(s)?\b(?!plant)|honey|lard|tallow/i,
  vegetarian: /\bmeat\b|beef|pork|chicken|turkey|duck|veal|lamb|mutton|bacon|\bham\b|sausage|salami|pepperoni|chorizo|prosciutto|steak|liver|gelatin|\bfish\b|salmon|tuna|shrimp|anchov|sardine|mackerel|lard/i,
  pescatarian: /\bmeat\b|beef|pork|chicken|turkey|duck|veal|lamb|mutton|bacon|\bham\b|sausage|steak|liver|gelatin|lard/i,
  halal: /pork|bacon|\bham\b|gelatin|lard|prosciutto|salami|pepperoni|chorizo|alcohol|\bwine\b|\bbeer\b|\brum\b|brandy|whisk(e)?y|vodka|\bgin\b|liqueur|mirin|\bsake\b|tequila|kirsch/i,
};

/**
 * Slot-level compliance for user-driven changes (meal swap). Returns
 * human-readable violations — empty list means the meal is shippable.
 * Uses the same scanners as the 27-gate audit, so a swap can never
 * introduce a violation the audit would have caught.
 */
export function mealComplianceIssues(
  m: Meal,
  a: Pick<OnboardingAnswers, 'allergies' | 'diet'>,
): string[] {
  const out: string[] = [];
  const text = mealText(m);
  for (const al of a.allergies) {
    if (allergenHit(al, text)) out.push(`May contain ${al}`);
  }
  const dietRe = DIET_VIOLATIONS[a.diet];
  if (dietRe?.test(text)) out.push(`Conflicts with the ${a.diet} requirement`);
  return out;
}

// Plant-derived dairy look-alikes ("coconut milk", "almond butter", "soy
// yogurt") must not trip the dairy scan or the vegan gate — normalize them
// to a neutral token before any regex testing. Honey stays flaggable.
const PLANT_PRODUCT_RE = /(?:almond|coconut|oat|soy|cashew|hemp|flax|rice|macadamia|pistachio|walnut|pecan|sunflower|pumpkin\s?seed|tiger\s?nut)\s+(milk|butter|yog?urt|cream|kefir)/gi;

const mealText = (m: Meal): string =>
  [m.name, m.localName ?? '', ...(m.ingredients ?? []).map((i) => `${i.item} ${i.amount}`)]
    .join(' · ')
    .replace(PLANT_PRODUCT_RE, 'plant-product');

// ── 2. THE 27 NAMED CHECKS ──────────────────────────────────────
export const AUDIT_CHECK_NAMES = [
  'Plan coverage (7 days)',
  'Meal completeness',
  'Slot integrity',
  'Daily calorie band (±8%)',
  'Protein band (≥90% target)',
  'Carbohydrate band (±15%)',
  'Fat band (±15%)',
  'Fiber floor (≥18 g/day)',
  'Safe calorie floor (1200 F / 1500 M)',
  'Protein floor (≥0.8 g/kg)',
  'Protein ceiling (≤3.5 g/kg)',
  'Macro-energy consistency',
  'Portion realism',
  'Cooking-time feasibility',
  'Allergen scan (synonym engine)',
  'Diet-compliance scan',
  'Keto carbohydrate cap',
  'Hydration target sanity',
  'Target safety vs BMR floor',
  'Variety scan (no repetition)',
  'Micronutrient proxy (plant diversity)',
  // ── Deep Health Scan gates (signal-aware) ──
  'Signal: omega-3 coverage (mood protocol)',
  'Signal: iron-forward coverage (fatigue/anemia)',
  'Signal: thermal alignment (body heat × weather)',
  'Signal: dinner load (reflux rule)',
  'Signal: fiber ramp (gut protocol)',
  'Signal: deficit guard (long-haul recovery)',
  // ── Phase 1 hardening gates (Nutrition V2) ──
  'Portion completeness (quantities present)',
  'Meal-role validity (hard matrix + culture pack)',
] as const;

const CAL_BAND = 0.08, MACRO_BAND = 0.15, FIBER_FLOOR = 18;

/** Runs all 27 checks. Returns issues + per-check pass map. */
export function runDeterministicAudit(
  days: DayPlan[],
  a: OnboardingAnswers,
  t: MacroTargets,
  strategy?: NutritionStrategy | null,
): { issues: AuditIssue[]; results: boolean[] } {
  const issues: AuditIssue[] = [];
  const push = (idx: number, severity: AuditIssue['severity'], code: string, message: string, day?: number, fix?: string) => {
    issues.push({ severity, code, message, day, fix });
    results_[idx] = false;
  };
  const results_ = new Array<boolean>(AUDIT_CHECK_NAMES.length).fill(true);
  const sexFloor = a.gender === 'female' ? 1200 : 1500;

  // 1 plan coverage
  if (days.length !== 7) push(0, 'critical', 'PLAN_COVERAGE', `Plan has ${days.length} days instead of 7`);
  // 2 meal completeness + 3 slot integrity
  for (const d of days) {
    if (d.meals.length < 3) push(1, 'major', 'MEAL_COMPLETENESS', `Day ${d.day} has only ${d.meals.length} meals`, d.day, 'Regenerate the day with 4 complete meals.');
    const slots = new Set(d.meals.map((m) => m.slot));
    for (const required of ['breakfast', 'lunch', 'dinner'] as const) {
      if (!slots.has(required)) push(2, 'major', 'SLOT_INTEGRITY', `Day ${d.day} is missing ${required}`, d.day, `Add a ${required} meal.`);
    }
  }
  // 4-7 macro bands + 8 fiber
  for (const d of days) {
    const cDev = Math.abs(d.totals.calories - t.calories) / Math.max(1, t.calories);
    if (cDev > CAL_BAND) push(3, 'major', 'CALORIE_BAND', `Day ${d.day}: ${d.totals.calories} kcal vs ${t.calories} kcal target (${(cDev * 100).toFixed(0)}% off)`, d.day, 'Rescale portions toward the daily target.');
    if (d.totals.protein < t.protein * 0.9) push(4, 'major', 'PROTEIN_BAND', `Day ${d.day}: ${d.totals.protein}g protein vs ${t.protein}g target`, d.day, 'Increase protein-forward portions.');
    if (d.totals.carbs < t.carbs * (1 - MACRO_BAND) || d.totals.carbs > t.carbs * (1 + MACRO_BAND))
      push(5, 'minor', 'CARB_BAND', `Day ${d.day}: ${d.totals.carbs}g carbs vs ${t.carbs}g target`, d.day);
    if (d.totals.fat < t.fat * (1 - MACRO_BAND) || d.totals.fat > t.fat * (1 + MACRO_BAND))
      push(6, 'minor', 'FAT_BAND', `Day ${d.day}: ${d.totals.fat}g fat vs ${t.fat}g target`, d.day);
    if (d.totals.fiber > 0 && d.totals.fiber < FIBER_FLOOR)
      push(7, 'minor', 'FIBER_FLOOR', `Day ${d.day}: only ${d.totals.fiber}g fiber (WHO suggests ≥25g)`, d.day);
    // 12 macro-energy consistency
    const macroKcal = d.totals.protein * 4 + d.totals.carbs * 4 + d.totals.fat * 9;
    if (d.totals.calories > 0 && Math.abs(macroKcal - d.totals.calories) / d.totals.calories > 0.15)
      push(11, 'minor', 'MACRO_MATH', `Day ${d.day}: macro math gives ${Math.round(macroKcal)} kcal but totals say ${d.totals.calories}`, d.day);
    // 13 portion realism
    for (const m of d.meals) {
      if (m.calories <= 0) push(12, 'major', 'PORTION_REALISM', `Day ${d.day} "${m.name}" has ${m.calories} kcal`, d.day, 'Remove or replace the empty meal.');
      else if (m.calories > t.calories * 0.45)
        push(12, 'minor', 'PORTION_REALISM', `Day ${d.day} "${m.name}" is ${m.calories} kcal (>45% of the day)`, d.day);
    }
    // 14 cooking time
    for (const m of d.meals) {
      if (m.prepMinutes > a.cookingTime * 2 + 10)
        push(13, 'minor', 'COOKING_TIME', `Day ${d.day} "${m.name}" takes ${m.prepMinutes} min (budget ~${a.cookingTime} min)`, d.day);
    }
  }

  // 9-11 medical safety
  for (const d of days) {
    if (d.totals.calories > 0 && d.totals.calories < sexFloor)
      push(8, 'critical', 'SAFETY_CALORIE_FLOOR', `Day ${d.day}: ${d.totals.calories} kcal is below the safe minimum (${sexFloor} kcal for ${a.gender === 'female' ? 'women' : 'men'})`, d.day, 'Raise portions to at least the safe floor.');
    if (d.totals.protein > 0 && d.totals.protein < a.weightKg * 0.8)
      push(9, 'major', 'PROTEIN_SAFETY', `Day ${d.day}: ${d.totals.protein}g protein is below 0.8 g/kg minimum`, d.day);
    if (d.totals.protein > a.weightKg * 3.5)
      push(10, 'major', 'PROTEIN_CEILING', `Day ${d.day}: ${d.totals.protein}g protein exceeds the 3.5 g/kg safe ceiling (ACSM)`, d.day, 'Reduce protein portions.');
  }

  // 15 allergen scan — severity critical
  for (const d of days) {
    for (const m of d.meals) {
      const text = mealText(m);
      for (const al of a.allergies) {
        if (allergenHit(al, text)) push(14, 'critical', 'ALLERGEN_DETECTED', `Day ${d.day} "${m.name}" may contain ${al}`, d.day, `Rebuild the day strictly excluding ${al}.`);
      }
    }
  }

  // 16 diet compliance
  const dietRe = DIET_VIOLATIONS[a.diet];
  if (dietRe) {
    for (const d of days) {
      for (const m of d.meals) {
        if (dietRe.test(mealText(m)))
          push(15, 'critical', 'DIET_VIOLATION', `Day ${d.day} "${m.name}" conflicts with the ${a.diet} requirement`, d.day, `Rebuild the day as strict ${a.diet}.`);
      }
    }
  }

  // 17 keto cap
  if (a.diet === 'keto' || a.macroPref === 'keto') {
    for (const d of days) {
      if (d.totals.carbs > 50)
        push(16, 'major', 'KETO_CAP', `Day ${d.day}: ${d.totals.carbs}g carbs breaks ketosis (>50g)`, d.day, 'Swap carb-heavy meals for keto alternatives.');
    }
  }

  // 18 hydration sanity
  const wIdeal = a.weightKg * 0.035;
  if (t.water < wIdeal * 0.5 || t.water > wIdeal * 2) push(17, 'minor', 'HYDRATION', `Water target ${t.water} L looks off for ${a.weightKg} kg`);

  // 19 target safety vs BMR floor
  const bmr = calcBMR(a.age, a.gender, a.weightKg, a.heightCm);
  if (t.calories < bmr * 1.05)
    push(18, 'critical', 'TARGET_SAFETY', `Daily target ${t.calories} kcal is below the BMR safety floor (${bmr} kcal)`);

  // 20 variety scan
  const names = days.flatMap((d) => d.meals.map((m) => m.name.toLowerCase().trim()));
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  for (const [n, c] of counts) if (c > 2) push(19, 'minor', 'REPETITION', `"${n}" appears ${c}× across the week`);

  // 21 micronutrient proxy — plant diversity
  const plantRe = /veget|salad|greens?|fruit|berries|legume|bean|lentil|chickpea|broccoli|spinach|kale|pepper|tomato|cabbage|okra|squash|avocado|nuts|seed/i;
  const plantMeals = days.flatMap((d) => d.meals).filter((m) => plantRe.test(mealText(m))).length;
  if (plantMeals < Math.max(6, names.length * 0.3))
    push(20, 'minor', 'PLANT_DIVERSITY', `Only ${plantMeals} of ${names.length} meals include plant-forward ingredients`);

  // ── 28 Phase 1: portion completeness — every meal must carry at least one
  // non-blank ingredient quantity, or the nutrition cannot be cooked to.
  for (const d of days) {
    for (const m of d.meals) {
      const ings = m.ingredients ?? [];
      const hasAnyAmount = ings.some((i) => (i.amount ?? '').trim().length > 0);
      if (ings.length === 0 || !hasAnyAmount)
        push(27, 'major', 'PORTION_MISSING', `Day ${d.day} "${m.name}" has no ingredient quantities`, d.day,
          'Rebuild the meal from the verified recipe database (structured portions).');
    }
  }

  // ── 29 Phase 1: meal-role validity — hard slot×role matrix + culture-pack
  // membership. Condiments/leafy sides/beverages can never stand alone; a
  // staple alone cannot be a main; snack slot accepts only snack-class dishes;
  // LOCAL users only receive culture-pack dishes.
  const auditPack = culturePackFor(a.country);
  const auditLocal = !!auditPack && (a.cuisinePref ?? 'local') === 'local';
  for (const d of days) {
    for (const m of d.meals) {
      const role = classifyMealRole({ name: m.name, localName: m.localName, tags: m.tags });
      for (const issue of slotRoleIssues(role, m.slot as MealSlot, m.name)) {
        push(28, 'major', 'ROLE_SLOT_INVALID', `Day ${d.day}: ${issue.message}`, d.day,
          'Replace with a role-appropriate dish from the verified recipe database.');
      }
      if (auditLocal && auditPack && !auditPack.localCountries.includes(m.country)) {
        push(28, 'major', 'CULTURE_MEMBERSHIP', `Day ${d.day} "${m.name}" (${m.country || 'unknown origin'}) is not in the ${auditPack.id} culture pack`, d.day,
          `Replace with a verified ${auditPack.country} dish.`);
      }
    }
  }

  // ── 22-27: Deep Health Scan gates (only when the client supplied signals) ──
  const deep = a.deepScan;
  const hasSignals = !!(deep && (
    deep.energyPattern || deep.bodyHeat || deep.recovery ||
    deep.mood.length || deep.digestion.length || deep.conditions.length || deep.exposome.length
  ));
  if (hasSignals) {
    const thermal = strategy?.thermalScore ?? (deep!.bodyHeat === 'runs_hot' ? 2 : deep!.bodyHeat === 'runs_cold' ? -2 : 0);
    const allMeals = days.flatMap((d) => d.meals);
    const dietAllowsFish = !['vegan', 'vegetarian'].includes(a.diet);

    // 22 omega-3 coverage — mood low/flat or mood-swing signals
    if (deep!.mood.some((m) => m === 'low_flat' || m === 'mood_swings')) {
      const fishRe = /salmon|sardine|mackerel|tuna|herring|trout|anchov|fish|walnut|flax|chia|omega/i;
      const omegaMeals = allMeals.filter((m) => fishRe.test(mealText(m))).length;
      if (dietAllowsFish && omegaMeals < 2)
        push(21, 'minor', 'SIGNAL_OMEGA3', `Mood protocol needs omega-3 — only ${omegaMeals} fish/omega-3 meals this week`, undefined,
          'Schedule fatty fish 2–3× this week (or walnuts/flax for plant diets).');
    }
    // 23 iron-forward coverage — anemia or all-day fatigue
    if (deep!.conditions.includes('anemia') || deep!.energyPattern === 'all_day_fatigue') {
      const ironRe = /lentil|spinach|red meat|beef|liver|beans|chickpea|pumpkin seed|sesame|tofu|dates|kale|iron/i;
      const ironMeals = allMeals.filter((m) => ironRe.test(mealText(m))).length;
      if (ironMeals < 3)
        push(22, 'minor', 'SIGNAL_IRON', `Iron-forward protocol needs more anchors — only ${ironMeals} iron-rich meals this week`, undefined,
          'Add lentils, red meat (2×/wk), spinach with lemon, or pumpkin seeds.');
    }
    // 24 thermal alignment — body heat × weather fusion
    if (thermal >= 2) {
      const spicyRe = /chili|chilli|curry|pepper flake|hot sauce|sambal|spicy|gochujang|harissa|cayenne/i;
      const spicyMeals = allMeals.filter((m) => spicyRe.test(mealText(m))).length;
      if (spicyMeals > 2)
        push(23, 'minor', 'SIGNAL_THERMAL', `Heat stack (${thermal >= 3 ? 'strong' : 'moderate'}) but ${spicyMeals} spicy meals this week`, undefined,
          'Cap spicy dishes at ≤2/week and favor cooling formats.');
    } else if (thermal <= -2) {
      const warmRe = /soup|stew|curry|braise|roast|hot pot|congee|porridge|broth|grill/i;
      const warmMeals = allMeals.filter((m) => warmRe.test(mealText(m))).length;
      if (warmMeals < 2)
        push(23, 'minor', 'SIGNAL_THERMAL', `Cold stack detected but few warming formats (${warmMeals} this week)`, undefined,
          'Add soups, stews or slow-cooked dishes 2–3× this week.');
    }
    // 25 dinner load — reflux protocol
    if (deep!.digestion.includes('heartburn') || deep!.conditions.includes('ibs_gerd')) {
      for (const d of days) {
        const dinner = d.meals.find((m) => m.slot === 'dinner');
        if (dinner && d.totals.calories > 0 && dinner.calories / d.totals.calories > 0.4)
          push(24, 'minor', 'SIGNAL_DINNER_LOAD', `Day ${d.day}: dinner is ${Math.round((dinner.calories / d.totals.calories) * 100)}% of the day (reflux protocol wants ≤40%)`, d.day,
            'Shift calories from dinner to breakfast/lunch.');
      }
    }
    // 26 fiber ramp — gut protocol
    if (deep!.digestion.includes('irregular') || deep!.conditions.includes('ibs_gerd') || deep!.conditions.includes('high_cholesterol')) {
      const avgFiber = days.reduce((acc, d) => acc + d.totals.fiber, 0) / Math.max(1, days.length);
      if (avgFiber < 22)
        push(25, 'minor', 'SIGNAL_FIBER_RAMP', `Gut protocol wants ~25 g+/day — week averages ${avgFiber.toFixed(1)} g fiber`, undefined,
          'Raise legume, whole-grain and produce density.');
    }
    // 27 deficit guard — long-haul recovery
    if (deep!.recovery === 'long_haul') {
      const bmr = calcBMR(a.age, a.gender, a.weightKg, a.heightCm);
      if (t.calories < bmr * 1.3)
        push(26, 'major', 'SIGNAL_DEFICIT_GUARD', `Long-haul recovery target ${t.calories} kcal looks like a deficit (maintenance proxy ≥ ${Math.round(bmr * 1.3)})`, undefined,
          'Set energy to maintenance until recovery stabilizes.');
    }
  }

  return { issues, results: results_ };
}

// ── 3. DETERMINISTIC AUTO-REPAIR ────────────────────────────────
/** Rescales a day's portions toward the calorie target (0.75–1.35×). */
function rescaleDay(d: DayPlan, target: number): boolean {
  if (d.totals.calories <= 0) return false;
  const k = Math.min(1.35, Math.max(0.75, target / d.totals.calories));
  if (Math.abs(1 - k) < 0.03) return false;
  for (const m of d.meals) {
    m.calories = Math.round(m.calories * k);
    m.protein = Math.round(m.protein * k);
    m.carbs = Math.round(m.carbs * k);
    m.fat = Math.round(m.fat * k);
    m.fiber = Math.round(m.fiber * k);
    m.ingredients = (m.ingredients ?? []).map((i) => {
      const g = i.amount.match(/^(\d+(?:\.\d+)?)\s?(g|ml|grams?|millilitre?s?)$/i);
      if (g) return { ...i, amount: `${Math.max(5, Math.round(Number(g[1]) * k))}${g[2].toLowerCase().startsWith('m') ? 'ml' : 'g'}` };
      return i;
    });
  }
  d.totals = d.meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories, protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
  return true;
}

/**
 * Deterministic repairs: rescale off-target days and days below the
 * safe calorie floor. Returns human-readable repair notes.
 */
export function autoRepairDays(days: DayPlan[], a: OnboardingAnswers, t: MacroTargets): string[] {
  const repairs: string[] = [];
  const sexFloor = a.gender === 'female' ? 1200 : 1500;
  for (const d of days) {
    const cDev = Math.abs(d.totals.calories - t.calories) / Math.max(1, t.calories);
    const belowFloor = d.totals.calories > 0 && d.totals.calories < sexFloor;
    if (belowFloor || cDev > CAL_BAND) {
      if (rescaleDay(d, t.calories)) {
        repairs.push(`Day ${d.day}: portions rescaled ${belowFloor ? 'to meet the safe calorie floor' : 'to the daily target'} (${d.totals.calories} kcal).`);
      }
    }
    // V3.1 protein-aware repair: calories IN BAND but protein under the
    // delivery band → transfer energy WITHIN the day: shrink the most
    // carb-dense meal (≤15%) and grow the most protein-dense meal by the
    // freed kcal (anchor k ≤ 1.35, same realism bound as rescaleDay).
    // Deterministic, bounded, logged in the repair trail; never inflates
    // total energy, never touches days already inside the band. Two passes
    // max — enough to close moderate deficits without portion distortion.
    for (let pass = 0; pass < 2; pass++) {
      const pDev = d.totals.calories > 0 ? d.totals.protein / Math.max(1, t.protein) : 1;
      const inBand = Math.abs(d.totals.calories - t.calories) / Math.max(1, t.calories) <= CAL_BAND;
      if (!(pDev < 0.9 && inBand && d.meals.length >= 2)) break;
      const dens = (m: Meal) => m.protein / Math.max(1, m.calories);
      const anchor = [...d.meals].sort((x, y) => dens(y) - dens(x))[0];
      const carbHeavy = [...d.meals].sort((x, y) => (y.carbs / Math.max(1, y.calories)) - (x.carbs / Math.max(1, x.calories)))[0];
      if (anchor === carbHeavy || anchor.calories <= 0 || carbHeavy.calories <= 120) break;
      const shiftKcal = Math.min(carbHeavy.calories * 0.15, 110);
      const anchorK = Math.min(1.35, (anchor.calories + shiftKcal) / anchor.calories);
      const carbK = Math.max(0.75, (carbHeavy.calories - shiftKcal) / carbHeavy.calories);
      if (Math.abs(1 - anchorK) < 0.02 && Math.abs(1 - carbK) < 0.02) break;
      scaleMealMacros(anchor, anchorK);
      scaleMealMacros(carbHeavy, carbK);
      d.totals = d.meals.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories, protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat, fiber: acc.fiber + m.fiber,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
      );
      repairs.push(`Day ${d.day}: protein repair (pass ${pass + 1}) — portion shifted from the carb-heaviest meal to the protein anchor (${d.totals.protein} g protein at ${d.totals.calories} kcal).`);
    }
  }
  return repairs;
}

/** In-place macro+ingredient scaling shared by rescaleDay and the V3.1
 *  protein-aware repair (identical rounding + gram-rewrite semantics). */
function scaleMealMacros(m: Meal, k: number): void {
  m.calories = Math.round(m.calories * k);
  m.protein = Math.round(m.protein * k);
  m.carbs = Math.round(m.carbs * k);
  m.fat = Math.round(m.fat * k);
  m.fiber = Math.round(m.fiber * k);
  m.ingredients = (m.ingredients ?? []).map((i) => {
    const g = i.amount.match(/^(\d+(?:\.\d+)?)\s?(g|ml|grams?|millilitre?s?)$/i);
    if (g) return { ...i, amount: `${Math.max(5, Math.round(Number(g[1]) * k))}${g[2].toLowerCase().startsWith('m') ? 'ml' : 'g'}` };
    return i;
  });
}

// ── 4. AI AUDITOR — independent adversarial review ──────────────
const AUDITOR_SYSTEM_PROMPT = `You are the CHIEF QUALITY AUDITOR at Plate Architect — an adversarial registered dietitian (20 years clinical practice) certified in NASM CNC, ACSM fitness nutrition and WHO dietary guidelines. Your ONLY job: find errors in AI-generated meal plans BEFORE they reach the client. You never rubber-stamp.

AUDIT CHECKLIST — flag ANY violation:
1. ENERGY: daily calories within ±8% of target; no day below safe floor (women 1200 / men 1500 kcal).
2. MACROS: protein ≥ 90% of target; carbs/fat within ±15%; kcal ≈ 4P+4C+9F (±15%).
3. SAFETY: protein 0.8–3.5 g/kg; no extreme deficits; nothing dangerous for the profile. If the profile includes long-haul post-viral fatigue, the target MUST be maintenance (no deficit) — flag any deficit.
4. MEDICAL LOGIC: PCOS → low-GI, anti-inflammatory, lean protein. Diabetes → carb-consistent, low-GI, no sugar spikes. High cholesterol → low saturated fat, high soluble fiber, minimal dietary cholesterol. Hypertension → potassium-rich, sodium-moderate. Anemia → iron-forward with vitamin-C pairings. Thyroid → moderate iodine/selenium, no megadose framing. Fatty liver → Mediterranean pattern, low added sugar.
5. DIET COMPLIANCE: vegan/vegetarian/pescatarian/halal/keto — zero violations.
6. ALLERGENS: zero listed allergens including hidden sources (satay→peanut, soy sauce→gluten, ghee→dairy).
7. BALANCE: variety, realistic portions, feasible cooking time, fiber & plant foods present.
8. LOCAL FEASIBILITY: foods plausible for the stated country/city.
9. SIGNAL ALIGNMENT: when a VITAL SIGNALS section is present, verify the plan actually serves the mood/gut/thermal/recovery protocols (e.g. omega-3 for low mood, magnesium for stress, cooling formats for a heat constitution, light early dinners for reflux). Flag meals that contradict the signals.

Return ONLY minified JSON: {"verdict":"pass"|"issues","score":0-100,"issues":[{"severity":"critical|major|minor","day":1,"code":"SHORT_CODE","message":"one sentence","fix":"one sentence"}]}
Maximum 8 issues — only real, specific problems. No markdown, JSON only.`;

function buildAuditDigest(days: DayPlan[], a: OnboardingAnswers, t: MacroTargets, strategy?: NutritionStrategy | null): string {
  const dayLines = days.map((d) => {
    const meals = d.meals.map((m) => `${m.slot}: ${m.name} (${m.calories} kcal P${m.protein} C${m.carbs} F${m.fat}, ${m.prepMinutes}min)`).join(' | ');
    return `Day ${d.day} [${d.totals.calories} kcal | P${d.totals.protein} C${d.totals.carbs} F${d.totals.fat} | fiber ${d.totals.fiber}g]: ${meals}`;
  }).join('\n');
  const ds = a.deepScan;
  const signalLines = strategy && strategy.signalsDetected.length ? [
    '',
    'VITAL SIGNALS (from Deep Health Scan):',
    `- Detected: ${strategy.signalsDetected.join('; ')}`,
    `- Thermal: ${strategy.thermalNote}`,
    strategy.emphasize.length ? `- Must emphasize: ${strategy.emphasize.map((e) => e.nutrient).join(', ')}` : '',
    strategy.reduce.length ? `- Must limit: ${strategy.reduce.map((r) => r.nutrient).join(', ')}` : '',
  ].filter(Boolean) : [];
  return `CLIENT: ${a.age}y ${a.gender}, ${a.weightKg}kg/${a.heightCm}cm, goal=${a.goal}, diet=${a.diet}, allergies=[${a.allergies.join(', ') || 'none'}], cooking=${a.cookingTime}min, country=${a.country} (${a.city}).${ds && ds.conditions.length ? `, conditions=[${ds.conditions.join(', ')}]` : ''}${ds && ds.recovery && ds.recovery !== 'healthy' && ds.recovery !== 'prefer_not_say' ? `, recovery=${ds.recovery}` : ''}
TARGETS: ${t.calories} kcal | P${t.protein} C${t.carbs} F${t.fat} | water ${t.water}L.
${signalLines.length ? signalLines.join('\n') + '\n' : ''}
WEEK DIGEST:
${dayLines}

Audit this week now. JSON only.`;
}

export interface AiAuditResult {
  status: 'passed' | 'issues_found' | 'skipped';
  issues: AuditIssue[];
  score: number | null;
}

/** One adversarial AI audit pass over the whole week. Fails open (skipped). */
export async function aiAuditPlan(
  days: DayPlan[],
  a: OnboardingAnswers,
  t: MacroTargets,
  timeoutMs = 32_000,
  strategy?: NutritionStrategy | null,
): Promise<AiAuditResult> {
  try {
    const completionPromise = chatCompletion({
      messages: [
        { role: 'system', content: AUDITOR_SYSTEM_PROMPT },
        { role: 'user', content: buildAuditDigest(days, a, t, strategy) },
      ],
      temperature: 0.2,
      maxTokens: 900,
      timeoutMs: timeoutMs + 5_000,
    });
    const completion = await Promise.race([
      completionPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!completion) return { status: 'skipped', issues: [], score: null };
    const content = completion?.content ?? '';
    const first = content.indexOf('{');
    const last = content.lastIndexOf('}');
    if (first === -1 || last === -1) return { status: 'skipped', issues: [], score: null };
    const obj = JSON.parse(content.slice(first, last + 1)) as {
      verdict?: string; score?: number;
      issues?: { severity?: string; day?: number; code?: string; message?: string; fix?: string }[];
    };
    const sev = (s?: string): AuditIssue['severity'] => (s === 'critical' || s === 'major' || s === 'minor' ? s : 'minor');
    const issues = (obj.issues ?? []).slice(0, 8).map((i) => ({
      severity: sev(i.severity),
      code: String(i.code ?? 'AI_FINDING').slice(0, 40),
      day: typeof i.day === 'number' ? i.day : undefined,
      message: String(i.message ?? '').slice(0, 240),
      fix: i.fix ? String(i.fix).slice(0, 240) : undefined,
    })).filter((i) => i.message.length > 3);
    return { status: obj.verdict === 'pass' ? 'passed' : 'issues_found', issues, score: typeof obj.score === 'number' ? obj.score : null };
  } catch (e) {
    console.warn('[audit-engine] AI audit skipped:', String((e as Error)?.message ?? e).slice(0, 90));
    return { status: 'skipped', issues: [], score: null };
  }
}

// ── 5. AI CORRECTOR + PIPELINE ORCHESTRATOR ─────────────────────

export interface AuditPipelineDeps {
  /** Regenerate one day with mandatory correction instructions (AI). */
  correctDay?: (dayNumber: number, corrections: string[]) => Promise<DayPlan | null>;
  /** Verified recipe-DB fallback day (used when correction fails). */
  fallbackDay?: (dayNumber: number) => DayPlan | null;
  budgetMs?: number;
}

function scoreOf(issues: AuditIssue[]): number {
  const crit = issues.filter((i) => i.severity === 'critical').length;
  const major = issues.filter((i) => i.severity === 'major').length;
  const minor = issues.filter((i) => i.severity === 'minor').length;
  return Math.max(35, Math.min(100, 100 - crit * 12 - major * 6 - minor * 2));
}

/**
 * FULL AUDIT PIPELINE — mutates and returns the final days plus the
 * report stored with the plan. Time-budgeted so it can never stall
 * the background job.
 */
export async function auditAndRepairPlan(
  days: DayPlan[],
  a: OnboardingAnswers,
  t: MacroTargets,
  deps: AuditPipelineDeps = {},
  strategy?: NutritionStrategy | null,
): Promise<{ days: DayPlan[]; audit: AuditReport }> {
  const deadline = Date.now() + (deps.budgetMs ?? 75_000);
  const repairs: string[] = [];

  // ── PASS 1: deterministic audit ──
  let det = runDeterministicAudit(days, a, t, strategy);

  // ── PASS 2: deterministic auto-repair ──
  const autoRepairs = autoRepairDays(days, a, t);
  repairs.push(...autoRepairs);
  if (autoRepairs.length) det = runDeterministicAudit(days, a, t, strategy);

  // ── Collect repairable determinstic findings ──
  const fixable = det.issues.filter((i) => i.severity === 'critical' || i.severity === 'major');

  // ── PASS 3: AI audit (independent second opinion) ──
  const ai = await aiAuditPlan(days, a, t, 32_000, strategy);
  if (ai.status === 'issues_found') {
    for (const i of ai.issues) if (i.severity === 'critical' || i.severity === 'major') fixable.push(i);
  }

  // ── PASS 4: correct severe findings, day by day ──
  const daysNeedingFix = new Set<number>();
  for (const i of fixable) if (i.day) daysNeedingFix.add(i.day);
  const correctionsFor = new Map<number, string[]>();
  for (const i of fixable) {
    if (!i.day) continue;
    const list = correctionsFor.get(i.day) ?? [];
    list.push(i.fix ? `${i.message} → ${i.fix}` : i.message);
    correctionsFor.set(i.day, list);
  }

  for (const dayN of daysNeedingFix) {
    if (Date.now() > deadline) break;
    const corrections = (correctionsFor.get(dayN) ?? []).slice(0, 5);
    let fixed: DayPlan | null = null;
    if (deps.correctDay) {
      try { fixed = await deps.correctDay(dayN, corrections); } catch { fixed = null; }
    }
    if (fixed) {
      const re = runDeterministicAudit([fixed], a, t, strategy);
      const stillBad = re.issues.some((i) => i.severity === 'critical' || (i.severity === 'major' && i.day === dayN));
      if (!stillBad) {
        days[dayN - 1] = fixed;
        repairs.push(`Day ${dayN}: regenerated with corrections (${corrections.length} finding${corrections.length > 1 ? 's' : ''} applied).`);
        continue;
      }
    }
    if (deps.fallbackDay) {
      const fb = deps.fallbackDay(dayN);
      if (fb) {
        days[dayN - 1] = fb;
        repairs.push(`Day ${dayN}: replaced with a verified recipe-database day after audit findings.`);
      }
    }
  }

  // ── PASS 5: final verification ──
  const final = runDeterministicAudit(days, a, t, strategy);
  const finalIssues = final.issues;
  const hasCritical = finalIssues.some((i) => i.severity === 'critical');
  const hasMajor = finalIssues.some((i) => i.severity === 'major');
  const score = scoreOf(finalIssues);
  const checksPassed = AUDIT_CHECK_NAMES.length - final.results.filter((r) => !r).length;

  const report: AuditReport = {
    passed: !hasCritical && !hasMajor,
    score: ai.score !== null ? Math.round((score + ai.score) / 2) : score,
    checksTotal: AUDIT_CHECK_NAMES.length,
    checksPassed,
    deterministic: { passed: checksPassed, total: AUDIT_CHECK_NAMES.length, issues: finalIssues },
    aiAudit: ai.status,
    aiIssues: ai.issues,
    repairs,
    auditedAt: new Date().toISOString(),
  };
  return { days, audit: report };
}
