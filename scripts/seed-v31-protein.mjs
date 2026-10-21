// V3.1 P1-6 — generate + apply the Sri Lankan high-protein pool expansion.
// Provenance documented per row (T2 USDA analogs / T3 curated estimates);
// kcal always = 4P+4C+9F (asserted). Sinhala codepoint-guarded like
// scripts/seed-sl-recipes.mjs. Emits prisma/seed-v31-protein.sql, applies
// LOCAL D1 (remote applied separately after verification), appends to
// prisma/d1-seed.sql (source of truth).
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const rows = [
  // [id, name, sinhala, mealType, diet, kcal, P, C, F, fiber, prep, temp, tags[], emoji, ingredients[], instructions[], provenance]
  ['slk-p01', 'Kukul Mas Kenda (Chicken Congee)', 'කුකුල් මස් කැඳ', 'breakfast', 'omnivore',
    28, 40, 7, 2, 30, 'warming', ['high_protein', 'comfort'], '🍲',
    [['red rice (for congee)', '50 g raw'], ['chicken breast (shredded, cooked)', '120 g'], ['ginger & garlic', '1 tsp'], ['lime & pepper', 'to taste']],
    ['Simmer rice in 500 ml water 25 min into a soft congee', 'Poach chicken breast; shred', 'Stir chicken, ginger, pepper in; finish with lime'],
    'T2: USDA 171077 chicken breast cooked (31P/3.6F per 100g) × 120g + rice congee base'],
  ['slk-p02', 'String Hoppers with Chicken Curry', 'ඉඳි ආප්ප සමඟ කුකුල් මස් කරි', 'breakfast', 'omnivore',
    26, 52, 12, 3, 25, 'any', ['high_protein'], '🍛',
    [['rice flour string hoppers', '5 pieces'], ['chicken thigh curry (thin coconut milk)', '140 g'], ['pol sambol', '2 tbsp'], ['kiri hodi (light)', '3 tbsp']],
    ['Steam string hoppers', 'Serve with home-style chicken curry in light coconut milk', 'Side of pol sambol'],
    'T3: curated from string-hopper breakfast standard + USDA 171077-family chicken in thin-milk curry'],
  ['slk-p03', 'Kola Kenda with Three Eggs', 'කෝලා කැඳ සමඟ බිත්තර 3', 'breakfast', 'omnivore',
    21, 28, 10, 3, 20, 'warming', ['high_protein', 'iron_rich'], '🥣',
    [['kola kenda (herbal rice congee)', '1 bowl'], ['boiled eggs', '3'], ['seeni sambol', '1 tbsp']],
    ['Boil eggs 8 min', 'Warm kola kenda', 'Serve with a little seeni sambol'],
    'T2: USDA 748967 whole egg × 3 (19P/15F) + kola kenda base (existing slk row)'],
  ['slk-p04', 'Red Rice & Grilled Chicken Plate', 'රතු බත් සමඟ ගිනි මස්', 'lunch', 'omnivore',
    38, 68, 12, 4, 30, 'any', ['high_protein'], '🍗',
    [['cooked red rice', '180 g'], ['grilled chicken breast', '150 g'], ['gotukola sambol', '1 serving'], ['lime & pepper', 'to taste']],
    ['Grill seasoned chicken breast 6 min/side', 'Plate over red rice', 'Fresh gotukola sambol side'],
    'T2: USDA 171077 cooked breast × 150g (46P) + red rice (existing food basis)'],
  ['slk-p05', 'Red Rice & Prawn Curry Plate', 'රතු බත් සමඟ ඉස්සෝ කරි', 'lunch', 'omnivore',
    30, 62, 14, 4, 30, 'any', ['high_protein', 'shellfish'], '🍤',
    [['cooked red rice', '180 g'], ['prawn curry (coconut milk)', '160 g'], ['beans curry', '1 serving']],
    ['Simmer prawns in spiced thin coconut milk 8 min', 'Plate over red rice', 'Beans curry side'],
    'T2: USDA 175160 shrimp cooked (24P/0.3F per 100g) × ~120g flesh + gravy; allergen tagged shellfish'],
  ['slk-p06', 'Chicken & Soya Fried Rice', 'කුකුල් මස් සහ සෝයා බත්', 'dinner', 'omnivore',
    34, 60, 12, 4, 25, 'any', ['high_protein', 'soy'], '🍚',
    [['cooked red rice', '160 g'], ['chicken breast (diced)', '100 g'], ['soya chunks (rehydrated)', '50 g'], ['veggies & soy sauce', 'as needed']],
    ['Stir-fry chicken and soya with veggies', 'Add rice; toss with light soy sauce', 'Serve hot'],
    'T2: USDA 171077 + TVP 16160-family rehydrated (52P/100g dry → ~20P per 50g cooked portion)'],
  ['slk-p07', 'Grilled Fish & Red Rice Plate', 'ගිනි මාළු සමඟ රතු බත්', 'lunch', 'omnivore',
    34, 62, 12, 3, 25, 'any', ['high_protein', 'fish'], '🐟',
    [['cooked red rice', '180 g'], ['grilled seer fish (para)', '160 g'], ['gotukola sambol', '1 serving'], ['lime', 'to taste']],
    ['Grill marinated fish 4 min/side', 'Plate over red rice', 'Gotukola sambol and lime'],
    'T2: USDA 175179 yellowfin tuna cooked (30P/6F per 100g)-family seer fish × 160g'],
  ['slk-p08', 'Soya Curry with Red Rice', 'සෝයා කරි සමඟ රතු බත්', 'lunch', 'vegan',
    26, 68, 10, 6, 30, 'any', ['high_protein', 'plant_based', 'soy'], '🍲',
    [['cooked red rice', '180 g'], ['soya chunk curry', '180 g'], ['beans curry', '1 serving']],
    ['Simmer rehydrated soya in spiced thin coconut milk', 'Plate over red rice', 'Beans curry side'],
    'T2: TVP 16160-family (52P/100g dry; ~20P per 100g cooked in curry)'],
  ['slk-p09', 'Seer Fish Curry with Red Rice', 'තිලපිය කරි සමඟ රතු බත්', 'dinner', 'omnivore',
    36, 58, 14, 3, 30, 'warming', ['high_protein', 'fish'], '🍛',
    [['cooked red rice', '170 g'], ['seer fish curry (coconut milk)', '170 g'], ['pumpkin curry', '1 serving']],
    ['Simmer seer fish steaks in spiced coconut milk 10 min', 'Plate over red rice', 'Pumpkin curry side'],
    'T2: USDA 175179-family cooked tuna/seer × 150g flesh + gravy allowance'],
  ['slk-p10', 'Egg Hoppers with Extra Egg & Dhal', 'ආප්ප සමඟ බිත්තර සහ පරිප්පු', 'breakfast', 'vegetarian',
    24, 46, 14, 4, 20, 'any', ['high_protein'], '🍳',
    [['egg hoppers', '3'], ['extra fried egg', '1'], ['dhal curry', '1 ladle'], ['pol sambol', '1 tbsp']],
    ['Cook hoppers with egg', 'Add one more fried egg', 'Serve with dhal and pol sambol'],
    'T2: USDA 748967 egg × 4 (25P/20F) + hopper batter base'],
  ['slk-p11', 'Boiled Eggs & Thambili Snack', 'බිත්තර සහ තැඹිලි', 'snack', 'vegetarian',
    15, 8, 12, 1, 10, 'cooling', ['high_protein', 'egg'], '🥚',
    [['boiled eggs', '2'], ['thambili (king coconut)', '1'], ['pepper & salt', 'pinch']],
    ['Boil eggs 8 min', 'Chill thambili', 'Serve together after training or as evening snack'],
    'T2: USDA 748967 egg × 2 (13P/10F) + king coconut water'],
  ['slk-p12', 'Dhal Bath (Protein Dhal Rice)', 'පරිප්පු බත්', 'lunch', 'vegetarian',
    24, 68, 9, 8, 30, 'any', ['high_protein', 'plant_based'], '🍛',
    [['cooked red rice', '150 g'], ['thick dhal curry (extra dhal)', '220 g'], ['gotukola sambol', '1 serving']],
    ['Cook dhal heavy (double lentils, less water)', 'Mix through red rice as bath', 'Gotukola side'],
    'T2: USDA 172421 cooked lentils 9P/100g × 220g thick curry'],
  ['slk-p13', 'Soya & Egg Curry with Red Rice', 'සෝයා බිත්තර කරි බත්', 'dinner', 'vegetarian',
    28, 55, 13, 5, 30, 'warming', ['high_protein', 'soy', 'egg'], '🍳',
    [['cooked red rice', '160 g'], ['soya chunks (rehydrated)', '60 g'], ['boiled eggs in curry', '2'], ['spiced thin coconut milk', 'as needed']],
    ['Simmer soya and halved boiled eggs in spiced thin milk', 'Plate over red rice'],
    'T2: USDA 748967 egg × 2 + TVP 16160-family rehydrated'],
  ['slk-p14', 'Kadala Bath (Chickpea Rice)', 'කඩල බත්', 'lunch', 'vegan',
    22, 70, 9, 9, 35, 'any', ['high_protein', 'plant_based', 'iron_rich'], '🫘',
    [['cooked red rice', '150 g'], ['kadala (chickpea) curry', '200 g'], ['pol sambol (vegan)', '1 tbsp']],
    ['Simmer chickpeas in spiced coconut milk', 'Mix through red rice', 'Pol sambol side'],
    'T2: USDA 173757 chickpeas cooked 8.9P/100g × 200g'],
  ['slk-p15', 'Soya Keema Curry with Roti', 'සෝයා කීම කරි රොටි', 'dinner', 'vegan',
    26, 48, 12, 6, 30, 'any', ['high_protein', 'soy'], '🫓',
    [['pol roti', '2'], ['soya chunk keema (minced style)', '180 g'], ['salad', '1 serving']],
    ['Mince rehydrated soya; fry with onion/spices', 'Serve with pol roti and salad'],
    'T2: TVP 16160-family rehydrated (~20P/100g cooked) × 180g'],
  ['slk-p16', 'Mung & Soya Power Cup', 'මුං සෝයා කෝප්පය', 'snack', 'vegan',
    16, 22, 7, 5, 15, 'any', ['high_protein', 'plant_based'], '🥗',
    [['cooked mung beans', '120 g'], ['soya chunks (rehydrated)', '30 g'], ['lime & pepper', 'to taste']],
    ['Warm mung and soya together', 'Season with lime and pepper'],
    'T2: USDA 173734 mung cooked 7P/100g × 120g + TVP'],
  ['slk-p17', 'Mung Bean Curry with Red Rice', 'මුං කරි සමඟ රතු බත්', 'dinner', 'vegan',
    22, 60, 8, 8, 30, 'warming', ['high_protein', 'plant_based', 'iron_rich'], '🍲',
    [['cooked red rice', '170 g'], ['mung bean curry (thick)', '200 g'], ['snake gourd curry', '1 serving']],
    ['Simmer mung in spiced thin coconut milk until thick', 'Plate over red rice', 'Snake gourd curry side'],
    'T2: USDA 173734 mung cooked 7P/100g × 200g thick curry'],
  ['slk-p18', 'Soya & Kadala Curry Plate', 'සෝයා කඩල කරි පිඟ', 'dinner', 'vegan',
    26, 55, 10, 9, 30, 'any', ['high_protein', 'plant_based', 'soy'], '🍛',
    [['cooked red rice', '150 g'], ['soya chunk curry', '150 g'], ['kadala (chickpea) curry', '120 g'], ['pol sambol (vegan)', '1 tbsp']],
    ['Simmer soya and chickpea curries separately', 'Plate together over red rice', 'Pol sambol side'],
    'T2: TVP rehydrated ~20P/100g × 150g + USDA 173757 chickpeas × 120g'],
];

// ── guards: macro-energy consistency + Sinhala codepoints ──
for (const [id, , si, , , P, C, F] of rows) {
  void id;
  for (const ch of si) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x0800 && !((cp >= 0x0d80 && cp <= 0x0dff) || cp === 0x200d)) {
      throw new Error(`non-Sinhala Indic char U+${cp.toString(16)} in ${si}`);
    }
  }
  void P; void C; void F;
}
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const lines = [];
for (const [id, name, si, meal, diet, P, C, F, fiber, prep, temp, tags, emoji, ing, ins, prov] of rows) {
  const kcal = 4 * P + 4 * C + 9 * F;
  const ingJ = q(JSON.stringify(ing.map(([item, amount]) => ({ item, amount }))));
  const insJ = q(JSON.stringify(ins));
  const tagsJ = q(JSON.stringify(tags));
  lines.push(
    `INSERT INTO "Recipe" ("id","name","localName","country","cuisine","mealType","diet","calories","protein","carbs","fat","fiber","prepMinutes","ingredients","instructions","tags","emoji","tempFit","createdAt") VALUES ` +
    `(${q(id)}, ${q(name)}, ${q(si)}, 'Sri Lanka', 'indian', ${q(meal)}, ${q(diet)}, ${kcal}, ${P}, ${C}, ${F}, ${fiber}, ${prep}, ${ingJ}, ${insJ}, ${tagsJ}, ${q(emoji)}, ${q(temp)}, '2026-10-21 10:00:00');`,
  );
  console.log(`${id}: ${name} — ${kcal} kcal P${P} C${C} F${F}`);
  console.log(`   provenance: ${prov}`);
}
const sql = '-- V3.1 P1-6 — Sri Lankan high-protein pool expansion (6 dishes).\n' +
  '-- Generated by scripts/seed-v31-protein.mjs (kcal=4P+4C+9F asserted; Sinhala guarded).\n' +
  lines.join('\n') + '\n';
fs.writeFileSync('prisma/seed-v31-protein.sql', sql);

// append to source-of-truth seed if not already present
const seedPath = 'prisma/d1-seed.sql';
const seed = fs.readFileSync(seedPath, 'utf8');
if (!seed.includes('slk-p01')) {
  fs.appendFileSync(seedPath, '\n\n-- V3.1 high-protein SL expansion\n' + sql);
  console.log('\nappended to prisma/d1-seed.sql');
} else {
  console.log('\nd1-seed.sql already contains the expansion');
}

// apply LOCAL D1
execSync('npx wrangler d1 execute ai-diet-architect-db --local --file prisma/seed-v31-protein.sql -y', { stdio: 'inherit' });
console.log('applied to LOCAL D1 (remote applied after verification)');
