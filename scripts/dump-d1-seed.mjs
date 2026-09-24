// Regenerate prisma/d1-seed.sql from the REMOTE D1 via wrangler JSON export.
// Avoids Prisma entirely (engineType=client needs a driver adapter; the old
// dump script predated that). Usage: node scripts/dump-d1-seed.mjs
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const raw = execSync(
  'npx wrangler d1 execute ai-diet-architect-db --remote --json --command "SELECT id,name,localName,country,cuisine,mealType,diet,calories,protein,carbs,fat,fiber,prepMinutes,ingredients,instructions,tags,emoji,tempFit,createdAt FROM Recipe ORDER BY createdAt ASC"',
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
);
const recipes = JSON.parse(raw)[0].results;
const scarcityRaw = execSync(
  'npx wrangler d1 execute ai-diet-architect-db --remote --json --command "SELECT id,totalSpots,claimed,lifetimeSpots,lifetimeClaimed,campaignStart,updatedAt FROM ScarcityState WHERE id=\'singleton\'"',
  { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
);
const scarcity = JSON.parse(scarcityRaw)[0].results[0];

const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const lines = ['-- AI Diet Architect — D1 seed dump (recipes + scarcity singleton)'];
for (const r of recipes) {
  lines.push(
    `INSERT INTO "Recipe" ("id","name","localName","country","cuisine","mealType","diet","calories","protein","carbs","fat","fiber","prepMinutes","ingredients","instructions","tags","emoji","tempFit","createdAt") VALUES (${[
      q(r.id), q(r.name), r.localName ? q(r.localName) : 'NULL', q(r.country), q(r.cuisine),
      q(r.mealType), q(r.diet), r.calories, r.protein, r.carbs, r.fat, r.fiber, r.prepMinutes,
      q(r.ingredients), q(r.instructions), q(r.tags), q(r.emoji), q(r.tempFit), q(r.createdAt),
    ].join(', ')});`,
  );
}
if (scarcity) {
  lines.push(
    `INSERT INTO "ScarcityState" ("id","totalSpots","claimed","lifetimeSpots","lifetimeClaimed","campaignStart","updatedAt") VALUES (${[
      q(scarcity.id), scarcity.totalSpots, scarcity.claimed, scarcity.lifetimeSpots,
      scarcity.lifetimeClaimed, q(scarcity.campaignStart), q(scarcity.updatedAt),
    ].join(', ')});`,
  );
}
writeFileSync('prisma/d1-seed.sql', lines.join('\n') + '\n', 'utf8');
console.log(`Wrote prisma/d1-seed.sql — ${recipes.length} recipes + ${scarcity ? 1 : 0} scarcity row`);
