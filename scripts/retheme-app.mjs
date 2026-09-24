// ─────────────────────────────────────────────────────────────
// FULL-APP RETHEME — God Mode black/gold/cyan → forest/lime/mint
// (the founder-48 campaign brand). Idempotent: maps OLD hexes to
// NEW ones; new-brand hexes are untouched. src/** only.
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';

const HEX = [
  ['#050507', '#07180F'], // ink black → deep forest
  ['#0c0d10', '#0C2115'], // panel black → forest panel
  ['#f5c84c', '#C8F169'], // gold-light → lime
  ['#d4af37', '#A9D94A'], // gold → lime-deep
  ['#a8842a', '#7CB23D'], // gold-dark → lime-dark
  ['#b08d2e', '#86B83A'], // btn gradient tail
  ['#f7e08b', '#E8F8BD'], // gold gradient highlight → pale lime
  ['#00e5ff', '#8FE8B0'], // cyber cyan → mint
  ['#7df3ff', '#C9F5DB'], // cyan-light → pale mint
  ['#00b8d4', '#5FC493'], // cyan-deep → mint-deep
  ['#0a0a0b', '#0A2415'], // btn text black → forest ink
  ['#f5f5f7', '#FAF6EC'], // neutral white → warm cream
  ['#e7e9ee', '#EAF0E4'], // ghost btn text
];

const RGBA = [
  ['rgba(5,5,7,', 'rgba(7,24,15,'],
  ['rgba(5, 5, 7,', 'rgba(7, 24, 15,'],
  ['rgba(212,175,55,', 'rgba(169,217,74,'],
  ['rgba(212, 175, 55,', 'rgba(169, 217, 74,'],
  ['rgba(245,200,76,', 'rgba(200,241,105,'],
  ['rgba(245, 200, 76,', 'rgba(200, 241, 105,'],
  ['rgba(0,229,255,', 'rgba(143,232,176,'],
  ['rgba(0, 229, 255,', 'rgba(143, 232, 176,'],
  ['rgba(247,224,139,', 'rgba(232,248,189,'],
  ['rgba(247, 224, 139,', 'rgba(232, 248, 189,'],
];

const roots = ['src'];
const exts = new Set(['.ts', '.tsx', '.css']);
let files = 0;
let changed = 0;

const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (exts.has(path.extname(e.name))) {
      const before = fs.readFileSync(p, 'utf8');
      let after = before;
      for (const [a, b] of HEX) after = after.split(a).join(b);
      for (const [a, b] of RGBA) after = after.split(a).join(b);
      files++;
      if (after !== before) {
        fs.writeFileSync(p, after);
        changed++;
        console.log('rethemed', p);
      }
    }
  }
};
roots.forEach(walk);
console.log(`${changed}/${files} files rethemed`);
