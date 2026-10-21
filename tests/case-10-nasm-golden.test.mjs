// CASE 10 (mandatory): legacy NASM target calculations remain regression-
// tested with golden vectors — ANY change to nasm.ts that moves a number
// fails this suite and requires an explicit ADR.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './helpers/harness.mjs';

const { lib } = await boot();

test('CASE 10: golden vector — M35 72kg maintenance sedentary balanced', () => {
  const t = lib.nasm.computeTargets({
    goal: 'maintenance', diet: 'omnivore', age: 35, gender: 'male',
    weightKg: 72, heightCm: 172, workoutFreq: 'sedentary', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced',
    cookingTime: 30, allergies: [], deepScan: lib.types.EMPTY_DEEP_SCAN,
  });
  // BMR 1625 → TDEE 1950 → target 1950; P146 C195 F65; water 2.5 L
  assert.deepEqual(t, { calories: 1950, protein: 146, carbs: 195, fat: 65, water: 2.5 });
});

test('CASE 10: golden vector — F42 78kg fat-loss, sleep-deprived high-stress (protein floor bump + V3.1 energy cap)', () => {
  const t = lib.nasm.computeTargets({
    goal: 'fat_loss', diet: 'omnivore', age: 42, gender: 'female',
    weightKg: 78, heightCm: 158, workoutFreq: '1_2', workoutType: 'mixed',
    sleepHours: 6, stressLevel: 'high', cyclePhase: null, macroPref: 'balanced',
    cookingTime: 40, allergies: [], deepScan: lib.types.EMPTY_DEEP_SCAN,
  });
  // BMR 1397; TDEE 1921; ×0.8 = 1537; floor-lifted P156 (1.8+0.2 g/kg), then
  // the V3.1 ENERGY-EXPRESSIBILITY cap (35% of kcal = 134 g — 40 g protein per
  // 100 kcal cannot be delivered by real plates inside the audited band)
  // reassigns 88 kcal to C+13 / F+4 → P134 C134 F52.
  assert.deepEqual(t, { calories: 1537, protein: 134, carbs: 134, fat: 52, water: 2.7 });
});

test('CASE 10 (V3.1): protein never exceeds 35% of target calories (energy expressibility)', () => {
  for (const diet of ['omnivore', 'vegetarian', 'vegan', 'pescatarian', 'halal']) {
    for (const goal of ['fat_loss', 'muscle_gain', 'maintenance']) {
      const t = lib.nasm.computeTargets({
        goal, diet, age: 35, gender: 'male',
        weightKg: 90, heightCm: 178, workoutFreq: 'sedentary', workoutType: 'mixed',
        sleepHours: 5, stressLevel: 'high', cyclePhase: null, macroPref: 'balanced',
        cookingTime: 30, allergies: [], deepScan: lib.types.EMPTY_DEEP_SCAN,
      });
      assert.ok(
        t.protein * 4 <= Math.ceil(t.calories * 0.35) + 4,
        `${diet}/${goal}: protein ${t.protein}g = ${Math.round((t.protein * 4 / t.calories) * 100)}% of ${t.calories} kcal`,
      );
    }
  }
});

test('CASE 10: golden vector — vegan protein cap (F28 60kg fat-loss) reassigns surplus to carbs/fat', () => {
  const t = lib.nasm.computeTargets({
    goal: 'fat_loss', diet: 'vegan', age: 28, gender: 'female',
    weightKg: 60, heightCm: 163, workoutFreq: '1_2', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced',
    cookingTime: 45, allergies: [], deepScan: lib.types.EMPTY_DEEP_SCAN,
  });
  // target 1450; split P145 > vegan cap 102 → P102; surplus 172 kcal → C+26, F+8
  assert.deepEqual(t, { calories: 1450, protein: 102, carbs: 142, fat: 53, water: 2.1 });
});

test('CASE 10: golden vector — keto cap clamps carbs ≤ 30 g', () => {
  const t = lib.nasm.computeTargets({
    goal: 'fat_loss', diet: 'keto', age: 40, gender: 'male',
    weightKg: 90, heightCm: 180, workoutFreq: 'sedentary', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'keto',
    cookingTime: 30, allergies: [], deepScan: lib.types.EMPTY_DEEP_SCAN,
  });
  assert.ok(t.carbs <= 30, `keto carbs ${t.carbs} must be ≤30`);
});

test('CASE 10: heat water bonus unchanged (WHO protocol)', () => {
  assert.equal(lib.nasm.heatWaterBonusL(28), 0);
  assert.equal(lib.nasm.heatWaterBonusL(29), 0.4);
  assert.equal(lib.nasm.heatWaterBonusL(31), 0.7);
  assert.equal(lib.nasm.heatWaterBonusL(33), 1.0);
  assert.equal(lib.nasm.heatWaterBonusL(36), 1.5);
});
