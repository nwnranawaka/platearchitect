/**
 * Seed runner: populates the global recipe database + scarcity state.
 * Run: bun scripts/seed/seed.ts
 */
import { PrismaClient } from '@prisma/client';
import { RECIPES_P1, SeedRecipe } from './recipes-p1';
import { RECIPES_P2 } from './recipes-p2';

const db = new PrismaClient();

async function main() {
  const recipes: SeedRecipe[] = [...RECIPES_P1, ...RECIPES_P2];
  console.log(`Seeding ${recipes.length} global recipes...`);

  await db.recipe.deleteMany({});
  for (const r of recipes) {
    await db.recipe.create({
      data: {
        name: r.name,
        localName: r.localName ?? null,
        country: r.country,
        cuisine: r.cuisine,
        mealType: r.mealType,
        diet: r.diet,
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fat: r.fat,
        fiber: r.fiber ?? 0,
        prepMinutes: r.prepMinutes,
        ingredients: JSON.stringify(r.ingredients.map(([item, amount]) => ({ item, amount }))),
        instructions: JSON.stringify(r.instructions),
        tags: JSON.stringify(r.tags),
        emoji: r.emoji,
        tempFit: r.tempFit,
      },
    });
  }

  await db.scarcityState.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton', totalSpots: 500, claimed: 376 },
  });

  const count = await db.recipe.count();
  const scarcity = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
  console.log(`✅ Seeded ${count} recipes across ${new Set(recipes.map(r => r.country)).size} countries`);
  console.log(`✅ Scarcity state: ${scarcity?.claimed}/${scarcity?.totalSpots} claimed`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
