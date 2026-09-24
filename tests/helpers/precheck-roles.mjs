// Pre-check: classifier over the real 153-row pool (harness dry run).
import { buildLib, installDbStub, loadRecipeSnapshot } from './harness.mjs';

const recipes = loadRecipeSnapshot();
installDbStub(recipes);
const { mealRoles } = await buildLib();

const dist = {};
const unknownSL = [];
const invalidForOwnSlot = [];
for (const r of recipes) {
  const role = mealRoles.classifyMealRole({ name: r.name, localName: r.localName, tags: JSON.parse(r.tags || '[]'), mealType: r.mealType, id: r.id });
  dist[role] = (dist[role] ?? 0) + 1;
  if (role === 'UNKNOWN' && r.country === 'Sri Lanka') unknownSL.push(`${r.id} ${r.name}`);
  const issues = mealRoles.slotRoleIssues(role, r.mealType, r.name);
  if (issues.length) invalidForOwnSlot.push(`${r.mealType.padEnd(9)} ${role.padEnd(15)} ${r.name}`);
}
console.log('ROLE DISTRIBUTION:', JSON.stringify(dist, null, 1));
console.log('\nSL rows with UNKNOWN role (want 0):', unknownSL.length);
unknownSL.forEach((x) => console.log('  ?', x));
console.log('\nRows INVALID for their own assigned slot (want 0 — else pool shrinks):', invalidForOwnSlot.length);
invalidForOwnSlot.forEach((x) => console.log('  !', x));

// spot golden checks
const cls = (n, mt) => mealRoles.classifyMealRole({ name: n, mealType: mt });
const checks = [
  ['Pol Sambol', 'snack', 'CONDIMENT'],
  ['Gotukola Sambol', 'snack', 'LEAFY_SIDE'],
  ['Gotu Kola Sambol & Chickpea Salad', 'lunch', 'COMPOSITE_MEAL'],
  ['Pol & Seeni Sambol Sandwich', 'snack', 'SNACK'],
  ['Mung Wadei Breakfast Plate', 'breakfast', 'BREAKFAST_MAIN'],
  ['Curd & Kithul Treacle Cup', 'breakfast', 'SNACK'],
  ['Red Rice & Kadala Curry Plate', 'lunch', 'COMPOSITE_MEAL'],
  ['Kiribath with Lunu Miris', 'breakfast', 'COMPOSITE_MEAL'],
  ['Ceviche Clásico', 'lunch', 'PROTEIN_MAIN'],
  ['Seasonal Fruit Bowl (Papaya · Banana · Mango)', 'snack', 'SNACK'],
  ['Ulundu Wadei (2)', 'snack', 'SNACK'],
];
for (const [n, mt, want] of checks) {
  const got = cls(n, mt);
  console.log(got === want ? ' ok ' : ' FAIL', `${n} → ${got} (want ${want})`);
}
