// CASE 1 (mandatory): Sri Lankan LOCAL user cannot receive Ceviche Clásico
// or ANY non-culture-pack dish. ADR-0002 — culture is a hard constraint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, recipes, generatePlan } = await boot();

test('setup: ceviche exists in the pool (control — the constraint is the filter, not missing data)', () => {
  assert.ok(recipes.some((r) => /ceviche/i.test(r.name)), 'expected Ceviche Clásico in snapshot');
  assert.ok(lib.culture.culturePackFor('Sri Lanka'), 'SRI_LANKA_V1 pack exists');
});

test('CASE 1: SL LOCAL fat-loss plan contains only Sri Lanka dishes — 3 rotation salts', async () => {
  for (const salt of [0, 123, 7654]) {
    const { plan } = await generatePlan(PERSONAS.slFatLossOmnivore, salt);
    assert.equal(plan.days.length, 7);
    for (const d of plan.days) {
      for (const m of d.meals) {
        assert.equal(m.country, 'Sri Lanka', `day ${d.day} ${m.slot} "${m.name}" country=${m.country}`);
      }
    }
  }
});

test('CASE 1: no ceviche (or any Americas/Europe dish) anywhere in SL LOCAL plans', async () => {
  for (const persona of [PERSONAS.slFatLossOmnivore, PERSONAS.slMaintenanceOmnivore, PERSONAS.slVegan]) {
    const { plan } = await generatePlan(persona, 42);
    const names = plan.days.flatMap((d) => d.meals.map((m) => m.name.toLowerCase()));
    assert.ok(!names.some((n) => /ceviche|rouladen|bandeja|souvlaki|suya|parfait|lupini|seitan|smoothie/.test(n)),
      `non-local dish leaked into ${persona.diet}: ${names.join(', ')}`);
  }
});

test('CASE 1: MIXED mode allows a limited international presence (≤1/day) and WESTERN is unrestricted', async () => {
  const mixed = await generatePlan(PERSONAS.slMixed, 0);
  for (const d of mixed.plan.days) {
    const intl = d.meals.filter((m) => m.country !== 'Sri Lanka').length;
    assert.ok(intl <= 1, `MIXED day ${d.day} has ${intl} international meals (cap 1)`);
  }
  const western = await generatePlan(PERSONAS.slWestern, 0);
  assert.ok(western.plan.days.flatMap((d) => d.meals).length >= 21, 'western mode still composes a week');
});

test('CASE 1: non-pack countries keep legacy behavior (US user can receive international dishes)', async () => {
  const { plan } = await generatePlan(PERSONAS.usOmnivore, 0);
  assert.equal(plan.days.length, 7);
  assert.ok(plan.days.flatMap((d) => d.meals).length >= 21, 'US plan composes full week');
});
