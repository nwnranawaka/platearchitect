// CASE 7 (mandatory): protein optimization cannot force the identical lunch
// 7 days. The weekly repetition cap (MAX_USES_PER_WEEK = 2) is enforced at
// SELECTION time, including inside the protein top-up pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, generatePlan } = await boot();

test('CASE 7: no dish exceeds 2 appearances in any plan (fat-loss omnivore — the historic ceviche×7 case)', async () => {
  for (const salt of [0, 11, 4242]) {
    const { plan } = await generatePlan(PERSONAS.slFatLossOmnivore, salt);
    const counts = new Map();
    for (const n of plan.days.flatMap((d) => d.meals.map((m) => m.name.toLowerCase()))) {
      counts.set(n, (counts.get(n) ?? 0) + 1);
    }
    for (const [name, count] of counts) {
      assert.ok(count <= 2, `"${name}" appears ${count}× (cap 2) — rotation salt ${salt}`);
    }
  }
});

test('CASE 7: cap holds across diet personas and rotation salts', async () => {
  for (const persona of [PERSONAS.slMaintenanceOmnivore, PERSONAS.slFatLossVegetarian, PERSONAS.slVegan]) {
    for (const salt of [0, 99, 5001]) {
      const { plan } = await generatePlan(persona, salt);
      const counts = new Map();
      for (const n of plan.days.flatMap((d) => d.meals.map((m) => m.name.toLowerCase()))) {
        counts.set(n, (counts.get(n) ?? 0) + 1);
      }
      for (const [name, count] of counts) {
        assert.ok(count <= 2, `${persona.diet} salt ${salt}: "${name}" ×${count}`);
      }
    }
  }
});

test('CASE 7: lunch variety — no single lunch on more than 2 of 7 days (fat-loss omnivore)', async () => {
  const { plan } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const lunchCounts = new Map();
  for (const d of plan.days) {
    const lunch = d.meals.find((m) => m.slot === 'lunch');
    if (lunch) lunchCounts.set(lunch.name.toLowerCase(), (lunchCounts.get(lunch.name.toLowerCase()) ?? 0) + 1);
  }
  for (const [name, count] of lunchCounts) {
    assert.ok(count <= 2, `lunch "${name}" on ${count} days`);
  }
});
