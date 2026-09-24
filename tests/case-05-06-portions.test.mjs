// CASE 5 + CASE 6 (mandatory): portions present & coherent with nutrition.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, generatePlan } = await boot();

test('CASE 5: every meal in generated plans has ≥1 non-blank ingredient quantity', async () => {
  for (const persona of [PERSONAS.slFatLossOmnivore, PERSONAS.slMaintenanceOmnivore, PERSONAS.slFatLossVegetarian, PERSONAS.slVegan]) {
    const { plan } = await generatePlan(persona, 0);
    for (const d of plan.days) {
      for (const m of d.meals) {
        const ings = m.ingredients ?? [];
        assert.ok(ings.length > 0, `day ${d.day} "${m.name}" has no ingredients`);
        assert.ok(ings.some((i) => (i.amount ?? '').trim().length > 0), `day ${d.day} "${m.name}" has all-blank amounts`);
      }
    }
  }
});

test('CASE 5: the audit flags a blank-amount meal as PORTION_MISSING (major) — legacy AI drafts would fail', async () => {
  const { plan, targets } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const answers = { ...PERSONAS.slFatLossOmnivore, deepScan: lib.types.EMPTY_DEEP_SCAN };
  // simulate a legacy free-text AI day with blank amounts
  const badDay = structuredClone(plan.days[0]);
  badDay.meals = badDay.meals.map((m) => ({ ...m, ingredients: m.ingredients.map((i) => ({ ...i, amount: '' })) }));
  const report = lib.auditEngine.runDeterministicAudit([badDay], answers, targets, null);
  const hit = report.issues.find((i) => i.code === 'PORTION_MISSING');
  assert.ok(hit, 'PORTION_MISSING must fire on blank amounts');
  assert.equal(hit.severity, 'major');
});

test('CASE 6: auto-repair rescales displayed gram amounts by the SAME factor as displayed kcal', async () => {
  const { plan, targets } = await generatePlan(PERSONAS.slMaintenanceOmnivore, 0);
  const answers = { ...PERSONAS.slMaintenanceOmnivore, deepScan: lib.types.EMPTY_DEEP_SCAN };
  // force a moderately off-band day (shrink to ~85%) to trip the repair —
  // the repair factor is deliberately clamped to 0.75–1.35, so a single
  // bounded pass must be able to reach the target from this distance
  const day = structuredClone(plan.days[0]);
  const gramAmountsBefore = [];
  for (const m of day.meals) {
    for (const k of ['calories', 'protein', 'carbs', 'fat', 'fiber']) m[k] = Math.round(m[k] * 0.85);
    for (const i of m.ingredients) {
      const g = i.amount.match(/^(\d+(?:\.\d+)?)\s?(g|ml)$/i);
      if (g) {
        gramAmountsBefore.push(Number(g[1]));
        i.amount = `${Math.round(Number(g[1]) * 0.85)}${g[2].toLowerCase()}`;
      }
    }
  }
  day.totals = day.meals.reduce((a, m) => ({ calories: a.calories + m.calories, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat, fiber: a.fiber + m.fiber }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const kcalBefore = day.totals.calories;
  const repairs = lib.auditEngine.autoRepairDays([day], answers, targets);
  assert.ok(repairs.length > 0, 'off-band day must be rescaled');

  const kcalRatio = day.totals.calories / kcalBefore;
  const gramAmountsAfter = day.meals.flatMap((m) => m.ingredients
    .map((i) => i.amount.match(/^(\d+(?:\.\d+)?)\s?(g|ml)$/i))
    .filter(Boolean)
    .map((g) => Number(g[1])));
  assert.equal(gramAmountsAfter.length, gramAmountsBefore.length, 'same number of metric amounts');
  for (let i = 0; i < gramAmountsAfter.length; i++) {
    // rounding on small gram values (e.g. 10→9→12) dominates the ratio;
    // allow ±1.5 g absolute OR 5% relative, whichever is larger
    const expected = gramAmountsBefore[i] * 0.85 * kcalRatio;
    const tolerance = Math.max(1.5, expected * 0.05);
    assert.ok(
      Math.abs(gramAmountsAfter[i] - expected) <= tolerance,
      `amount ${i}: ${gramAmountsAfter[i]}g vs expected ${expected.toFixed(1)}g (before ${gramAmountsBefore[i]}g, kcalRatio ${kcalRatio.toFixed(3)})`,
    );
  }
  // the repaired day lands within (or just past) the calorie band of the target
  assert.ok(Math.abs(day.totals.calories - targets.calories) / targets.calories <= 0.09,
    `repaired day ${day.totals.calories} kcal vs target ${targets.calories}`);
});
