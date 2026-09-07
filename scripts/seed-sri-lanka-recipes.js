// Seeds 8 everyday Sri Lankan recipes so DB-fallback days honor the
// "strictly local foods" promise for Sri Lanka profiles (kola kenda,
// kiribath, parippu, ambul thiyal, hoppers...).
// Usage: node scripts/seed-sri-lanka-recipes.js
/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

const RECIPES = [
  {
    name: 'Kola Kenda Herbal Porridge Bowl', localName: 'කොළ කැඳ', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'breakfast', diet: 'vegan', calories: 320, protein: 14, carbs: 48, fat: 8, fiber: 9, prepMinutes: 20,
    ingredients: [{ item: 'raw red rice', amount: '60g' }, { item: 'gotu kola / moringa leaves', amount: '40g' }, { item: 'coconut milk', amount: '60ml' }, { item: 'king coconut honey', amount: '5g' }],
    instructions: ['Simmer red rice until soft (15 min)', 'Blend leaves with coconut milk, stir into rice off heat', 'Season with salt and a squeeze of lime'],
    tags: ['high_fiber', 'detox', 'iron_rich', 'vegan', 'warming'], emoji: '🥣', tempFit: 'warming',
  },
  {
    name: 'Kiribath with Pol Sambol', localName: 'කිරිබත්', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'breakfast', diet: 'vegan', calories: 420, protein: 9, carbs: 68, fat: 13, fiber: 4, prepMinutes: 35,
    ingredients: [{ item: 'raw white rice', amount: '100g' }, { item: 'coconut milk', amount: '100ml' }, { item: 'fresh coconut', amount: '30g' }, { item: 'chili, lime, red onion', amount: '25g' }],
    instructions: ['Cook rice in coconut milk until thick', 'Press into a tray, set, cut into diamonds', 'Mix pol sambol and serve alongside'],
    tags: ['vegetarian', 'comfort', 'warming'], emoji: '🍚', tempFit: 'warming',
  },
  {
    name: 'Parippu Dhal Curry with Red Rice', localName: 'පරිප්පු', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'lunch', diet: 'vegan', calories: 480, protein: 24, carbs: 72, fat: 10, fiber: 14, prepMinutes: 30,
    ingredients: [{ item: 'red lentils', amount: '90g' }, { item: 'cooked red rice', amount: '180g' }, { item: 'coconut milk', amount: '80ml' }, { item: 'curry leaves, cinnamon, turmeric', amount: '6g' }],
    instructions: ['Boil lentils with turmeric until soft', 'Temper onion, curry leaves and spices in coconut oil', 'Add coconut milk, simmer 5 min, serve over rice'],
    tags: ['high_fiber', 'plant_diverse', 'iron_rich', 'vegan'], emoji: '🍛', tempFit: 'warming',
  },
  {
    name: 'Ambul Thiyal Sour Fish Curry', localName: 'අම්බුල් තියල්', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'dinner', diet: 'pescatarian', calories: 420, protein: 46, carbs: 12, fat: 20, fiber: 3, prepMinutes: 35,
    ingredients: [{ item: 'tuna / kingfish cubes', amount: '180g' }, { item: 'goraka (garcinia)', amount: '10g' }, { item: 'black pepper, curry leaves', amount: '6g' }, { item: 'string hoppers or red rice', amount: '120g' }],
    instructions: ['Marinate fish with goraka and spice mix (20 min)', 'Simmer covered with curry leaves until gravy reduces', 'Rest 10 min — flavour deepens; serve with red rice'],
    tags: ['high_protein', 'fish', 'omega3', 'iron_rich'], emoji: '🐟', tempFit: 'any',
  },
  {
    name: 'Egg Hoppers with Kiri Hodi', localName: 'බිත්තර ආප්ප', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'dinner', diet: 'vegetarian', calories: 460, protein: 22, carbs: 56, fat: 16, fiber: 4, prepMinutes: 30,
    ingredients: [{ item: 'rice flour hopper batter', amount: '150g' }, { item: 'egg', amount: '1' }, { item: 'coconut milk gravy (kiri hodi)', amount: '100ml' }],
    instructions: ['Heat hopper pan, swirl batter, crack an egg into the centre', 'Cover and steam 3 min till lacy edges', 'Serve 2 hoppers with coconut milk curry'],
    tags: ['egg', 'vegetarian', 'comfort'], emoji: '🥞', tempFit: 'any',
  },
  {
    name: 'Chicken & Vegetable Curry (Home Style)', localName: 'කුකුල් මස් කරි', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'dinner', diet: 'omnivore', calories: 540, protein: 44, carbs: 46, fat: 20, fiber: 7, prepMinutes: 40,
    ingredients: [{ item: 'chicken breast cubes', amount: '160g' }, { item: 'pumpkin & beans', amount: '120g' }, { item: 'roasted curry powder', amount: '12g' }, { item: 'coconut milk', amount: '60ml' }, { item: 'red rice', amount: '150g' }],
    instructions: ['Temper onion, garlic, curry leaves and roasted curry powder', 'Add chicken, brown lightly, add vegetables and thin coconut milk', 'Simmer 20 min, finish with thick coconut milk, serve with red rice'],
    tags: ['high_protein', 'plant_diverse', 'warming'], emoji: '🍲', tempFit: 'warming',
  },
  {
    name: 'Gotu Kola Sambol & Chickpea Salad', localName: 'ගොටු කොල සම්බෝල', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'snack', diet: 'vegan', calories: 240, protein: 12, carbs: 28, fat: 9, fiber: 10, prepMinutes: 10,
    ingredients: [{ item: 'gotu kola leaves, finely shredded', amount: '40g' }, { item: 'boiled chickpeas', amount: '80g' }, { item: 'fresh coconut, scraped', amount: '20g' }, { item: 'lime, chili, red onion', amount: '20g' }],
    instructions: ['Toss gotu kola with coconut, onion, chili and lime', 'Fold in chickpeas, season with salt', 'Chill 5 min before serving'],
    tags: ['high_fiber', 'detox', 'plant_diverse', 'cooling', 'vegan'], emoji: '🥗', tempFit: 'cooling',
  },
  {
    name: 'King Coconut & Curd Power Cup', localName: 'තෙලි කිරි', country: 'Sri Lanka', cuisine: 'indian',
    mealType: 'snack', diet: 'vegetarian', calories: 220, protein: 11, carbs: 24, fat: 9, fiber: 3, prepMinutes: 5,
    ingredients: [{ item: 'buffalo curd', amount: '120g' }, { item: 'king coconut water & malai', amount: '80ml' }, { item: 'kithul treacle', amount: '8g' }],
    instructions: ['Spoon curd into a cup', 'Pour over chilled king coconut malai', 'Drizzle kithul treacle just before eating'],
    tags: ['probiotic', 'cooling', 'vegetarian'], emoji: '🥥', tempFit: 'cooling',
  },
];

async function main() {
  let added = 0;
  for (const r of RECIPES) {
    const exists = await db.recipe.findFirst({ where: { name: r.name, country: 'Sri Lanka' } });
    if (exists) continue;
    await db.recipe.create({ data: { ...r, ingredients: JSON.stringify(r.ingredients), instructions: JSON.stringify(r.instructions), tags: JSON.stringify(r.tags) } });
    added++;
  }
  const total = await db.recipe.count();
  console.log(`Sri Lanka seed: +${added} recipes · DB total ${total}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
