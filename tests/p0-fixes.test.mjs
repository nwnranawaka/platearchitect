import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLib } from './helpers/harness.mjs';
const { nasm, pricing, entitlement, safety } = await buildLib();
const base = { country:'Sri Lanka', city:'Colombo', diet:'omnivore', allergies:[], sleepHours:7, stressLevel:'low', cyclePhase:null, macroPref:'balanced', cookingTime:30 };
const A = {...base, goal:'fat_loss', age:34, gender:'female', weightKg:68, heightCm:160, workoutFreq:'sedentary', workoutType:'none'};
const B = {...base, goal:'fat_loss', age:45, gender:'male', weightKg:92, heightCm:175, workoutFreq:'3_4', workoutType:'strength'};
const C = {...base, goal:'maintenance', age:62, gender:'female', weightKg:58, heightCm:155, workoutFreq:'1_2', workoutType:'none'};
const D = {...base, goal:'muscle_gain', age:28, gender:'male', weightKg:80, heightCm:180, workoutFreq:'5_6', workoutType:'strength', allergies:['peanut']};
test('persona A bands', () => { const t=nasm.computeTargets(A); assert.ok(t.calories>=1245&&t.calories<=1319, t); assert.ok(t.protein>=82&&t.protein<=109, t); assert.equal(nasm.calcBMR(34,'female',68,160),1349); });
test('persona B bands', () => { const t=nasm.computeTargets(B); assert.ok(t.calories>=2274&&t.calories<=2480, t); assert.ok(t.protein>=110&&t.protein<=147, t); });
test('persona C bands', () => { const t=nasm.computeTargets(C); assert.ok(t.calories>=1408&&t.calories<=1556, t); assert.ok(t.protein>=58&&t.protein<=70, t); });
test('persona D bands', () => { const t=nasm.computeTargets(D); assert.ok(t.calories>=3308&&t.calories<=3528, t); assert.ok(t.protein>=112&&t.protein<=160, t); });
test('money minor units LKR', () => {
  assert.equal(pricing.amountMinorFor('annual'),1490000);
  assert.equal(pricing.amountMinorFor('monthly'),328000);
  assert.equal(pricing.amountMinorFor('lifetime'),6870500);
  assert.equal(pricing.OFFER.currency.toLowerCase(),'lkr');
});
test('hard stops', () => {
  assert.ok(safety.hardStopReason({...A, pregnancy:'pregnant'}));
  assert.ok(safety.hardStopReason({...A, age:17}));
  assert.ok(safety.hardStopReason({...B, medication:'insulin'}));
  assert.ok(safety.hardStopReason({...A, conditions:['kidney_disease']}));
  assert.equal(safety.hardStopReason(A), null);
});
test('entitlement expiry', () => {
  const now=new Date('2026-12-13T00:00:00Z');
  assert.equal(entitlement.resolveEntitlement({isPaid:true,planTier:'annual',currentPeriodEnd:'2026-12-01'},now),false);
  assert.equal(entitlement.resolveEntitlement({isPaid:true,planTier:'annual',currentPeriodEnd:'2027-12-01',subscriptionStatus:'cancelled'},now),true);
  assert.equal(entitlement.resolveEntitlement({isPaid:true,planTier:'lifetime'},now),true);
  assert.equal(entitlement.resolveEntitlement({isPaid:true},now),true); // legacy grandfather
  assert.match(entitlement.bankOrderRef('abc123'),/^PA-2026-\d{6}$/);
});
