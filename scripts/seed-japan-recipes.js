// Seeds 8 everyday Japanese recipes so DB-fallback days honor the
// "strictly local foods" promise for Japan profiles.
// Usage: node scripts/seed-japan-recipes.js
/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

const RECIPES = [
  {
    name: 'Grilled Salmon Shokado Bento', localName: '鮭の焼き弁当', country: 'Japan', cuisine: 'asian',
    mealType: 'lunch', diet: 'pescatarian', calories: 560, protein: 42, carbs: 38, fat: 24, fiber: 5, prepMinutes: 25,
    ingredients: [{ item: 'salmon fillet', amount: '150g' }, { item: 'cooked rice', amount: '180g' }, { item: 'broccoli', amount: '80g' }],
    instructions: ['Grill salmon 12 min with salt', 'Steam broccoli, serve over rice'],
    tags: ['high_protein', 'fish', 'omega3', 'cooling'], emoji: '🍣', tempFit: 'any',
  },
  {
    name: 'Chicken Oyakodon', localName: '親子丼', country: 'Japan', cuisine: 'asian',
    mealType: 'dinner', diet: 'omnivore', calories: 620, protein: 45, carbs: 62, fat: 18, fiber: 3, prepMinutes: 20,
    ingredients: [{ item: 'chicken thigh', amount: '140g' }, { item: 'egg', amount: '2' }, { item: 'onion', amount: '60g' }],
    instructions: ['Simmer chicken and onion in dashi', 'Add egg, pour over rice'],
    tags: ['high_protein', 'egg'], emoji: '🍲', tempFit: 'warming',
  },
  {
    name: 'Tofu & Seaweed Miso Soup Set', localName: '豆腐とわかめの味噌汁定食', country: 'Japan', cuisine: 'asian',
    mealType: 'breakfast', diet: 'vegan', calories: 380, protein: 22, carbs: 48, fat: 10, fiber: 8, prepMinutes: 15,
    ingredients: [{ item: 'silken tofu', amount: '150g' }, { item: 'wakame seaweed', amount: '5g' }, { item: 'miso paste', amount: '20g' }],
    instructions: ['Simmer tofu and wakame in dashi', 'Stir in miso off heat, serve with rice'],
    tags: ['high_fiber', 'probiotic', 'vegan'], emoji: '🍜', tempFit: 'warming',
  },
  {
    name: 'Saba Shioyaki Teishoku', localName: '鯖の塩焼き定食', country: 'Japan', cuisine: 'asian',
    mealType: 'dinner', diet: 'pescatarian', calories: 590, protein: 44, carbs: 42, fat: 26, fiber: 5, prepMinutes: 25,
    ingredients: [{ item: 'mackerel fillet', amount: '160g' }, { item: 'cooked rice', amount: '170g' }, { item: 'cabbage salad', amount: '80g' }],
    instructions: ['Salt mackerel, grill 12 min', 'Serve with rice and shredded cabbage'],
    tags: ['high_protein', 'fish', 'omega3'], emoji: '🐟', tempFit: 'any',
  },
  {
    name: 'Cold Somen Noodles with Egg', localName: '冷やしそうめん', country: 'Japan', cuisine: 'asian',
    mealType: 'lunch', diet: 'vegetarian', calories: 450, protein: 20, carbs: 68, fat: 10, fiber: 4, prepMinutes: 12,
    ingredients: [{ item: 'somen noodles', amount: '160g' }, { item: 'egg', amount: '1' }, { item: 'cucumber', amount: '50g' }],
    instructions: ['Boil somen, chill in ice water', 'Top with cucumber and egg'],
    tags: ['cooling', 'egg', 'vegetarian'], emoji: '🍧', tempFit: 'cooling',
  },
  {
    name: 'Natto & Rice Power Bowl', localName: '納豆ごはん', country: 'Japan', cuisine: 'asian',
    mealType: 'breakfast', diet: 'omnivore', calories: 420, protein: 24, carbs: 58, fat: 9, fiber: 7, prepMinutes: 8,
    ingredients: [{ item: 'natto', amount: '1 pack' }, { item: 'cooked rice', amount: '180g' }, { item: 'spring onion', amount: '20g' }],
    instructions: ['Stir natto until sticky', 'Pile on hot rice with spring onion'],
    tags: ['probiotic', 'high_fiber', 'iron_rich'], emoji: '🍚', tempFit: 'any',
  },
  {
    name: 'Edamame & Tofu Protein Salad', localName: '枝豆豆腐サラダ', country: 'Japan', cuisine: 'asian',
    mealType: 'snack', diet: 'vegan', calories: 260, protein: 18, carbs: 16, fat: 12, fiber: 7, prepMinutes: 8,
    ingredients: [{ item: 'edamame', amount: '80g' }, { item: 'firm tofu', amount: '100g' }, { item: 'sesame dressing', amount: '15g' }],
    instructions: ['Cube tofu, shell edamame', 'Toss with sesame dressing'],
    tags: ['high_protein', 'soy', 'cooling', 'high_fiber'], emoji: '🥗', tempFit: 'cooling',
  },
  {
    name: 'Chicken & Vegetable Nimono', localName: '鶏肉と野菜の煮物', country: 'Japan', cuisine: 'asian',
    mealType: 'dinner', diet: 'omnivore', calories: 480, protein: 38, carbs: 34, fat: 16, fiber: 8, prepMinutes: 30,
    ingredients: [{ item: 'chicken breast', amount: '130g' }, { item: 'daikon radish', amount: '120g' }, { item: 'carrot', amount: '60g' }],
    instructions: ['Simmer daikon and carrot in dashi', 'Add chicken, cook through gently'],
    tags: ['high_protein', 'high_fiber'], emoji: '🍛', tempFit: 'warming',
  },
];

async function main() {
  let added = 0;
  for (const r of RECIPES) {
    const exists = await db.recipe.findFirst({ where: { name: r.name } });
    if (exists) continue;
    await db.recipe.create({
      data: {
        ...r,
        ingredients: JSON.stringify(r.ingredients),
        instructions: JSON.stringify(r.instructions),
        tags: JSON.stringify(r.tags),
      },
    });
    added++;
  }
  console.log(`added ${added} Japanese recipes (total recipes now: ${await db.recipe.count()})`);
  await db.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
