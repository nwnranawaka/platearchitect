// ─────────────────────────────────────────────────────────────
// SIGNAL INTERPRETATION ENGINE — the "Human Signal Graph".
// Converts the 8 Deep Health Scan answers (energy, mood, body
// heat, digestion, exposome, conditions, recovery, cravings)
// into a deterministic NutritionStrategy that every downstream
// layer consumes:
//
//   computeTargets()      ← target plan (maintenance override,
//                           low-GI trim, hydration bumps)
//   plan-builder          ← recipe tag boosts (cooling / iron /
//                           fiber / probiotic / fish …)
//   ai-engine prompts     ← compact "VITAL SIGNALS" block
//   audit-engine          ← signal-aware quality gates
//   Dashboard report      ← the "Vital Signals" panel
//
// Evidence posture: every rule is food-first and phrased as
// wellness support — never diagnosis or treatment. Sources
// baked into the design: SMILES trial (nutritional psychiatry),
// Hodges & Minich 2015 (phase-II liver biotransformation),
// Maki 2016 + protein-breakfast glycemia studies (energy),
// Rayman 2021 / Rust 2023 (vaccine & COVID recovery nutrition),
// BDA long-COVID guidance (no deficit dieting), TCM food
// energetics as a cultural framing hybridized with the modern
// thermic-effect and micronutrient literature.
// ─────────────────────────────────────────────────────────────
import {
  BodyHeat, ConditionSign, CravingPattern, DeepScanAnswers, DigestSign,
  EnergyPattern, ExposureSign, MacroTargets, MoodSign, NutritionStrategy,
  OnboardingAnswers, RecoveryStatus, SignalPriority, WeatherSnapshot,
} from './types';

// ── label maps (report-facing) ─────────────────────────────────
export const ENERGY_LABEL: Record<EnergyPattern, string> = {
  steady: 'Steady energy all day',
  morning_crash: 'Morning energy crash',
  afternoon_slump: 'Afternoon slump (2–4 pm)',
  evening_fatigue: 'Evening fatigue',
  all_day_fatigue: 'All-day fatigue',
};
export const MOOD_LABEL: Record<MoodSign, string> = {
  stressed: 'Stressed', anxious: 'Anxious', low_flat: 'Low / flat mood',
  irritable_hungry: 'Irritable when hungry', mood_swings: 'Mood swings',
  wired_nights: 'Tired but wired at night', positive_stable: 'Stable & positive',
};
export const BODYHEAT_LABEL: Record<BodyHeat, string> = {
  runs_hot: 'I run hot', runs_cold: 'I run cold', balanced: 'Thermally balanced', fluctuates: 'It fluctuates',
};
export const DIGEST_LABEL: Record<DigestSign, string> = {
  bloating: 'Bloating', irregular: 'Irregular digestion', sensitive_stomach: 'Sensitive stomach',
  heartburn: 'Heartburn / reflux', none: 'No digestive issues',
};
export const EXPOSURE_LABEL: Record<ExposureSign, string> = {
  alcohol_weekly: 'Alcohol weekly', smoker_vape: 'Smoker / vaper', late_screens: 'Late-night screens',
  processed_heavy: 'Heavy on processed foods', low_sun: 'Low sun exposure',
  city_pollution: 'Heavy city pollution', none_minimal: 'Minimal exposures',
};
export const CONDITION_LABEL: Record<ConditionSign, string> = {
  pcos: 'PCOS', diabetes: 'Diabetes / pre-diabetes', high_cholesterol: 'High cholesterol',
  high_bp: 'High blood pressure', thyroid: 'Thyroid condition', anemia: 'Iron deficiency / anemia',
  ibs_gerd: 'IBS / GERD', migraines: 'Migraines', fatty_liver: 'Fatty liver',
  kidney_disease: 'Kidney disease',
  none: 'None diagnosed', prefer_not_say: 'Prefer not to say',
};
export const RECOVERY_LABEL: Record<RecoveryStatus, string> = {
  healthy: 'Fully healthy, no recent illness',
  post_vaccine_week: 'Within a week of a vaccination',
  covid_recovering: 'Recovering from COVID / flu',
  long_haul: 'Long-haul fatigue after illness',
  prefer_not_say: 'Prefer not to say',
};
export const CRAVING_LABEL: Record<CravingPattern, string> = {
  sweets: 'Sweets', salty: 'Salty snacks', both: 'Both, afternoon-heavy', minimal: 'Minimal cravings',
};

// ── target plan (consumed by nasm.computeTargets) ──────────────
export type TargetSignal =
  | { kind: 'maintenance_override'; reason: string }     // long-haul: no deficit
  | { kind: 'carb_trim_pct'; pct: number; reason: string } // PCOS / diabetes: low-GI trim
  | { kind: 'fiber_floor'; grams: number; reason: string } // irregular / cholesterol
  | { kind: 'water_add_L'; liters: number; reason: string }; // alcohol / runs_hot / smoking

/** Deterministic target-level adjustments from the scan (single source of truth). */
export function signalTargetPlan(
  deep: DeepScanAnswers | null | undefined,
  extraConditions?: readonly string[] | null,
): TargetSignal[] {
  const out: TargetSignal[] = [];
  // Conditions are asked in the main flow now (top level) as well as
  // the Deep Scan — merge both so neither path is silently ignored.
  const c = [...new Set([...(deep?.conditions ?? []), ...((extraConditions ?? []) as ConditionSign[])])];
  if (deep?.recovery === 'long_haul')
    out.push({ kind: 'maintenance_override', reason: 'Recovery overrides deficit — energy set to maintenance until energy stabilizes.' });
  // One combined 10% trim even when PCOS and diabetes co-occur —
  // stacking two trims (~19%) is restriction nobody prescribed.
  if (c.includes('pcos') && c.includes('diabetes'))
    out.push({ kind: 'carb_trim_pct', pct: 10, reason: 'PCOS + blood-sugar management: carbohydrate trimmed 10% once, shifted low-GI, fiber-first meal order.' });
  else if (c.includes('pcos'))
    out.push({ kind: 'carb_trim_pct', pct: 10, reason: 'PCOS: carbohydrate trimmed 10% and shifted low-GI for insulin sensitivity.' });
  else if (c.includes('diabetes'))
    out.push({ kind: 'carb_trim_pct', pct: 10, reason: 'Blood-sugar management: carbs trimmed 10%, fiber-first meal order.' });
  if (c.includes('ibs_gerd') || (deep?.digestion ?? []).includes('irregular'))
    out.push({ kind: 'fiber_floor', grams: 28, reason: 'Gut regularity: daily fiber floor raised to 28 g with a gradual ramp.' });
  if (c.includes('high_cholesterol'))
    out.push({ kind: 'fiber_floor', grams: 30, reason: 'Cholesterol: 30 g fiber floor with soluble-fiber anchors (oats, legumes).' });
  let water = 0;
  if ((deep?.exposome ?? []).includes('alcohol_weekly')) water += 0.3;
  if ((deep?.exposome ?? []).includes('smoker_vape')) water += 0.2;
  if (deep?.bodyHeat === 'runs_hot') water += 0.3;
  if (water > 0) out.push({ kind: 'water_add_L', liters: Math.round(water * 10) / 10, reason: 'Hydration load raised for heat, alcohol and/or smoking exposure.' });
  return out;
}

// ── recipe tag boosts (consumed by plan-builder) ───────────────
export function strategyTagBoosts(s: NutritionStrategy, weather: WeatherSnapshot | null): Record<string, number> {
  const boosts: Record<string, number> = {};
  const add = (tag: string, n: number) => { boosts[tag] = (boosts[tag] ?? 0) + n; };
  if (s.thermalScore >= 2) add('cooling', 3); else if (s.thermalScore >= 1) add('cooling', 1.5);
  if (s.thermalScore <= -2) add('warming', 3); else if (s.thermalScore <= -1) add('warming', 1.5);
  if (s.thermalScore >= 2) add('spicy', -2.5); // heat-on-heat: cap the burn
  for (const e of s.emphasize) {
    const n = e.nutrient.toLowerCase();
    if (n.includes('omega-3') || n.includes('iron')) add('fish', 2);
    if (n.includes('iron')) add('iron_rich', 3);
    if (n.includes('fiber')) add('high_fiber', 3);
    if (n.includes('magnesium') || n.includes('b vitamin')) add('high_fiber', 1.5);
    if (n.includes('antioxidant') || n.includes('vitamin c')) add('antioxidants', 2.5);
    if (n.includes('zinc') || n.includes('protein')) add('high_protein', 2);
  }
  for (const p of s.protocols.gut) if (p.toLowerCase().includes('ferment')) add('probiotic', 2.5);
  for (const p of s.protocols.detox) if (p.toLowerCase().includes('crucifer')) add('high_fiber', 1.5);
  if (weather?.band === 'hot' && s.thermalScore >= 1) add('cooling', 1.5);
  return boosts;
}

// ── the engine ─────────────────────────────────────────────────
export function buildNutritionStrategy(
  deep: DeepScanAnswers | null | undefined,
  a: OnboardingAnswers,
  weather: WeatherSnapshot | null,
): NutritionStrategy {
  const signals: string[] = [];
  const emphasize: SignalPriority[] = [];
  const reduce: SignalPriority[] = [];
  const timing: string[] = [];
  const mood: string[] = [];
  const gut: string[] = [];
  const detox: string[] = [];
  const recoveryP: string[] = [];
  const redFlags: string[] = [];

  const d: DeepScanAnswers = deep ?? {
    energyPattern: null, mood: [], bodyHeat: null, digestion: [],
    exposome: [], conditions: [], recovery: null, cravings: null,
  };
  const cond = [...new Set([...d.conditions, ...(a.conditions ?? [])])].filter((x) => x !== 'none' && x !== 'prefer_not_say');
  const expo = d.exposome.filter((x) => x !== 'none_minimal');
  const dig = d.digestion.filter((x) => x !== 'none');

  // ── 1. ENERGY — blood-sugar kinetics ──
  if (d.energyPattern) {
    signals.push(ENERGY_LABEL[d.energyPattern]);
    if (d.energyPattern === 'afternoon_slump' || d.energyPattern === 'morning_crash' || d.energyPattern === 'all_day_fatigue') {
      emphasize.push({
        nutrient: 'Protein + viscous fiber at breakfast',
        why: 'High-protein breakfasts blunt post-meal glucose for the whole day and prevent the reactive-hypoglycemia crash.',
        foods: ['eggs', 'Greek yogurt', 'dal / lentils', 'oats'],
      });
      timing.push('Breakfast within 90 min of waking, 25–35 g protein + fiber — never naked carbs.');
      timing.push('Lunch is the fat-loss-and-focus meal: protein-first, whole-grain carbs, no sugary drinks.');
    }
    if (d.energyPattern === 'afternoon_slump') timing.push('Plan the largest carb portion at lunch, not dinner; keep the snack protein-fat anchored.');
    if (d.energyPattern === 'all_day_fatigue') {
      emphasize.push({
        nutrient: 'Iron + vitamin C pairing',
        why: 'Fatigue is the #1 low-iron symptom; vitamin-C pairing can multiply non-heme iron absorption.',
        foods: ['lentils', 'red meat (2×/wk)', 'spinach + lemon', 'pumpkin seeds'],
      });
      reduce.push({ nutrient: 'Tea & coffee with meals', why: 'Tannins block iron absorption — keep them 60 min away from meals.', foods: [] });
    }
    if (d.energyPattern === 'evening_fatigue') emphasize.push({ nutrient: 'Magnesium (dinner)', why: 'Supports evening energy regulation and next-morning freshness.', foods: ['pumpkin seeds', 'leafy greens', 'beans'] });
    if (d.energyPattern === 'steady') timing.push('Energy is stable — we keep meals evenly spaced to hold your baseline.');
  }

  // ── 2. MOOD — gut–brain axis (SMILES / nutritional psychiatry) ──
  const moodSet = new Set(d.mood);
  if (d.mood.length && !moodSet.has('positive_stable')) {
    signals.push(`Mood: ${d.mood.map((m) => MOOD_LABEL[m]).join(', ')}`);
    mood.push('Mediterranean-style pattern as the base — the only diet class with randomized-trial mood evidence (SMILES).');
    mood.push('Ultra-processed foods minimized — high intake is associated with up to 53% higher psychological-symptom risk.');
    if (moodSet.has('low_flat') || moodSet.has('mood_swings')) {
      emphasize.push({
        nutrient: 'Omega-3 (EPA/DHA)',
        why: 'The most-studied mood-support nutrient; fatty fish 2–3×/week is the food-first route.',
        foods: ['sardines', 'salmon', 'mackerel', 'walnuts'],
      });
    }
    if (moodSet.has('stressed') || moodSet.has('anxious') || moodSet.has('wired_nights')) {
      emphasize.push({
        nutrient: 'Magnesium + vitamin B6',
        why: 'Magnesium supports the stress response; B6 is a cofactor for serotonin and GABA synthesis.',
        foods: ['pumpkin seeds', 'dark leafy greens', 'chickpeas', 'bananas'],
      });
      reduce.push({ nutrient: 'Caffeine after 2 pm', why: 'Half-life ~6 h — afternoon caffeine amplifies evening wired-but-tired states.', foods: [] });
      mood.push('Tired-but-wired nights: carbs at dinner lean starchy-vegetable and magnesium-rich, not sugary.');
    }
    if (moodSet.has('irritable_hungry') || moodSet.has('mood_swings')) {
      mood.push('Blood-sugar stability is your mood protocol: protein at every meal, no skipped meals, paired carbs.');
      timing.push('Never skip meals — hanger is preventable with a 15–20 g protein anchor each eating occasion.');
    }
    if (moodSet.has('anxious') || moodSet.has('low_flat')) mood.push('Gut-brain axis: a daily fermented-food serving feeds the microbiome-mood loop.');
  }

  // ── 3. BODY HEAT × WEATHER — thermal fusion ──
  let thermal = 0;
  const thermalBits: string[] = [];
  if (d.bodyHeat === 'runs_hot') { thermal += 2; thermalBits.push('you report running hot'); }
  else if (d.bodyHeat === 'runs_cold') { thermal -= 2; thermalBits.push('you report running cold'); }
  else if (d.bodyHeat === 'fluctuates') { thermalBits.push('your temperature fluctuates'); }
  if (weather) {
    if (weather.band === 'hot') { thermal += 1.5; thermalBits.push(`${weather.temperature}°C outdoors`); }
    else if (weather.band === 'cold' || weather.band === 'freezing') { thermal -= 1.5; thermalBits.push(`${weather.temperature}°C outdoors`); }
  }
  thermal = Math.max(-3, Math.min(3, thermal));
  if (thermal >= 1.5) {
    emphasize.push({
      nutrient: 'Cooling & hydrating foods',
      why: thermalBits.length ? `Heat stack detected (${thermalBits.join(' + ')}) — hydration load and cooling dishes are prioritized.` : 'Cooling-forward pattern requested.',
      foods: ['cucumber', 'watermelon', 'coconut water', 'mung beans', 'mint', 'yogurt'],
    });
    reduce.push({ nutrient: 'Very spicy / deep-fried', why: 'Heat-on-heat: capsaicin raises perceived warmth and post-meal thermic load.', foods: [] });
  } else if (thermal <= -1.5) {
    emphasize.push({
      nutrient: 'Warming foods & thermic spices',
      why: thermalBits.length ? `Cold stack detected (${thermalBits.join(' + ')}) — warming dishes, ginger and slow-cooked stews prioritized.` : 'Warming-forward pattern requested.',
      foods: ['ginger', 'turmeric + black pepper', 'cinnamon', 'soups & stews'],
    });
    if (d.bodyHeat === 'runs_cold') {
      emphasize.push({
        nutrient: 'Iron + B12 + iodine/selenium',
        why: 'Cold hands/feet often track iron status and thyroid-supporting minerals — food-first support.',
        foods: ['red meat', 'fish', 'eggs', 'seaweed / brazil nuts (1–2)'],
      });
    }
  } else if (d.bodyHeat && d.bodyHeat !== 'balanced') {
    if (thermalBits.length) signals.push(`Thermal: ${BODYHEAT_LABEL[d.bodyHeat]}`);
  }
  if (d.bodyHeat && d.bodyHeat !== 'balanced') signals.push(`Body heat: ${BODYHEAT_LABEL[d.bodyHeat]}`);

  // ── 4. DIGESTION — gut protocol ──
  if (dig.length) {
    signals.push(`Digestion: ${dig.map((x) => DIGEST_LABEL[x]).join(', ')}`);
    if (dig.includes('bloating')) {
      gut.push('Bloat protocol: favor cooked over raw vegetables, smaller and slower meals, fennel/ginger/peppermint, limit carbonated drinks.');
      reduce.push({ nutrient: 'Sugar alcohols & fizzy drinks', why: 'Common hidden bloat drivers — sweetener and soda scan applied to your plan.', foods: [] });
    }
    if (dig.includes('irregular')) gut.push('Regularity protocol: fiber ramped toward 28–30 g/day with water — never a sudden jump; kiwi/prunes as gentle anchors.');
    if (dig.includes('heartburn')) {
      gut.push('Reflux protocol: dinner lighter and ≥3 h before bed, lower-fat evening meals, spicy/coffee load front-loaded to earlier in the day.');
      timing.push('Kitchen closes 3 hours before sleep — the reflux window rule.');
    }
    if (dig.includes('sensitive_stomach')) gut.push('Gentle-cooking protocol: steamed/stewed textures, small fermented-food doses, raw alliums and extremes of spice limited.');
  }

  // ── 5. EXPOSOME — real-world load (Hodges 2015 biotransformation) ──
  if (expo.length) {
    signals.push(`Exposome: ${expo.map((x) => EXPOSURE_LABEL[x]).join(', ')}`);
    if (expo.includes('alcohol_weekly')) {
      detox.push('Alcohol support: B-vitamin density (B1/B9/B12) and cruciferous vegetables — the best-evidenced liver phase-II support foods.');
      reduce.push({ nutrient: 'Alcohol load', why: 'Your plan schedules alcohol-free days and pairs drinking days with extra water and B-vitamin meals.', foods: [] });
    }
    if (expo.includes('smoker_vape')) {
      emphasize.push({ nutrient: 'Vitamin C (+35 mg/day) & carotenoids', why: 'Smoking raises vitamin C needs by ~35 mg/day; smokers should get carotenoids from food, not supplements.', foods: ['citrus', 'papaya', 'bell peppers', 'carrots'] });
      redFlags.push('Smoking cessation is the single highest-impact health step — nutrition supports but never offsets it.');
    }
    if (expo.includes('late_screens')) mood.push('Late-night screens: dinner finishes light; magnesium-rich evening snack supports wind-down.');
    if (expo.includes('processed_heavy')) {
      emphasize.push({ nutrient: 'Potassium + magnesium + fiber', why: 'Whole-food swap protocol: processed staples are replaced by local whole-food equivalents week by week.', foods: ['sweet potato', 'beans', 'fruit', 'nuts'] });
      detox.push('Processed-food swap ladder: each week replaces one processed staple with a local whole-food version.');
    }
    if (expo.includes('low_sun')) emphasize.push({ nutrient: 'Vitamin D (food-first)', why: 'Low sun exposure — fatty fish, egg yolk and fortified foods carry your vitamin-D load.', foods: ['fatty fish', 'egg yolk', 'fortified milk'] });
    if (expo.includes('city_pollution')) detox.push('Pollution load: vitamin C/E/carotenoid-rich produce daily — antioxidant coverage against particulate exposure.');
  }

  // ── 6. CONDITIONS — evidence-framed pattern shifts ──
  if (cond.length) {
    signals.push(`Conditions: ${cond.map((x) => CONDITION_LABEL[x]).join(', ')}`);
    if (cond.includes('pcos')) { mood.push('PCOS: low-GI carbohydrate placement + anti-inflammatory fat profile + lean-protein anchoring.'); reduce.push({ nutrient: 'High-GI refined carbs', why: 'Insulin management is the PCOS lever — refined carbs and sugary drinks are the first cuts.', foods: [] }); }
    if (cond.includes('diabetes')) { gut.push('Glucose protocol: fiber-first eating order (vegetables → protein → carbs), carb-consistent spacing across days.'); redFlags.push('With diabetes, review any major diet change with your doctor — especially if medication doses may need adjustment.'); }
    if (cond.includes('high_cholesterol')) { detox.push('Cholesterol protocol: soluble-fiber anchors (oats, legumes, okra) + unsaturated fats replace saturated; dietary cholesterol moderated.'); reduce.push({ nutrient: 'Saturated fat (cap 5–6% of calories) & processed meat', why: 'Primary dietary levers for LDL — swapped for fish, olive-type oils, nuts and legumes.', foods: [] }); }
    if (cond.includes('high_bp')) { detox.push('DASH-style pattern: potassium-rich produce (banana, sweet potato, greens), sodium capped at ≤1500 mg/day, magnesium and calcium food sources daily.'); reduce.push({ nutrient: 'Sodium (cap ≤1500 mg/day, hidden sources)', why: 'Breads, sauces and processed meats carry most dietary sodium — the scan targets the hidden 70%.', foods: [] }); }
    if (cond.includes('thyroid')) { emphasize.push({ nutrient: 'Selenium + iodine (gentle doses)', why: 'Thyroid hormone synthesis depends on both — brazil nuts (1–2), fish, eggs and iodized salt cover food-first.', foods: ['brazil nuts (1–2/day)', 'fish', 'eggs', 'iodized salt'] }); redFlags.push('Thyroid conditions: keep iodine moderate, not megadose — and keep your endocrinologist in the loop.'); }
    if (cond.includes('anemia')) { emphasize.push({ nutrient: 'Iron (heme + non-heme) with vitamin C', why: 'Anemia: iron-forward menu with absorption pairings; tea/coffee kept away from meals.', foods: ['red meat', 'lentils', 'spinach + lemon', 'pumpkin seeds'] }); }
    if (cond.includes('ibs_gerd')) gut.push('IBS-aware: gentle fiber ramp, regular meal rhythm, common trigger stack (carbonated, very spicy, very fatty) softened — a full low-FODMAP exclusion needs a dietitian, not an app.');
    if (cond.includes('migraines')) { gut.push('Migraine-aware: rock-steady blood sugar, strict hydration, magnesium-forward meals; your trigger diary beats any list.'); timing.push('No long gaps without food — 4 h max between meals on migraine-prone days.'); }
    if (cond.includes('fatty_liver')) { detox.push('Fatty-liver protocol: Mediterranean pattern, added-sugar and fructose drinks removed, coffee ok, gradual fat loss (never crash).'); }
    if (cond.includes('kidney_disease')) {
      detox.push('Kidney-aware defaults only: sodium moderated, potassium-loaded supplements avoided, hydration steady — no protein megadosing.');
      redFlags.push('Kidney disease requires a physician- and dietitian-managed nutrition plan (protein, potassium and phosphorus limits are individual). Plate Architect deliberately holds your plan at maintenance with moderate protein — it does NOT provide a renal-therapy diet. Please work with your care team.');
    }
  }

  // ── 7. RECOVERY & IMMUNITY (incl. COVID vaccination window) ──
  if (d.recovery && d.recovery !== 'healthy' && d.recovery !== 'prefer_not_say') {
    signals.push(`Recovery: ${RECOVERY_LABEL[d.recovery]}`);
    if (d.recovery === 'post_vaccine_week') {
      recoveryP.push('Vaccine-week support: hydration front-loaded, anti-inflammatory produce daily (berries, leafy greens, nuts), adequate protein for the immune response.');
      recoveryP.push('Minerals tied to vaccine response — selenium, zinc and vitamin D — covered via fish, eggs, seeds and legumes (Rayman 2021).');
      timing.push('72 h alcohol-lite window after vaccination — immune work gets the energy.');
    } else if (d.recovery === 'covid_recovering') {
      recoveryP.push('Post-viral recovery: energy-dense small meals if appetite is low; 1.2–1.6 g/kg protein to protect muscle and immune tissue (BDA guidance).');
      recoveryP.push('Zinc + vitamin C density: meat, seeds, legumes and local fruit; honey-ginger-soothing formats where culturally natural.');
      recoveryP.push('Hydration + electrolytes — fever and recovery both raise fluid needs.');
    } else if (d.recovery === 'long_haul') {
      recoveryP.push('Long-haul protocol: energy held at MAINTENANCE — no deficit until your energy stabilizes (deficits reliably worsen post-viral fatigue).');
      recoveryP.push('Mediterranean anti-inflammatory base + antioxidant density; iron-rich meals for fatigue support.');
      redFlags.push('Long-haul fatigue deserves medical partnership — nutrition is support, not treatment.');
    }
  } else if (d.recovery === 'healthy') {
    signals.push(RECOVERY_LABEL.healthy);
  }

  // ── 8. CRAVINGS — blunting architecture ──
  if (d.cravings && d.cravings !== 'minimal') {
    signals.push(`Cravings: ${CRAVING_LABEL[d.cravings]}`);
    if (d.cravings === 'sweets' || d.cravings === 'both') {
      timing.push('Sweet-craving blunting: 25–30 g protein at breakfast + fruit-as-dessert slots — willpower is not the strategy, structure is.');
      emphasize.push({ nutrient: 'Magnesium (check-the-box)', why: 'Chocolate cravings often spike alongside low magnesium — seeds, greens and beans cover it.', foods: ['pumpkin seeds', 'dark chocolate (85%)', 'greens'] });
    }
    if (d.cravings === 'salty' || d.cravings === 'both') {
      timing.push('Salty-craving swap: umami depth (tomato, mushroom, fermented) + potassium-rich produce instead of sodium hit.');
    }
  }

  // ── coach summary ──
  const top = emphasize.slice(0, 3).map((e) => e.nutrient).join(', ');
  const coachSummary = [
    signals.length
      ? `Deep Scan detected ${signals.length} living signals: ${signals.slice(0, 4).join(' · ')}. `
      : 'Deep Scan completed — no limiting signals flagged, so your plan optimizes for your core goal. ',
    top ? `Your architecture prioritizes ${top}. ` : '',
    `Every priority below is food-first, built from your local markets, and audited before it reaches you.`,
  ].join('');

  return {
    signalsDetected: signals,
    emphasize: emphasize.slice(0, 6),
    reduce: reduce.slice(0, 4),
    mealTiming: timing.slice(0, 6),
    thermalScore: Math.round(thermal),
    thermalNote: thermalBits.length
      ? `Body heat × live weather fused → thermal score ${thermal > 0 ? '+' : ''}${thermal} (${thermal > 0 ? 'cooling' : thermal < 0 ? 'warming' : 'balanced'} strategy).`
      : 'No thermal signal — balanced strategy.',
    protocols: { mood: mood.slice(0, 5), gut: gut.slice(0, 5), detox: detox.slice(0, 5), recovery: recoveryP.slice(0, 4) },
    targetAdjust: [],
    redFlags: redFlags.slice(0, 4),
    coachSummary,
  };
}

// ── AI prompt block — compact, token-budgeted ──────────────────
export function strategyPromptBlock(s: NutritionStrategy | null | undefined): string[] {
  if (!s || !s.signalsDetected.length) return [];
  const lines: string[] = ['', 'VITAL SIGNALS ANALYSIS (Deep Health Scan) — integrate into every meal choice:'];
  if (s.signalsDetected.length) lines.push(`Detected signals: ${s.signalsDetected.join('; ')}.`);
  if (s.emphasize.length) {
    lines.push('PRIORITIZE these nutrients/foods across the week:');
    for (const e of s.emphasize.slice(0, 4)) lines.push(`- ${e.nutrient}: ${e.foods.slice(0, 3).join(', ') || 'food-first sources'}`);
  }
  if (s.reduce.length) lines.push(`LIMIT: ${s.reduce.map((r) => r.nutrient).join(' | ')}.`);
  if (s.mealTiming.length) lines.push('TIMING RULES:', ...s.mealTiming.slice(0, 3).map((t) => `- ${t}`));
  if (s.thermalScore !== 0) lines.push(`THERMAL: ${s.thermalNote} Meals must respect this temperature direction.`);
  for (const [k, arr] of [['MOOD', s.protocols.mood], ['GUT', s.protocols.gut], ['DETOX', s.protocols.detox], ['RECOVERY', s.protocols.recovery]] as const) {
    if (arr.length) lines.push(`${k} PROTOCOL: ${arr.slice(0, 2).join(' ')}`);
  }
  if (s.redFlags.length) lines.push('SAFETY NOTES (respect in meal design, never mention as diagnosis):', ...s.redFlags.slice(0, 2).map((r) => `- ${r}`));
  return lines;
}

/** Water target adjustment (called from computeTargets). */
export function applyWaterAdjustment(water: number, deep: DeepScanAnswers | null | undefined): number {
  return Math.round((water + signalTargetPlan(deep).reduce((acc, s) => (s.kind === 'water_add_L' ? acc + s.liters : acc), 0)) * 10) / 10;
}
