// Fallback for regen-recipe-snapshot.mjs when wrangler's miniflare startup
// is slow/locked on Windows: reads the LOCAL D1 sqlite file directly with
// node:sqlite and writes the SAME payload shape the test harness expects
// ({ recipeCount, exportedAt, recipes }), keeping a .bak of the previous
// snapshot like the wrangler version does.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { globSync } from 'node:fs';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
if (files.length !== 1) throw new Error(`expected one D1 sqlite, found: ${files.join(', ')}`);
const dbPath = path.join(dir, files[0]);

const db = new DatabaseSync(dbPath, { readOnly: false }); // need write access for WAL recovery
const rows = db.prepare(`
  SELECT id,name,localName,country,cuisine,mealType,diet,calories,protein,carbs,fat,fiber,
         prepMinutes,ingredients,instructions,tags,emoji,tempFit,createdAt
  FROM Recipe ORDER BY id
`).all();
db.close();

const payload = { recipeCount: rows.length, exportedAt: new Date().toISOString(), recipes: rows };
const out = 'backups/local-d1-recipes-snapshot-2026-09-24.json';
fs.copyFileSync(out, out.replace('.json', '.pre-v31.bak.json'));
fs.writeFileSync(out, JSON.stringify(payload, null, 1));

const sl = rows.filter((r) => r.country === 'Sri Lanka').length;
const badKcal = rows.filter((r) => r.calories !== Math.round(4 * r.protein + 4 * r.carbs + 9 * r.fat)).length;
console.log(`snapshot regenerated: ${rows.length} recipes (SL: ${sl}, kcal-derivation mismatches: ${badKcal})`);
