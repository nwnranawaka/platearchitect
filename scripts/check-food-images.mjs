// Liveness-check every external image URL used by the food-image resolver.
import fs from 'node:fs';

const j = JSON.parse(fs.readFileSync('src/lib/recipe-images.json', 'utf8'));
const urls = new Map(); // url -> [users]
for (const [id, u] of Object.entries(j)) urls.set(u, [...(urls.get(u) ?? []), id]);

const src = fs.readFileSync('src/lib/food-images.ts', 'utf8');
const inline = [...src.matchAll(/'(https:\/\/[^']+)'/g)].map((m) => m[1]);
inline.forEach((u) => urls.set(u, [...(urls.get(u) ?? []), 'inline']));

const dead = [];
const check = async (u) => {
  try {
    const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(8000), redirect: 'follow' });
    if (!r.ok) dead.push([u, r.status, urls.get(u).slice(0, 5)]);
  } catch (e) {
    dead.push([u, String(e).slice(0, 40), urls.get(u).slice(0, 5)]);
  }
};
const all = [...urls.keys()];
console.log(`checking ${all.length} unique URLs…`);
// batches of 12
for (let i = 0; i < all.length; i += 12) {
  await Promise.all(all.slice(i, i + 12).map(check));
}
if (!dead.length) console.log('ALL IMAGE URLS ALIVE');
else {
  console.log(`DEAD: ${dead.length}`);
  dead.forEach(([u, s, who]) => console.log(`  ${s} ${u} ← ${who.join(',')}`));
}
