// CASE 8 (mandatory): a plan failing hard (safety-critical) audit gates is
// NOT delivered as verified — the safe-ship ladder blocks and retries.
// CASE 9 (mandatory): allergen violations always block.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, generatePlan } = await boot();

test('CASE 8: safe-ship blocking codes are exactly the safety-critical classes', () => {
  for (const code of ['ALLERGEN_DETECTED', 'DIET_VIOLATION', 'SAFETY_CALORIE_FLOOR', 'TARGET_SAFETY', 'PROTEIN_SAFETY']) {
    assert.ok(lib.safeShip.BLOCKING_CODES.has(code), `${code} must be blocking`);
  }
  for (const code of ['PROTEIN_BAND', 'CARB_BAND', 'FAT_BAND', 'REPETITION', 'PORTION_MISSING', 'ROLE_SLOT_INVALID']) {
    assert.ok(!lib.safeShip.BLOCKING_CODES.has(code), `${code} is a visible quality finding, not a block (ADR-0005)`);
  }
});

test('CASE 8: an unsafe synthetic plan (below calorie floor) is flagged blocking and fails passed', async () => {
  const { plan, targets } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const answers = { ...PERSONAS.slFatLossOmnivore, deepScan: lib.types.EMPTY_DEEP_SCAN };
  const unsafeDay = structuredClone(plan.days[0]);
  for (const m of unsafeDay.meals) for (const k of ['calories', 'protein', 'carbs', 'fat']) m[k] = Math.round(m[k] * 0.35);
  unsafeDay.totals = unsafeDay.meals.reduce((a, m) => ({ calories: a.calories + m.calories, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat, fiber: a.fiber + m.fiber }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const days = plan.days.map((d) => (d.day === unsafeDay.day ? unsafeDay : d));
  const report = lib.auditEngine.runDeterministicAudit(days, answers, targets, null);
  const blocked = lib.safeShip.blockingCodesOf(report);
  assert.ok(blocked.includes('SAFETY_CALORIE_FLOOR'), `expected calorie-floor block, got ${blocked.join(',')}`);
  assert.ok(!report.passed, 'unsafe plan must not pass');
});

test('CASE 8: rotation salt produces genuinely different safe candidates for the retry ladder', async () => {
  const a = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const b = await generatePlan(PERSONAS.slFatLossOmnivore, lib.safeShip.rotationSaltFor('profile-xyz'));
  // Day-ORDERED comparison (not sorted): the ladder explores by rotating the
  // top-K candidate pool, so a genuine retry shifts WHICH dish lands in WHICH
  // slot/day. A sorted multiset would hide exactly the variation this gate
  // exists to prove. (SL Catalog V2 grew the pools; sorted sets now tie.)
  const namesOf = (p) => JSON.stringify(p.plan.days.flatMap((d) => d.meals.map((m) => `${d.day}:${m.name}`)));
  // not guaranteed different for every profile, but must differ for this one
  assert.notEqual(namesOf(a), namesOf(b), 'ladder retries must explore a different composition');
});

test('CASE 9: peanut allergy — generated plan contains no peanut/satay/groundnut dishes', async () => {
  const answers = { ...PERSONAS.slFatLossOmnivore, allergies: ['nuts'] };
  const { plan } = await generatePlan(answers, 0);
  const text = plan.days.flatMap((d) => d.meals.map((m) => `${m.name} ${(m.ingredients ?? []).map((i) => i.item).join(' ')}`)).join(' | ').toLowerCase();
  // SL pack rows tagged 'nuts' (cashew curry, peanut butter stack…) are filtered pre-selection
  assert.ok(!/cashew|peanut|satay|groundnut|kaju/.test(text), 'nut-class dish leaked into nut-allergy plan');
});

test('CASE 9: allergen scan always fires as CRITICAL — even inside one meal of an otherwise clean week', async () => {
  const { plan, targets } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const answers = { ...PERSONAS.slFatLossOmnivore, allergies: ['nuts'], deepScan: lib.types.EMPTY_DEEP_SCAN };
  const days = structuredClone(plan.days);
  days[3].meals[1].name = 'Chicken Satay';
  days[3].meals[1].ingredients = [{ item: 'chicken', amount: '150g' }, { item: 'peanut sauce', amount: '30g' }];
  const report = lib.auditEngine.runDeterministicAudit(days, answers, targets, null);
  const hit = report.issues.find((i) => i.code === 'ALLERGEN_DETECTED');
  assert.ok(hit, 'satay must trip the peanut synonym scan');
  assert.equal(hit.severity, 'critical');
  assert.ok(lib.safeShip.blockingCodesOf(report).includes('ALLERGEN_DETECTED'));
});

test('CASE 9: fail-closed swap compliance (mealComplianceIssues) rejects allergen dishes', () => {
  const meal = { name: 'Chicken Satay', localName: null, ingredients: [{ item: 'peanut sauce', amount: '30g' }] };
  const issues = lib.auditEngine.mealComplianceIssues(meal, { allergies: ['nuts'], diet: 'omnivore' });
  assert.ok(issues.some((i) => /nuts/i.test(i)), 'satay must fail nut compliance');
});
