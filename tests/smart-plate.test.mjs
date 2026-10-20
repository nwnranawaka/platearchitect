// SMART PLATE — deterministic engine + NLU unit tests (V3 Phase 3).
// The numeric core must be proven BEFORE the UI ships on top of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mod = (p) => import(pathToFileURL(path.join(ROOT, p)).href);

const { calculatePlate, slotTargetsFor } = await mod('src/lib/smart-plate/engine.ts');
const { parseDishes, validatePickIds } = await mod('src/lib/smart-plate/nlu.ts');
const { PLATE_FOODS, kcalOf, FOODS_BY_ID } = await mod('src/lib/smart-plate/foods.ts');
const { classifyMealRole, SLOT_ROLE_MATRIX } = await mod('src/lib/meal-roles.ts');

const TARGETS = { calories: 2000, protein: 110, carbs: 230, fat: 67, fiber: 28 };
const NO_CONSTRAINTS = { allergies: [], diet: 'omnivore' };
const CANONICAL = [
  { foodId: 'rice-red' },
  { foodId: 'fish-curry' },
  { foodId: 'dhal-curry' },
  { foodId: 'beans-curry' },
  { foodId: 'pol-sambol' },
];

test('foods: every component carries a source tier + bounded grams + bilingual names', () => {
  assert.ok(PLATE_FOODS.length >= 25);
  for (const f of PLATE_FOODS) {
    assert.ok(f.source.tier && f.source.ref, f.id);
    assert.ok(f.minG > 0 && f.maxG > f.minG && f.typicalG >= f.minG && f.typicalG <= f.maxG, f.id);
    assert.ok(f.nameEn && f.nameSi && f.emoji, f.id);
    assert.ok(f.units.length >= 1 && f.units.every((u) => u.grams > 0), f.id);
    assert.ok(f.macros.protein >= 0 && f.macros.carbs >= 0 && f.macros.fat >= 0, f.id);
  }
});

test('foods: Sinhala text contains only Sinhala-range codepoints (corruption guard)', () => {
  for (const f of PLATE_FOODS) {
    const si = [f.nameSi, ...f.units.map((u) => u.si), ...(f.variants ?? []).map((v) => v.si)].join('');
    for (const ch of si) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x0800) { // any Indic-or-beyond char must be Sinhala or ZWJ
        assert.ok(
          (cp >= 0x0d80 && cp <= 0x0dff) || cp === 0x200d,
          `${f.id}: non-Sinhala Indic/fullwidth char U+${cp.toString(16)} in "${si}"`,
        );
      }
    }
  }
});

test('engine: canonical rice-and-curry plate fits the lunch budget', () => {
  const r = calculatePlate({ slot: 'lunch', components: CANONICAL, targets: TARGETS, constraints: NO_CONSTRAINTS });
  assert.equal(r.ok, true);
  const st = slotTargetsFor(TARGETS, 'lunch');
  assert.ok(Math.abs(r.deltas.kcalPct) <= 25, `kcal delta ${r.deltas.kcalPct}%`);
  assert.ok(r.deltas.proteinPct >= -30, `protein delta ${r.deltas.proteinPct}%`);
  assert.equal(r.components.length, 5);
  const rice = r.components.find((c) => c.foodId === 'rice-red');
  assert.ok(rice && rice.grams >= 90 && rice.grams <= 360, `rice grams ${rice?.grams}`);
  // household expression is readable (≥ 0.5 of a unit, not 0.37 cups)
  for (const c of r.components) assert.ok(c.household.qty >= 0.5, `${c.foodId} qty ${c.household.qty}`);
});

test('engine: macro-energy reconciliation holds (≤0.5% — per-component rounding only)', () => {
  const r = calculatePlate({ slot: 'lunch', components: CANONICAL, targets: TARGETS, constraints: NO_CONSTRAINTS });
  assert.equal(r.ok, true);
  // kcal is computed from UNROUNDED macros per component; displayed totals are
  // rounded per component — the residual gap is display rounding, < 0.5%.
  assert.ok(r.macroEnergyGapPct <= 0.5, `gap ${r.macroEnergyGapPct}%`);
  assert.ok(
    Math.abs(r.totals.kcal - (4 * r.totals.protein + 4 * r.totals.carbs + 9 * r.totals.fat)) <= Math.ceil(r.totals.kcal * 0.005) + 1,
  );
});

test('engine: deterministic — identical inputs produce byte-identical output', () => {
  const a = calculatePlate({ slot: 'dinner', components: CANONICAL, targets: TARGETS, constraints: NO_CONSTRAINTS });
  const b = calculatePlate({ slot: 'dinner', components: CANONICAL, targets: TARGETS, constraints: NO_CONSTRAINTS });
  assert.deepEqual(a, b);
});

test('engine: allergen hard-gate rejects fish for a fish-allergic profile', () => {
  const r = calculatePlate({
    slot: 'lunch', components: CANONICAL, targets: TARGETS,
    constraints: { allergies: ['fish'], diet: 'omnivore' },
  });
  assert.equal(r.ok, false);
  assert.ok(r.reasons.some((x) => /fish curry/i.test(x)));
});

test('engine: diet hard-gate rejects fish for vegan and vegetarian', () => {
  for (const diet of ['vegan', 'vegetarian']) {
    const r = calculatePlate({
      slot: 'lunch', components: CANONICAL, targets: TARGETS,
      constraints: { allergies: [], diet },
    });
    assert.equal(r.ok, false, diet);
    assert.ok(r.reasons.some((x) => x.includes('diet')), diet);
  }
});

test('engine: vegan plate on pulses still calculates', () => {
  const r = calculatePlate({
    slot: 'lunch',
    components: [
      { foodId: 'rice-red' }, { foodId: 'dhal-curry' }, { foodId: 'beans-curry' },
      { foodId: 'gotukola-sambol' }, { foodId: 'pol-sambol' },
    ],
    targets: { ...TARGETS, protein: 75 }, constraints: { allergies: [], diet: 'vegan' },
  });
  assert.equal(r.ok, true);
  assert.ok(r.totals.protein > 0);
});

test('engine: NaN / negative / zero / duplicate / unknown guards', () => {
  const r = calculatePlate({
    slot: 'lunch',
    components: [
      { foodId: 'rice-red', grams: NaN }, { foodId: 'fish-curry', grams: -50 },
      { foodId: 'fish-curry' }, { foodId: 'does-not-exist' },
    ],
    targets: TARGETS, constraints: NO_CONSTRAINTS,
  });
  assert.equal(r.ok, true);
  assert.equal(r.components.length, 2);
  for (const c of r.components) assert.ok(Number.isFinite(c.grams) && c.grams > 0);
});

test('engine: locked foods keep their user-chosen amount', () => {
  const r = calculatePlate({
    slot: 'lunch',
    components: [{ foodId: 'rice-red', grams: 90 }, ...CANONICAL.slice(1)],
    targets: TARGETS, constraints: { ...NO_CONSTRAINTS, lockFoodIds: ['rice-red'] },
  });
  assert.equal(r.ok, true);
  assert.equal(r.components.find((c) => c.foodId === 'rice-red')?.grams, 90);
});

test('engine: variant changes fat (light coconut milk lowers it)', () => {
  const base = calculatePlate({ slot: 'lunch', components: [{ foodId: 'fish-curry' }, { foodId: 'rice-red' }], targets: TARGETS, constraints: NO_CONSTRAINTS });
  const light = calculatePlate({ slot: 'lunch', components: [{ foodId: 'fish-curry', variantId: 'thin-milk' }, { foodId: 'rice-red' }], targets: TARGETS, constraints: NO_CONSTRAINTS });
  assert.ok(light.totals.fat < base.totals.fat, `${light.totals.fat} !< ${base.totals.fat}`);
});

test('engine: empty plate rejects with reasons', () => {
  const r = calculatePlate({ slot: 'lunch', components: [], targets: TARGETS, constraints: NO_CONSTRAINTS });
  assert.equal(r.ok, false);
});

test('nlu: Sinhala "what\'s cooking" sentence maps to the canonical plate', () => {
  const { matches, unknown } = parseDishes('අද බත්, පරිප්පු, මාළු කරි, බෝංචි, පොල් සම්බෝල තියෙනවා');
  const ids = matches.map((m) => m.foodId);
  assert.ok(ids.includes('rice-red'), JSON.stringify(ids));
  assert.ok(ids.includes('dhal-curry'), JSON.stringify(ids));
  assert.ok(ids.includes('fish-curry'), JSON.stringify(ids));
  assert.ok(ids.includes('beans-curry'), JSON.stringify(ids));
  assert.ok(ids.includes('pol-sambol'), JSON.stringify(ids));
  assert.equal(unknown.length, 0, JSON.stringify(unknown));
});

test('nlu: English mixed casing + extras map; unknowns are surfaced, never guessed', () => {
  const { matches, unknown } = parseDishes('Rice, Dhal curry, fish curry, pizza');
  assert.deepEqual(matches.map((m) => m.foodId).sort(), ['dhal-curry', 'fish-curry', 'rice-red']);
  assert.deepEqual(unknown, ['pizza']);
  assert.deepEqual(validatePickIds(['rice-red', 'nope']), ['rice-red']);
});

test('roles: the plate meal name classifies to a slot-valid role for mains', () => {
  const name = 'Rice & Curry Plate — Red Rice (cooked) · Fish curry (coconut-milk gravy) · Dhal curry (coconut milk)';
  const role = classifyMealRole({ name, localName: 'බත් සහ කරි පිඟක්', tags: ['custom_plate', 'smart_plate'] });
  assert.ok(
    SLOT_ROLE_MATRIX.lunch.includes(role) && SLOT_ROLE_MATRIX.dinner.includes(role),
    `role ${role} invalid for lunch/dinner`,
  );
});

test('engine: estimate confidence is honest (T3 components are flagged)', () => {
  const r = calculatePlate({ slot: 'lunch', components: CANONICAL, targets: TARGETS, constraints: NO_CONSTRAINTS });
  assert.equal(r.confidence, 'estimate'); // canonical plate is T3-heavy
  assert.ok(r.assumptions.length >= 1);
  assert.ok(r.assumptions.some((a) => a.includes('curated estimate')));
});
