// ─────────────────────────────────────────────────────────────
// SAFETY GATE (P0 2026-12-13) — hard stops + condition caps.
//
// Plate Architect is a general-wellness product, not medical care.
// Anyone in a hard-stop group gets a referral, never a plan and
// never a paywall: pregnancy / trying to conceive / breastfeeding,
// a current or past eating disorder, BMI < 18.5, kidney disease,
// type 1 diabetes, insulin or sulfonylurea medication (hypoglycemia
// risk when food changes), or age < 18. The API routes enforce this
// with 422 { error: 'hard_stop', message } before any plan exists;
// computeTargets() also holds such profiles at maintenance as
// defence-in-depth if it is ever called directly.
// ─────────────────────────────────────────────────────────────
import type { ConditionSign, OnboardingAnswers } from './types';

/** Named condition caps (single source of truth for copy + notes). */
export const SODIUM_CAP_MG_HTN = 1500; // mg/day ceiling with high blood pressure
export const SAT_FAT_PCT_CHOLESTEROL: readonly [number, number] = [5, 6]; // % of kcal
export const BMI_HARD_STOP = 18.5;
export const MIN_AGE = 18;

/** Canonical allergen list — peanut and tree nuts are SEPARATE
 *  allergies (different proteins, different hidden sources), as are
 *  wheat allergy and coeliac disease. */
export const ALLERGEN_OPTIONS = [
  { id: 'peanut', label: 'Peanut', icon: '🥜' },
  { id: 'tree_nuts', label: 'Tree nuts', icon: '🌰' },
  { id: 'milk', label: 'Milk / dairy', icon: '🥛' },
  { id: 'egg', label: 'Egg', icon: '🥚' },
  { id: 'fish', label: 'Fish', icon: '🐟' },
  { id: 'shellfish', label: 'Shellfish', icon: '🦐' },
  { id: 'wheat', label: 'Wheat', icon: '🌾' },
  { id: 'soy', label: 'Soy', icon: '🫘' },
  { id: 'sesame', label: 'Sesame', icon: '✨' },
  { id: 'coeliac', label: 'Coeliac (strict gluten-free)', icon: '🚫' },
] as const;
export type AllergenId = (typeof ALLERGEN_OPTIONS)[number]['id'];
export const ALLERGEN_IDS: readonly AllergenId[] = ALLERGEN_OPTIONS.map((o) => o.id);

/** Legacy UI ids → canonical ids ('nuts' meant both nut allergies). */
const ALLERGEN_ALIASES: Record<string, AllergenId[]> = {
  peanut: ['peanut'], peanuts: ['peanut'], groundnut: ['peanut'],
  tree_nuts: ['tree_nuts'], 'tree nuts': ['tree_nuts'], treenuts: ['tree_nuts'],
  nuts: ['peanut', 'tree_nuts'],
  milk: ['milk'], dairy: ['milk'], lactose: ['milk'],
  egg: ['egg'], eggs: ['egg'],
  fish: ['fish'], shellfish: ['shellfish'],
  wheat: ['wheat'], gluten: ['wheat'],
  soy: ['soy'], soya: ['soy'], sesame: ['sesame'],
  coeliac: ['coeliac'], celiac: ['coeliac'],
};

/** Normalize any incoming allergy ids to the canonical separated list. */
export function normalizeAllergies(input: readonly string[] | null | undefined): AllergenId[] {
  const out = new Set<AllergenId>();
  for (const raw of input ?? []) {
    for (const id of ALLERGEN_ALIASES[String(raw).trim().toLowerCase()] ?? []) out.add(id);
  }
  return [...out];
}

/**
 * Canonical ids → ids the existing recipe/audit layers understand.
 * Recipe tags still use the legacy 'nuts'/'dairy'/'gluten' vocabulary
 * and the audit synonym map keys on 'peanut'/'tree nuts'/'dairy'/
 * 'gluten', so peanut/tree-nut allergies also carry the legacy 'nuts'
 * tag id: the builder pre-filter then excludes nut-tagged recipes
 * entirely (over-exclusion is safe; under-exclusion is not) until
 * recipes are retagged per-allergen. Separation is preserved in the
 * intake, the canonical list, and the audit text scan.
 */
export function storedAllergyIds(input: readonly string[] | null | undefined): string[] {
  const out = new Set<string>();
  for (const id of normalizeAllergies(input)) {
    switch (id) {
      case 'peanut': out.add('peanut'); out.add('nuts'); break;
      case 'tree_nuts': out.add('tree nuts'); out.add('nuts'); break;
      case 'milk': out.add('dairy'); break;
      case 'wheat': case 'coeliac': out.add('gluten'); break;
      default: out.add(id);
    }
  }
  return [...out];
}

type AnswersLike = Partial<OnboardingAnswers> | Record<string, unknown>;
type AnswersRecord = Partial<OnboardingAnswers> & Record<string, unknown>;

/** Conditions from top level and/or Deep Scan, deduped, 'none' dropped. */
export function conditionsOf(input: AnswersLike | null | undefined): ConditionSign[] {
  const a = input as AnswersRecord | null | undefined;
  const raw: unknown[] = [
    ...(Array.isArray(a?.conditions) ? a.conditions : []),
    ...(Array.isArray(a?.deepScan?.conditions) ? a.deepScan.conditions : []),
  ];
  const out = new Set<string>();
  for (const c of raw) {
    const v = String(c).trim().toLowerCase();
    if (v && v !== 'none' && v !== 'prefer_not_say') out.add(v);
  }
  return [...out] as ConditionSign[];
}

function medicationOf(a: AnswersRecord): string[] {
  const m = a.medication;
  const list = Array.isArray(m) ? m : typeof m === 'string' ? [m] : [];
  return list.map((x) => String(x).trim().toLowerCase()).filter(Boolean);
}

const referral = (why: string) =>
  `We can't safely build a plan for you here. ${why} Please work with your doctor or a registered dietitian who can build a plan around your medical needs — that is the safe route, and we won't sell you a general plan instead.`;

/**
 * Hard-stop check. Returns referral copy when this person must be
 * referred out (no plan, no paywall), or null when a general plan
 * is appropriate. Accepts partial/runtime input defensively.
 */
export function hardStopReason(input: AnswersLike | null | undefined): string | null {
  if (!input) return null;
  const a = input as AnswersRecord;
  const conditions = conditionsOf(a);
  const meds = medicationOf(a);
  const pregnancy = typeof a.pregnancy === 'string' ? a.pregnancy.toLowerCase() : '';

  if (typeof a.age === 'number' && Number.isFinite(a.age) && a.age < MIN_AGE) {
    return referral('Plate Architect is for adults (18+); growing bodies need pediatric-guided nutrition, never an app-set calorie target.');
  }
  if (pregnancy === 'pregnant' || a.diabetesType === 'gestational') {
    return referral('Pregnancy energy and micronutrient needs are individual and medically supervised.');
  }
  if (pregnancy === 'breastfeeding') {
    return referral('Breastfeeding energy and fluid needs depend on you and your baby and should be set with your care provider.');
  }
  if (a.tryingToConceive === true || pregnancy === 'trying' || pregnancy === 'trying_to_conceive') {
    return referral('When you are trying to conceive, folate, energy availability and weight goals should be planned with your doctor or a fertility-aware dietitian.');
  }
  if (a.eatingDisorder === true) {
    return referral('With a current or past eating disorder, calorie and macro targets can do real harm; specialist support comes first.');
  }
  const w = Number(a.weightKg); const h = Number(a.heightCm);
  if (Number.isFinite(w) && Number.isFinite(h) && w >= 20 && w <= 400 && h >= 100 && h <= 250) {
    const bmi = w / ((h / 100) ** 2);
    if (bmi < BMI_HARD_STOP) {
      return referral(`Your BMI (${bmi.toFixed(1)}) is below the healthy range (18.5), so deficit or general targets are not appropriate.`);
    }
  }
  if (conditions.includes('kidney_disease')) {
    return referral('Kidney disease needs a physician- and dietitian-managed renal diet (protein, potassium and phosphorus limits are individual).');
  }
  if (a.diabetesType === 'type1' || (conditions as string[]).includes('type1_diabetes')) {
    return referral('Type 1 diabetes meal planning must be matched to your insulin regimen by your diabetes care team.');
  }
  if (meds.some((m) => m.includes('insulin'))) {
    return referral('Because you use insulin, changing meal size or carbohydrate timing can cause dangerous low blood sugar without dose adjustment by your care team.');
  }
  if (meds.some((m) => m.includes('sulfonylurea') || m.includes('glibenclamide') || m.includes('gliclazide') || m.includes('glimepiride') || m.includes('glyburide'))) {
    return referral('Sulfonylurea medication can cause low blood sugar when meals change, so your plan needs to be set with the clinician managing that medication.');
  }
  return null;
}

/** Named, condition-specific caps and pattern notes (report-facing). */
export function conditionNotes(conditions: readonly string[] | null | undefined): string[] {
  const c = new Set((conditions ?? []).map((x) => String(x).trim().toLowerCase()));
  const notes: string[] = [];
  if (c.has('pcos')) {
    notes.push('PCOS: low-GI carbohydrate placement, carbohydrate trimmed ~10% toward protein/fiber/fat, and a gradual deficit pace — insulin management is the lever, not crash restriction.');
  }
  if (c.has('diabetes')) {
    notes.push('Diabetes: carbohydrate-consistent meals, fiber-first eating order (vegetables → protein → carbs), low-GI swaps; review any major diet change with your doctor, especially if medication may need adjustment.');
  }
  if (c.has('high_bp')) {
    notes.push(`High blood pressure: sodium capped at ≤${SODIUM_CAP_MG_HTN} mg/day (hidden sources — breads, sauces, processed meats — count most), DASH-style potassium-rich produce daily.`);
  }
  if (c.has('high_cholesterol')) {
    notes.push(`High cholesterol: saturated fat capped at ${SAT_FAT_PCT_CHOLESTEROL[0]}–${SAT_FAT_PCT_CHOLESTEROL[1]}% of calories, soluble-fiber floor 30 g/day (oats, legumes, okra), unsaturated fats replace saturated.`);
  }
  if (c.has('thyroid')) {
    notes.push('Thyroid: gentle food-first selenium/iodine (1–2 brazil nuts, fish, eggs, iodized salt) — moderate, never megadose; keep your endocrinologist in the loop.');
  }
  if (c.has('anemia')) {
    notes.push('Iron deficiency/anemia: iron-forward meals with vitamin-C pairings; tea/coffee kept 60 minutes away from meals.');
  }
  if (c.has('fatty_liver')) {
    notes.push('Fatty liver: Mediterranean pattern, added-sugar and fructose drinks removed, gradual fat loss only — never crash dieting.');
  }
  if (c.has('ibs_gerd')) {
    notes.push('IBS/GERD: gentle fiber ramp and regular meal rhythm; a full low-FODMAP exclusion needs a dietitian, not an app.');
  }
  if (c.has('migraines')) {
    notes.push('Migraines: steady blood sugar, strict hydration, no gaps over ~4 hours between meals.');
  }
  if (c.has('kidney_disease')) {
    notes.push('Kidney disease: referred out — renal nutrition (protein, potassium, phosphorus) is physician/dietitian-managed.');
  }
  return notes;
}
