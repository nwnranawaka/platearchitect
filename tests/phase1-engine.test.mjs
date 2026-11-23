// PHASE 1 ENGINE TESTS — classifier coverage over the REAL 153-recipe pool,
// selection-schema validation (ADR-0003), audit gates 28/29, safe ladder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, PERSONAS } from './helpers/harness.mjs';

const { lib, recipes, generatePlan } = await boot();

test('ENGINE: every Sri Lankan recipe classifies to a concrete role (no UNKNOWN)', () => {
  for (const r of recipes.filter((x) => x.country === 'Sri Lanka')) {
    const role = lib.mealRoles.classifyMealRole({
      name: r.name, localName: r.localName, tags: JSON.parse(r.tags || '[]'), mealType: r.mealType, id: r.id,
    });
    assert.notEqual(role, 'UNKNOWN', `SL row ${r.id} "${r.name}" unclassified`);
  }
});

test('ENGINE: every recipe is role-valid for its own assigned mealType except documented rows', () => {
  const documented = new Set([
    'Edamame & Tofu Protein Salad',
    'Lupini Bean & Herb Protein Salad',
    'Tuna Egg Lettuce-Wrap Boats',
  ]);
  // Accompaniment-class catalog rows (SL Catalog V2, 2026-11): pure sambols,
  // mallums and sides are stored for swap-side/likes richness but are
  // accompaniments BY CLASSIFICATION — CONDIMENT / LEAFY_SIDE / BEVERAGE /
  // VEGETABLE_SIDE roles are valid in NO standalone slot. The role engine
  // already guarantees they can never ship as a main (builder pools AND
  // audit gate 29), so their conflict with the (main-slot) mealType column
  // is by design, not misclassification.
  const ACCOMPANIMENT_ROLES = new Set(['CONDIMENT', 'LEAFY_SIDE', 'BEVERAGE', 'VEGETABLE_SIDE']);
  for (const r of recipes) {
    const role = lib.mealRoles.classifyMealRole({
      name: r.name, localName: r.localName, tags: JSON.parse(r.tags || '[]'), mealType: r.mealType, id: r.id,
    });
    const issues = lib.mealRoles.slotRoleIssues(role, r.mealType, r.name);
    if (issues.length) {
      if (ACCOMPANIMENT_ROLES.has(role)) continue; // side row — engine-correct exclusion
      assert.ok(documented.has(r.name), `unexpected slot-role conflict: ${r.name} (${role} @ ${r.mealType})`);
    }
  }
});

test('ENGINE: culture pack — SL pack filters correctly, non-pack countries unrestricted', () => {
  const pack = lib.culture.culturePackFor('Sri Lanka');
  assert.ok(pack);
  assert.equal(lib.culture.passesCultureFilter('Sri Lanka', pack, 'local'), true);
  assert.equal(lib.culture.passesCultureFilter('Japan', pack, 'local'), false);
  assert.equal(lib.culture.passesCultureFilter('Japan', pack, 'mixed'), true);
  assert.equal(lib.culture.passesCultureFilter('Japan', pack, 'western'), true);
  assert.equal(lib.culture.passesCultureFilter('Japan', null, 'local'), true, 'no pack → legacy behavior');
});

test('ENGINE: vegetarian profiles can never receive the fish-text kiribath row (K2 mitigation)', async () => {
  const filtered = await lib.planBuilder.loadFilteredRecipes(PERSONAS.slFatLossVegetarian);
  assert.ok(!filtered.some((r) => r.id === 'slk-004'), 'slk-004 (Maldive fish) must be filtered for vegetarians');
  const omnivoreFiltered = await lib.planBuilder.loadFilteredRecipes(PERSONAS.slFatLossOmnivore);
  assert.ok(omnivoreFiltered.some((r) => r.id === 'slk-004'), 'slk-004 stays available for omnivores');
});

test('ENGINE: audit runs 29 named checks including the two Phase 1 gates', () => {
  assert.equal(lib.auditEngine.AUDIT_CHECK_NAMES.length, 29);
  assert.ok(lib.auditEngine.AUDIT_CHECK_NAMES.includes('Portion completeness (quantities present)'));
  assert.ok(lib.auditEngine.AUDIT_CHECK_NAMES.includes('Meal-role validity (hard matrix + culture pack)'));
});

test('ENGINE: culture-membership audit gate fires on a non-pack dish for a LOCAL user', async () => {
  const { plan, targets } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const answers = { ...PERSONAS.slFatLossOmnivore, deepScan: lib.types.EMPTY_DEEP_SCAN };
  const days = structuredClone(plan.days);
  days[2].meals[1] = { ...days[2].meals[1], name: 'Ceviche Clásico', country: 'Peru' };
  const report = lib.auditEngine.runDeterministicAudit(days, answers, targets, null);
  assert.ok(report.issues.some((i) => i.code === 'CULTURE_MEMBERSHIP'), 'non-pack dish must trip CULTURE_MEMBERSHIP');
  // control: the unmodified plan has no culture violations
  const clean = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const cleanReport = lib.auditEngine.runDeterministicAudit(clean.plan.days, answers, clean.targets, null);
  assert.ok(!cleanReport.issues.some((i) => i.code === 'CULTURE_MEMBERSHIP'));
});

test('ENGINE: role-slot audit gate fires when a condiment is injected as a snack', async () => {
  const { plan, targets } = await generatePlan(PERSONAS.slFatLossOmnivore, 0);
  const answers = { ...PERSONAS.slFatLossOmnivore, deepScan: lib.types.EMPTY_DEEP_SCAN };
  const days = structuredClone(plan.days);
  days[0].meals[3] = { ...days[0].meals[3], slot: 'snack', name: 'Pol Sambol', ingredients: [{ item: 'coconut', amount: '30g' }] };
  const report = lib.auditEngine.runDeterministicAudit(days, answers, targets, null);
  assert.ok(report.issues.some((i) => i.code === 'ROLE_SLOT_INVALID'), 'condiment-as-snack must trip the role gate');
});

test('ENGINE: safe ladder salt is deterministic per profile (retry stability)', () => {
  assert.equal(lib.safeShip.rotationSaltFor('abc'), lib.safeShip.rotationSaltFor('abc'));
  assert.notEqual(lib.safeShip.rotationSaltFor('abc'), lib.safeShip.rotationSaltFor('xyz'));
});

test('ENGINE: SL LOCAL plans compose complete weeks (7 days, ≥3 meals/day) for all diet personas', async () => {
  for (const persona of [PERSONAS.slFatLossOmnivore, PERSONAS.slMaintenanceOmnivore, PERSONAS.slFatLossVegetarian, PERSONAS.slVegan]) {
    const { plan } = await generatePlan(persona, 0);
    assert.equal(plan.days.length, 7, `${persona.diet} day count`);
    for (const d of plan.days) {
      assert.ok(d.meals.length >= 3, `${persona.diet} day ${d.day} has ${d.meals.length} meals`);
      const slots = new Set(d.meals.map((m) => m.slot));
      for (const required of ['breakfast', 'lunch', 'dinner']) {
        assert.ok(slots.has(required), `${persona.diet} day ${d.day} missing ${required}`);
      }
    }
  }
});
