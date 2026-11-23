// Full-pool role-conflict scan — classifies EVERY snapshot row with the real
// meal-roles engine and lists all invariant violators at once (the test only
// reveals one per run).
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

const { classifyMealRole, slotRoleIssues } = await import(
  pathToFileURL('src/lib/meal-roles.ts').href
);
const j = JSON.parse(fs.readFileSync('backups/local-d1-recipes-snapshot-2026-09-24.json', 'utf8'));
const ACCOMPANIMENT = new Set(['CONDIMENT', 'LEAFY_SIDE', 'BEVERAGE', 'VEGETABLE_SIDE']);

const bad = [];
for (const r of j.recipes) {
  const role = classifyMealRole({ name: r.name, localName: r.localName, tags: JSON.parse(r.tags || '[]'), mealType: r.mealType, id: r.id });
  const issues = slotRoleIssues(role, r.mealType, r.name);
  if (issues.length && !ACCOMPANIMENT.has(role)) {
    bad.push(`${r.id} [${role} @ ${r.mealType}] ${r.name.slice(0, 80)}`);
  }
}
console.log('total violators:', bad.length);
console.log(bad.join('\n'));
