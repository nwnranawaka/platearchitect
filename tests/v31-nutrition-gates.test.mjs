// V3.1 NUTRITION GATES — quantitative adherence fixtures (before/after the
// protein pool expansion + energy-expressibility cap + protein-aware repair).
// Before (2026-10-21, 153-recipe pool): SL fat-loss omnivore delivered
// 73–104 g vs 156 g target → PROTEIN_BAND majors every day (the 24/29 and
// 26/29 states in the demo video / release report).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, generatePlan } = await boot();
const { EMPTY_DEEP_SCAN } = lib.types;

async function auditFor(persona, salt) {
  const { plan, targets } = await generatePlan(persona, salt);
  const answers = { ...persona, deepScan: persona.deepScan ?? EMPTY_DEEP_SCAN };
  const strategy = lib.vitalSignals.buildNutritionStrategy(answers.deepScan, answers, null);
  const { audit } = await lib.auditEngine.auditAndRepairPlan(
    plan.days, answers, targets, { budgetMs: 1000, aiAudit: false }, strategy,
  );
  return { plan, targets, audit };
}

test('V3.1: SL maintenance omnivore plan PASSES the audit cleanly (0 majors)', async () => {
  const { audit } = await auditFor(PERSONAS.slMaintenanceOmnivore, 7);
  assert.equal(audit.passed, true, `passed=false score=${audit.score} issues=${JSON.stringify(audit.deterministic?.issues?.slice(0, 3))}`);
  const majors = (audit.deterministic?.issues ?? []).filter((i) => i.severity === 'major');
  assert.equal(majors.length, 0);
});

test('V3.1: SL fat-loss omnivore protein delivery materially improved (≥90 g/day vs 73–104 before)', async () => {
  const { plan, targets } = await auditFor(PERSONAS.slFatLossOmnivore, 0);
  for (const d of plan.days) {
    assert.ok(
      d.totals.protein >= 90,
      `day ${d.day} protein ${d.totals.protein}g fell below the V3.1 floor (pre-V3.1 range was 73–104g)`,
    );
  }
  assert.ok(targets.protein <= Math.floor((targets.calories * 0.35) / 4) + 1, 'target respects the 35% energy cap');
});

test('V3.1: no critical/blocking findings on any SL persona (safety classes stay clean)', async () => {
  for (const persona of Object.values(PERSONAS)) {
    const { audit } = await auditFor(persona, 3);
    const blocking = (audit.deterministic?.issues ?? []).filter((i) =>
      ['ALLERGEN_DETECTED', 'DIET_VIOLATION', 'SAFETY_CALORIE_FLOOR', 'TARGET_SAFETY', 'PROTEIN_SAFETY'].includes(i.code),
    );
    assert.equal(blocking.length, 0, `${JSON.stringify(persona.country)} persona: ${blocking.map((b) => b.message).join('; ')}`);
  }
});

test('V3.1: high-protein pool expansion rows are present, local and macro-consistent', async () => {
  const { recipes } = await boot();
  const rows = recipes.filter((r) => /^slk-p\d+$/.test(r.id));
  assert.ok(rows.length >= 16, `expected ≥16 anchor rows, got ${rows.length}`);
  for (const r of rows) {
    assert.equal(r.country, 'Sri Lanka');
    assert.ok(r.protein >= 15, `${r.id} protein ${r.protein}`);
    assert.ok(JSON.parse(r.tags).includes('high_protein'), `${r.id} missing high_protein tag`);
    const kcalFromMacros = 4 * r.protein + 4 * r.carbs + 9 * r.fat;
    assert.ok(Math.abs(kcalFromMacros - r.calories) <= 2, `${r.id}: kcal ${r.calories} vs macros ${kcalFromMacros}`);
  }
});
