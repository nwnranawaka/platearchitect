// V3.1 — regenerate the committed read-only recipe snapshot from LOCAL D1
// (the harness tests against this snapshot; keep it in sync with seeds).
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const out = execSync(
  'npx wrangler d1 execute ai-diet-architect-db --local --json --command "SELECT id,name,localName,country,cuisine,mealType,diet,calories,protein,carbs,fat,fiber,prepMinutes,ingredients,instructions,tags,emoji,tempFit,createdAt FROM Recipe ORDER BY id;"',
  { encoding: 'utf8', maxBuffer: 1 << 26 },
);
const j = JSON.parse(out.slice(out.indexOf('[')));
const recipes = j[0].results;
const payload = { recipeCount: recipes.length, exportedAt: new Date().toISOString(), recipes };
const path = 'backups/local-d1-recipes-snapshot-2026-09-24.json';
fs.copyFileSync(path, path.replace('.json', '.pre-v31.bak.json'));
fs.writeFileSync(path, JSON.stringify(payload, null, 1));
console.log('snapshot regenerated:', recipes.length, 'recipes (backup of previous kept)');
