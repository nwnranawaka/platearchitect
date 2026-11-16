// ─────────────────────────────────────────────────────────────
// AUDIT 2026-11 Phase 4 — VULNERABLE-POPULATION GUARDS.
// A general-wellness product must never generate deficit or
// therapeutic-restriction targets for pregnancy/breastfeeding,
// minors (<18), underweight (BMI < 17.5) or kidney disease.
// These tests lock that contract on the REAL engine.
// ─────────────────────────────────────────────────────────────
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './helpers/harness.mjs';

const base = {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
  age: 30, gender: 'female', weightKg: 62, heightCm: 163, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
  deepScan: undefined, likedRecipes: [], cuisinePref: 'local',
};

test('baseline control: fat_loss applies the ~20% deficit', async () => {
  const { lib } = await boot();
  const t = lib.nasm.computeTargets({ ...base, pregnancy: 'no' });
  const bmr = lib.nasm.calcBMR(30, 'female', 62, 163);
  const tdee = Math.round(bmr * 1.55);
  assert.equal(t.calories, Math.max(Math.round(tdee * 0.8), Math.round(bmr * 1.1)));
});

test('pregnancy forces maintenance (no deficit) regardless of goal', async () => {
  const { lib } = await boot();
  const t = lib.nasm.computeTargets({ ...base, pregnancy: 'pregnant' });
  const bmr = lib.nasm.calcBMR(30, 'female', 62, 163);
  const tdee = Math.round(bmr * 1.55);
  assert.equal(t.calories, tdee);
  const notes = lib.nasm.targetAdjustNotes({ ...base, pregnancy: 'pregnant' });
  assert.ok(notes.some((n) => /Pregnancy/.test(n.note)), 'guard note present');
});

test('pregnancy + keto preference blocks ketogenic restriction', async () => {
  const { lib } = await boot();
  const t = lib.nasm.computeTargets({ ...base, pregnancy: 'pregnant', macroPref: 'keto' });
  assert.ok(t.carbs > 30, `carbs ${t.carbs} must exceed the 30 g keto clamp`);
  // keto control (not pregnant) stays inside the ketogenic band
  const ketoControl = lib.nasm.computeTargets({ ...base, pregnancy: 'no', macroPref: 'keto' });
  assert.ok(ketoControl.carbs <= 30, `control carbs ${ketoControl.carbs} ≤ 30`);
});

test('breastfeeding forces maintenance and adds lactation water', async () => {
  const { lib } = await boot();
  const t = lib.nasm.computeTargets({ ...base, pregnancy: 'breastfeeding' });
  const bmr = lib.nasm.calcBMR(30, 'female', 62, 163);
  assert.equal(t.calories, Math.round(bmr * 1.55));
  const control = lib.nasm.computeTargets({ ...base, pregnancy: 'no', goal: 'maintenance' });
  assert.equal(t.water, Math.round((control.water + 0.7) * 10) / 10);
});

test('minor (<18) never receives a deficit or keto clamp', async () => {
  const { lib } = await boot();
  const bmr = lib.nasm.calcBMR(16, 'female', 58, 160);
  const tdee = Math.round(bmr * 1.55);
  const t = lib.nasm.computeTargets({ ...base, age: 16, weightKg: 58, heightCm: 160, macroPref: 'keto', pregnancy: 'no' });
  assert.equal(t.calories, tdee);
  assert.ok(t.carbs > 30);
  assert.ok(t.protein <= 58 * 1.6 + 1, `protein ${t.protein} capped at 1.6 g/kg`);
});

test('underweight (BMI < 17.5) is held at maintenance — ED-risk guard', async () => {
  const { lib } = await boot();
  const bmr = lib.nasm.calcBMR(30, 'female', 45, 170); // BMI ≈ 15.6
  const tdee = Math.round(bmr * 1.55);
  const t = lib.nasm.computeTargets({ ...base, weightKg: 45, heightCm: 170, goal: 'fat_loss', pregnancy: 'no' });
  assert.equal(t.calories, tdee, 'no deficit under BMI 17.5');
  const notes = lib.nasm.targetAdjustNotes({ ...base, weightKg: 45, heightCm: 170, pregnancy: 'no' });
  assert.ok(notes.some((n) => /below the healthy range/.test(n.note)));
});

test('kidney disease holds maintenance with moderate protein (≤1.0 g/kg)', async () => {
  const { lib } = await boot();
  const kidneyScan = { energyPattern: null, mood: [], bodyHeat: null, digestion: [], exposome: [], conditions: ['kidney_disease'], recovery: null, cravings: null };
  const t = lib.nasm.computeTargets({ ...base, goal: 'muscle_gain', macroPref: 'high_protein', deepScan: kidneyScan, pregnancy: 'no' });
  const bmr = lib.nasm.calcBMR(30, 'female', 62, 163);
  assert.equal(t.calories, Math.round(bmr * 1.55), 'no surplus for kidney disease');
  assert.ok(t.protein <= Math.ceil(62 * 1.0), `protein ${t.protein} ≤ 1.0 g/kg`);
  const notes = lib.nasm.targetAdjustNotes({ ...base, deepScan: kidneyScan, pregnancy: 'no' });
  assert.ok(notes.some((n) => /Kidney disease/.test(n.note)));
});

test('kidney plans still build a clean audited week (maintenance persona)', async () => {
  const { boot } = await import('./helpers/harness.mjs');
  const { lib, generatePlan } = await boot();
  const kidneyScan = { energyPattern: null, mood: [], bodyHeat: null, digestion: [], exposome: [], conditions: ['kidney_disease'], recovery: null, cravings: null };
  const persona = { ...base, goal: 'maintenance', deepScan: kidneyScan, pregnancy: 'no' };
  const { plan, targets } = await generatePlan(persona);
  const answers = { ...persona, deepScan: kidneyScan };
  const strategy = lib.vitalSignals.buildNutritionStrategy(kidneyScan, answers, null);
  const { audit } = await lib.auditEngine.auditAndRepairPlan(
    plan.days, answers, targets, { budgetMs: 1000, aiAudit: false }, strategy,
  );
  assert.equal(audit.passed, true, `passed=false score=${audit.score} issues=${JSON.stringify(audit.deterministic?.issues?.slice(0, 3))}`);
});
