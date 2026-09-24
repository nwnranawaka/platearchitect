// Meal-slot sanity audit — find dishes assigned to slots they don't belong in
// (sambols/condiments as snacks, heavy curries as breakfast, sweets as lunch).
const { spawnSync } = await import('node:child_process');
const q = spawnSync('npx wrangler d1 execute ai-diet-architect-db --remote --json --command "SELECT id, name, mealType, diet, calories, protein FROM Recipe ORDER BY mealType, name"', { encoding: 'utf8', timeout: 120_000, shell: true });
const rows = [...(q.stdout ?? '').matchAll(/"id":\s*"([^"]+)",\s*"name":\s*"([^"]+)",\s*"mealType":\s*"([^"]+)",\s*"diet":\s*"([^"]+)",\s*"calories":\s*(\d+),\s*"protein":\s*([\d.]+)/g)]
  .map((m) => ({ id: m[1], name: m[2], meal: m[3], diet: m[4], kcal: +m[5], protein: +m[6] }));
console.log('total recipes:', rows.length);
const flags = [];
for (const r of rows) {
  const n = r.name.toLowerCase();
  // condiments/sides must never be standalone snacks
  if (r.meal === 'snack' && /sambol(?!.*sandwich)|sambal(?!.*sandwich)|moju|mallum|lunu miris|katta|hodi|gravy|chutney/.test(n)) flags.push(['SNACK-CONDI', r]);
  // sweets as non-snack
  if (r.meal !== 'snack' && /kokis|kevum|aggala|halapa|banis|toffee|alfajor|dessert|cake|mochi/.test(n)) flags.push(['SWEET-NON-SNACK', r]);
  // heavy rice-plates as breakfast (SL breakfasts are OK but >650 kcal breakfast plates are odd)
  if (r.meal === 'breakfast' && r.kcal > 650) flags.push(['HEAVY-BREAKFAST', r]);
  // salads with <8g protein as lunch/dinner mains (weak meal)
  if ((r.meal === 'lunch' || r.meal === 'dinner') && /salad/.test(n) && r.protein < 8) flags.push(['WEAK-MAIN', r]);
}
for (const [kind, r] of flags) console.log(kind.padEnd(16), r.meal.padEnd(9), `${r.kcal}kcal P${r.protein}`, r.name, `(${r.id})`);
console.log('\nflagged:', flags.length);
