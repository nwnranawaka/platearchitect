// CASE 2 + CASE 3 (mandatory): Gotukola sambol / condiments / leafy sides
// can never be a standalone snack or standalone meal. ADR-0001.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, generatePlan } = await boot();
const cls = (name, mealType) => lib.mealRoles.classifyMealRole({ name, mealType });
const allSlots = ['breakfast', 'lunch', 'dinner', 'snack'];

test('CASE 2: "Gotukola Sambol" classifies LEAFY_SIDE and is invalid in EVERY slot', () => {
  const role = cls('Gotukola Sambol', 'snack');
  assert.equal(role, 'LEAFY_SIDE');
  for (const slot of allSlots) {
    assert.ok(lib.mealRoles.slotRoleIssues(role, slot, 'Gotukola Sambol').length > 0, `leafy side must fail ${slot}`);
  }
});

test('CASE 2: the real DB row "Gotu Kola Sambol & Chickpea Salad" (a composite lunch) cannot be a snack', () => {
  const role = cls('Gotu Kola Sambol & Chickpea Salad', 'lunch');
  assert.equal(role, 'COMPOSITE_MEAL'); // valid at lunch…
  assert.ok(lib.mealRoles.slotRoleIssues(role, 'lunch', 'x').length === 0);
  assert.ok(lib.mealRoles.slotRoleIssues(role, 'snack', 'x').length > 0); // …never a snack
});

test('CASE 2: SL LOCAL plans never place a gotukola dish in the snack slot', async () => {
  for (const persona of [PERSONAS.slFatLossOmnivore, PERSONAS.slVegan, PERSONAS.slMaintenanceOmnivore]) {
    const { plan } = await generatePlan(persona, 7);
    for (const d of plan.days) {
      const snack = d.meals.find((m) => m.slot === 'snack');
      if (snack) assert.ok(!/gotu ?kola|gotukola/i.test(snack.name), `day ${d.day} snack is gotukola-class: ${snack.name}`);
    }
  }
});

test('CASE 3: standalone condiments are CONDIMENT and invalid everywhere', () => {
  for (const dish of ['Pol Sambol', 'Katta Sambol', 'Lunu Miris', 'Brinjal Moju', 'Seeni Sambol']) {
    const role = cls(dish, 'snack');
    assert.equal(role, 'CONDIMENT', `${dish} → ${role}`);
    for (const slot of allSlots) {
      assert.ok(lib.mealRoles.slotRoleIssues(role, slot, dish).length > 0, `${dish} must fail ${slot}`);
    }
  }
});

test('CASE 3: mallum-class dishes are LEAFY_SIDE and invalid as standalone meals', () => {
  for (const dish of ['Gotukola Mallum', 'Beans Mallum']) {
    const role = cls(dish, 'lunch');
    assert.equal(role, 'LEAFY_SIDE', `${dish} → ${role}`);
    for (const slot of allSlots) {
      assert.ok(lib.mealRoles.slotRoleIssues(role, slot, dish).length > 0);
    }
  }
});

test('CASE 3: sambols remain VALID as components of composite dishes (no over-blocking)', () => {
  for (const dish of ['Kiribath with Lunu Miris', 'Plain Hoppers with Katta Sambol', 'Pol Roti with Katta Sambol', 'Grilled Fish with Pol Sambol (Low-Carb)']) {
    const role = cls(dish, 'breakfast');
    assert.equal(role, 'COMPOSITE_MEAL', `${dish} → ${role}`);
    assert.ok(lib.mealRoles.slotRoleIssues(role, 'breakfast', dish).length === 0);
  }
});

test('CASE 3: a staple alone cannot satisfy lunch or dinner', () => {
  const role = cls('Plain Red Rice', 'lunch');
  assert.equal(role, 'STAPLE');
  assert.ok(lib.mealRoles.slotRoleIssues(role, 'lunch', 'Plain Red Rice').length > 0);
  assert.ok(lib.mealRoles.slotRoleIssues(role, 'dinner', 'Plain Red Rice').length > 0);
  assert.ok(lib.mealRoles.slotRoleIssues(role, 'breakfast', 'Plain Red Rice').length === 0);
});
