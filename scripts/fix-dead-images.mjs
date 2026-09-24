// One-off: remove dead image URLs from recipe-images.json (resolver falls
// through to live keyword-matched images) and swap the dead HERO_IMAGE.
import fs from 'node:fs';

const deadUrls = [
  '222eac8602cc', '050c11958af3', '230e1f4d900a', '34305710543a', 'ecf4b84be101',
  '47d0e259a3a7', '3ab6f771501b', '0b2d086cc329', 'a8be9ebc9bd1', '69b5c9c3c649',
  '26400e6405de', 'faef025abd38', '14000e685e47', 'aed481233310', 'da3bf0aceb5e',
  'a7b534e9cbe8', '11fc99cf63ce', '2208ee16273c', 'a28cace6ae3e', '3a4ea82264e1',
  'ae3072bdac65', '4f878c3b9bf2',
];

const p = 'src/lib/recipe-images.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
let removed = 0;
for (const [id, url] of Object.entries(j)) {
  if (deadUrls.some((d) => String(url).includes(d))) {
    delete j[id];
    removed++;
  }
}
fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
console.log(`removed ${removed} dead mappings, ${Object.keys(j).length} remain`);

// HERO_IMAGE (312912761a97 dead) → a verified-live hero-suitable URL
const f = 'src/lib/food-images.ts';
let s = fs.readFileSync(f, 'utf8');
const a = "export const HERO_IMAGE = 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/312912761a97.jpg';";
const b = "export const HERO_IMAGE = IMG.breakfast; // hero backdrop (2026-09-22: previous CDN url expired)";
if (!s.includes(a)) { console.error('HERO ANCHOR MISSING'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(f, s);
console.log('HERO_IMAGE swapped to the live breakfast image');
