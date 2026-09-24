// Validate every URL in recipe-images.json: HTTP 200 + image/* content-type.
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('src/lib/recipe-images.json', 'utf8'));
const recipes = JSON.parse(readFileSync('.recipes.json', 'utf8'))[0].results;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9&'() .-]/g, '').replace(/\s+/g, ' ').trim();
const entries = new Map(Object.entries(manifest).map(([k, v]) => [norm(k), v]));

const missing = [], dupes = new Map(), urls = new Set();
for (const r of recipes) {
  const key = norm(r.name);
  const url = entries.get(key);
  if (!url) { missing.push(r.name); continue; }
  if (urls.has(url)) dupes.set(url, (dupes.get(url) ?? 1) + 1);
  urls.add(url);
}
console.log('recipes:', recipes.length, '| manifest keys:', manifest.length, '| covered:', recipes.length - missing.length);
if (missing.length) console.log('MISSING:', missing.join(' | '));

const bad = [];
const uniq = [...new Set(Object.values(manifest))];
let done = 0;
for (const url of uniq) {
  try {
    const r = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-128' } });
    const ct = r.headers.get('content-type') ?? '';
    if (!(r.status === 200 || r.status === 206) || !ct.startsWith('image/')) bad.push(`${r.status} ${ct} ${url.slice(-24)}`);
  } catch (e) { bad.push(`ERR ${url.slice(-24)}`); }
  done++;
  if (done % 20 === 0) console.log(`validated ${done}/${uniq.length}`);
}
console.log(`\nvalidated ${uniq.length} unique URLs | bad: ${bad.length}`);
if (bad.length) console.log(bad.join('\n'));
