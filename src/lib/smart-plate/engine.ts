// ═══════════════════════════════════════════════════════════════
// SMART PLATE — deterministic portion optimizer.
//
// BOUNDARY RULE (docs/v3/08-smart-plate-spec.md): the LLM may parse
// free text into component IDs (ADR-0003 selector pattern); ALL
// arithmetic lives here. Pure function, zero randomness, zero I/O,
// zero Date.now — identical inputs always produce identical output.
//
// Objective: minimize weighted deviation of the plate from the
// person's SLOT energy/protein targets while staying inside each
// component's realistic portion bounds and honoring hard
// constraints (allergens, diet). Greedy bounded projection with
// household-measure rounding — deterministic and reproducible.
// ═══════════════════════════════════════════════════════════════
import {
  FOODS_BY_ID, kcalOf, variantMacros, SMART_PLATE_ENGINE_VERSION,
  type PlateFood, type FoodMacros,
} from './foods.ts';

export type PlateSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** Slot energy share — mirrors plan-builder SLOT_SHARE. */
export const SLOT_SHARE: Record<PlateSlot, number> = {
  breakfast: 0.25, lunch: 0.30, dinner: 0.30, snack: 0.15,
};

export interface PlateComponentInput {
  foodId: string;
  /** starting grams (user's rough intent); defaults to typicalG */
  grams?: number | null;
  variantId?: string | null;
}

export interface PlateConstraints {
  allergies: string[];
  diet: string; // 'omnivore' | 'vegetarian' | 'vegan' | 'pescatarian' | 'halal' | 'keto'
  /** keep this component's grams untouched where feasible */
  lockFoodIds?: string[];
}

export interface PlateTargets {
  calories: number; protein: number; carbs: number; fat: number; fiber: number;
}

export interface PortionedComponent {
  foodId: string;
  nameEn: string; nameSi: string; emoji: string;
  grams: number;
  variantId: string | null;
  variantLabelEn: string | null;
  variantLabelSi: string | null;
  household: { qty: number; unitEn: string; unitSi: string };
  macros: FoodMacros;
  kcal: number;
  reason: string;
  reasonSi: string;
  sourceTier: string;
}

export type PlateVerdict = 'fits' | 'adjust' | 'review';

export interface PlateResult {
  engineVersion: string;
  ok: true;
  slot: PlateSlot;
  verdict: PlateVerdict;
  verdictLabelEn: string;
  verdictLabelSi: string;
  components: PortionedComponent[];
  totals: { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
  slotTarget: { kcal: number; protein: number; fiber: number };
  deltas: { kcalPct: number; proteinPct: number };
  macroEnergyGapPct: number;
  assumptions: string[];
  warnings: string[];
  confidence: 'high' | 'medium' | 'estimate';
}

export interface PlateRejection {
  ok: false;
  reasons: string[];
}

const HOUSEHOLD_STEP = 15; // g granularity for curry/staple rounding (≈ half ladle)

function clampG(v: number, f: PlateFood): number {
  return Math.min(f.maxG, Math.max(f.minG, v));
}

function roundHousehold(g: number): number {
  return Math.max(HOUSEHOLD_STEP, Math.round(g / HOUSEHOLD_STEP) * HOUSEHOLD_STEP);
}

function bestUnit(f: PlateFood, grams: number): { qty: number; unitEn: string; unitSi: string } {
  // prefer the COARSEST unit whose quantity stays readable (≥ 0.75 of it) —
  // "1 ladle" beats "7 tablespoons" for the same 105 g of curry
  const sorted = [...f.units].sort((a, b) => b.grams - a.grams);
  const pick = sorted.find((u) => grams / u.grams >= 0.75) ?? sorted[sorted.length - 1];
  const q = grams / pick.grams;
  return { qty: Math.round(q * 10) / 10, unitEn: pick.en, unitSi: pick.si };
}

function scaleMacros(m: FoodMacros, grams: number) {
  const k = grams / 100;
  return {
    protein: m.protein * k, carbs: m.carbs * k, fat: m.fat * k, fiber: m.fiber * k,
  };
}

/** Adjustments priority for scaling toward the energy/protein target. */
const GROW_PRIORITY: Record<string, number> = {
  protein_main: 0, pulse_curry: 1, staple: 2, veg_curry: 3, leafy_side: 4, sambol: 5, extra: 6,
};

export function slotTargetsFor(t: PlateTargets, slot: PlateSlot): { kcal: number; protein: number; fiber: number } {
  const s = SLOT_SHARE[slot];
  return {
    kcal: Math.round(t.calories * s),
    protein: Math.round(t.protein * s),
    fiber: Math.round(t.fiber * s),
  };
}

export function calculatePlate(args: {
  slot: PlateSlot;
  components: PlateComponentInput[];
  targets: PlateTargets;
  constraints: PlateConstraints;
}): PlateResult | PlateRejection {
  const { slot, targets, constraints } = args;
  const reasons: string[] = [];

  // ── hard validation ──
  const seen = new Set<string>();
  const clean: PlateComponentInput[] = [];
  for (const c of args.components ?? []) {
    if (!c || typeof c.foodId !== 'string') { reasons.push('Invalid component entry.'); continue; }
    const f = FOODS_BY_ID[c.foodId];
    if (!f) { reasons.push(`Unknown food "${c.foodId}".`); continue; }
    if (seen.has(c.foodId)) { reasons.push(`"${f.nameEn}" appears twice — duplicates removed.`); continue; }
    seen.add(c.foodId);
    const g = Number(c.grams);
    const grams = Number.isFinite(g) && g > 0 ? Math.min(1200, g) : null; // NaN/neg/zero guard
    clean.push({ foodId: c.foodId, grams, variantId: c.variantId ?? null });
  }
  if (!clean.length) return { ok: false, reasons: [...reasons, 'No recognized foods on the plate.'] };

  // ── hard constraints: allergens & diet ──
  for (const c of clean) {
    const f = FOODS_BY_ID[c.foodId];
    const hit = (f.allergens ?? []).find((a) => constraints.allergies.includes(a));
    if (hit) reasons.push(`${f.nameEn} contains ${hit} — flagged in your allergy list.`);
    if (f.excludedDiets?.includes(constraints.diet))
      reasons.push(`${f.nameEn} does not fit a ${constraints.diet} diet.`);
  }
  const blocking = reasons.filter((r) => r.includes('allergy list') || r.includes('diet.'));
  if (blocking.length) return { ok: false, reasons: blocking };

  // ── seed portions ──
  const locks = new Set(constraints.lockFoodIds ?? []);
  const state = clean.map((c) => {
    const f = FOODS_BY_ID[c.foodId];
    const variantId = c.variantId ?? null;
    return {
      f, variantId,
      macros100: variantMacros(f, variantId),
      grams: clampG(roundHousehold(c.grams ?? f.typicalG), f),
      locked: locks.has(c.foodId),
    };
  });

  const st = slotTargetsFor(targets, slot);
  const totals = () => {
    let kcal = 0, protein = 0, carbs = 0, fat = 0, fiber = 0;
    for (const s of state) {
      const m = scaleMacros(s.macros100, s.grams);
      kcal += kcalOf({ protein: m.protein, carbs: m.carbs, fat: m.fat, fiber: m.fiber });
      protein += m.protein; carbs += m.carbs; fat += m.fat; fiber += m.fiber;
    }
    return { kcal, protein, carbs, fat, fiber };
  };
  const step = () => Math.max(HOUSEHOLD_STEP, roundHousehold(st.kcal * 0.06));

  // ── protein first: scale the DENSEST protein sources toward the protein
  //    target — but never spend more than ~15% of the slot's energy budget
  //    chasing protein (that used to balloon low-density dhal and crush the
  //    staple to its floor; density-weighting keeps plates realistic) ──
  for (let iter = 0; iter < 24; iter++) {
    const t = totals();
    const gap = st.protein - t.protein;
    if (Math.abs(gap) < Math.max(2, st.protein * 0.06)) break;
    if (gap > 0 && t.kcal >= st.kcal * 1.15) break; // energy ceiling reached
    const pool = state
      .filter((s) => ['protein_main', 'pulse_curry'].includes(s.f.category) && !s.locked && s.macros100.protein > 0);
    if (!pool.length) break;
    const bestDensity = Math.max(...pool.map((s) => s.macros100.protein));
    const movers = pool
      .filter((s) => s.macros100.protein >= bestDensity * 0.6)
      .sort((a, b) => b.macros100.protein - a.macros100.protein);
    const per = gap / movers.length;
    for (const m of movers) {
      const deltaG = (per / m.macros100.protein) * 100;
      m.grams = clampG(roundHousehold(m.grams + deltaG), m.f);
    }
  }

  // ── energy: grow/shrink staple → veg within bounds ──
  for (let iter = 0; iter < 24; iter++) {
    const t = totals();
    const gap = st.kcal - t.kcal;
    if (Math.abs(gap) <= st.kcal * 0.08) break;
    const order = gap > 0
      ? ['staple', 'protein_main', 'veg_curry', 'pulse_curry']
      : ['sambol', 'extra', 'staple', 'veg_curry', 'pulse_curry', 'protein_main'];
    const cat = order.find((c) => state.some((s) => s.f.category === c && !s.locked
      && (gap > 0 ? s.grams < s.f.maxG : s.grams > s.f.minG)));
    if (!cat) break;
    const movers = state.filter((s) => s.f.category === cat && !s.locked);
    const dir = Math.sign(gap);
    for (const m of movers) {
      const before = m.grams;
      m.grams = clampG(roundHousehold(m.grams + dir * step()), m.f);
      if (m.grams === before) continue;
    }
  }

  // ── fiber floor nudge: +veg/leafy if the slot fiber target is far off ──
  {
    const t = totals();
    if (t.fiber < st.fiber * 0.6) {
      const veg = state.filter((s) => ['veg_curry', 'leafy_side', 'pulse_curry'].includes(s.f.category) && !s.locked);
      for (const v of veg) v.grams = clampG(roundHousehold(v.grams * 1.25), v.f);
    }
  }

  const final = totals();
  const kcalPct = st.kcal ? Math.round(((final.kcal - st.kcal) / st.kcal) * 100) : 0;
  const proteinPct = st.protein ? Math.round(((final.protein - st.protein) / st.protein) * 100) : 0;
  const macroEnergyGapPct = final.kcal > 0
    ? Math.round((Math.abs(4 * final.protein + 4 * final.carbs + 9 * final.fat - final.kcal) / final.kcal) * 1000) / 10
    : 0;

  const verdict: PlateVerdict =
    Math.abs(kcalPct) <= 10 && proteinPct >= -15 ? 'fits'
    : Math.abs(kcalPct) <= 25 && proteinPct >= -30 ? 'adjust'
    : 'review';

  const assumptions: string[] = [];
  const warnings: string[] = [];
  const tiers = new Set(state.map((s) => s.f.source.tier));
  const confidence: PlateResult['confidence'] =
    tiers.has('T3-curation') ? 'estimate' : tiers.has('T2-usda') ? 'medium' : 'high';

  for (const s of state) {
    if (s.f.source.tier === 'T3-curation')
      assumptions.push(`${s.f.nameEn}: curated estimate (±20%) — verify against your home recipe where possible.`);
    if (s.variantId) {
      const v = s.f.variants?.find((x) => x.id === s.variantId);
      if (v) assumptions.push(`${s.f.nameEn}: prepared as "${v.en}" — fat adjusted accordingly.`);
    }
  }
  if (state.some((s) => s.f.category === 'veg_curry' || s.f.category === 'leafy_side'))
    assumptions.push('Curry values include their gravy (edible cooked weight, spoon-drained).');
  else
    warnings.push('No vegetable on the plate — add a curry or mallung for fiber and micronutrients.');
  if (!state.some((s) => ['protein_main', 'pulse_curry'].includes(s.f.category)))
    warnings.push('No protein anchor on this plate — add fish, egg, chicken, soya or a pulse curry.');
  if (Math.abs(kcalPct) > 10)
    warnings.push(`Plate is ${kcalPct > 0 ? 'above' : 'below'} your ${slot} energy target by ${Math.abs(kcalPct)}%.`);
  if (proteinPct < -15)
    warnings.push(`Protein is ${Math.abs(proteinPct)}% under the ${slot} target — a boiled egg or extra dhal closes most of it.`);

  const components: PortionedComponent[] = state.map((s) => {
    const m = scaleMacros(s.macros100, s.grams);
    const hh = bestUnit(s.f, s.grams);
    const v = s.f.variants?.find((x) => x.id === s.variantId) ?? null;
    const startG = clampG(roundHousehold((clean.find((c) => c.foodId === s.f.id)?.grams) ?? s.f.typicalG), s.f);
    const moved = s.grams - startG;
    const reason = s.locked
      ? 'Kept at your chosen amount.'
      : moved === 0
        ? 'A typical serving already fits.'
        : moved > 0
          ? `Scaled up from ${startG} g to land nearer your ${slot} targets.`
          : `Trimmed from ${startG} g to stay inside your ${slot} targets.`;
    const slotSi: Record<string, string> = { breakfast: 'උදේ', lunch: 'දවල්', dinner: 'රාත්‍රී', snack: 'නිශ්චිත වේලාවට' };
    const reasonSi = s.locked
      ? 'ඔබ තෝරාගත් ප්‍රමාණය එලෙසම තබා ඇත.'
      : moved === 0
        ? 'සුපුරුදු සේවියක් දැනටමත් ගැලපේ.'
        : moved > 0
          ? `ඔබේ ${slotSi[slot] ?? slot} ඉලක්කවලට ළං වීමට ${startG} g සිට වැඩි කළා.`
          : `ඔබේ ${slotSi[slot] ?? slot} සීමාව තුළ තබා ගැනීමට ${startG} g සිට අඩු කළා.`;;
    return {
      foodId: s.f.id, nameEn: s.f.nameEn, nameSi: s.f.nameSi, emoji: s.f.emoji,
      grams: s.grams,
      variantId: s.variantId,
      variantLabelEn: v?.en ?? null, variantLabelSi: v?.si ?? null,
      household: hh,
      macros: {
        protein: Math.round(m.protein), carbs: Math.round(m.carbs),
        fat: Math.round(m.fat), fiber: Math.round(m.fiber),
      },
      kcal: kcalOf({ protein: m.protein, carbs: m.carbs, fat: m.fat, fiber: m.fiber }),
      reason, reasonSi, sourceTier: s.f.source.tier,
    };
  });

  const verdictLabels = {
    fits: { en: 'Fits my plan', si: 'සැලසුමට ගැලපේ' },
    adjust: { en: 'Adjust to improve', si: 'සුළු සීරුම් කළ හොඳය' },
    review: { en: 'Needs review', si: 'නැවත බැලීම හොඳය' },
  } as const;

  return {
    engineVersion: SMART_PLATE_ENGINE_VERSION,
    ok: true,
    slot,
    verdict,
    verdictLabelEn: verdictLabels[verdict].en,
    verdictLabelSi: verdictLabels[verdict].si,
    components,
    totals: {
      kcal: Math.round(final.kcal), protein: Math.round(final.protein),
      carbs: Math.round(final.carbs), fat: Math.round(final.fat), fiber: Math.round(final.fiber),
    },
    slotTarget: st,
    deltas: { kcalPct, proteinPct },
    macroEnergyGapPct,
    assumptions: [...new Set(assumptions)],
    warnings,
    confidence,
  };
}
