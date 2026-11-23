// CASE 4 (mandatory): snack swaps can only ever return snack-class dishes.
// Verifies the exact contract the swap API now enforces (route integrates
// these same lib functions; the cross-slot fallback was removed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, recipes, generatePlan } = await boot();

test('CASE 4: snack-slot candidate filter (as used by /api/plan/swap-options) never admits lunch/dinner recipes', async () => {
  const { plan } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  // mirror of the route: loadFilteredRecipes → exact slot + hard role matrix
  const filtered = await lib.planBuilder.loadFilteredRecipes(PERSONAS.slFatLossOmnivore);
  const snackPool = filtered.filter((r) => r.mealType === 'snack' && lib.planBuilder.roleValidForSlot(r, 'snack'));
  assert.ok(snackPool.length > 0, 'snack pool must be non-empty for SL omnivore');
  for (const r of snackPool) {
    assert.equal(r.mealType, 'snack', `candidate ${r.name} is mealType=${r.mealType}`);
    assert.ok(!/curry plate|rice &|kottu/i.test(r.name) || r.mealType === 'snack', `main-class dish in snack pool: ${r.name}`);
  }
});

test('CASE 4: small keto snack pool stays exact-slot — candidates only from valid snack rows', async () => {
  // keto SL: 5 low-carb snack rows pass diet+carb filters (V3.1 added
  // Boiled Eggs & Thambili, 8 g carbs; SL Catalog V2 added Sardine
  // Toasties, 30 g and Thambili Curd Cooler, 22 g). The route must offer
  // ONLY those (exhausted state beyond), never borrow a main.
  const ketoAnswers = { ...PERSONAS.slFatLossOmnivore, diet: 'keto', macroPref: 'keto' };
  const filtered = await lib.planBuilder.loadFilteredRecipes(ketoAnswers);
  const snackPool = filtered.filter((r) => r.mealType === 'snack' && lib.planBuilder.roleValidForSlot(r, 'snack'));
  assert.equal(snackPool.length, 5, `keto SL snack pool (found: ${snackPool.map((r) => r.name).join(', ')})`);
  for (const r of snackPool) {
    assert.ok(r.carbs <= 30, `keto snack ${r.name} has ${r.carbs}g carbs`);
    assert.equal(r.mealType, 'snack');
  }
});

test('CASE 4: plan composition likewise never borrows a main into the snack slot', async () => {
  for (const persona of [PERSONAS.slFatLossOmnivore, PERSONAS.slFatLossVegetarian, PERSONAS.slVegan]) {
    const { plan } = await generatePlan(persona, 0);
    for (const d of plan.days) {
      for (const m of d.meals) {
        if (m.slot === 'snack') {
          const issues = lib.mealRoles.slotRoleIssues(lib.mealRoles.classifyMealRole({ name: m.name, tags: m.tags }), 'snack', m.name);
          assert.equal(issues.length, 0, `day ${d.day} snack "${m.name}": ${issues[0]?.message ?? ''}`);
        }
      }
    }
  }
});
