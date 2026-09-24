// Domain availability sweep v2 — follow rdap.org redirects to the
// authoritative registry RDAP; retry 429s with backoff.
import { execSync } from 'node:child_process';

const candidates = [
  'dietarchitect.com', 'mealarchitect.com', 'platearchitect.com', 'nutritionarchitect.com',
  'macroarchitect.com', 'thedietarchitect.com', 'mydietarchitect.com', 'planarchitect.com',
  'dietarchitect.app', 'mealarchitect.app', 'platearchitect.app',
  'aidietarchitect.com', 'plateproof.com', 'mealproof.com', 'veriplate.com', 'verimeal.com',
  'trueplate.com', 'sureplate.com', 'trustplate.com', 'plateaudit.com', 'auditmyplate.com',
  'platecheck.com', 'verifiedplate.com', 'provenplate.com', 'plateproof.app', 'mealproof.app',
  'dietblueprint.com', 'mealblueprint.com', 'plateblueprint.com', 'nutritionblueprint.com',
  'macroblueprint.com', 'dietengine.com', 'mealengine.com', 'platelab.com', 'dietlab.com',
  'meallab.com', 'plateforge.com', 'dietforge.com', 'platecraft.com', 'dietcraft.com',
  'mealcraft.com', 'platecraft.app', 'dietcraft.app', 'platewise.com', 'mealwise.com',
  'dietwise.app', 'platedaily.com', 'eatarchitected.com', 'architectednutrition.com',
  'nutrira.com', 'dietora.com', 'mealora.com', 'veradish.com', 'mealith.com', 'plategy.com',
  'dietblueprint.app', 'mealblueprint.app',
];

const check = (d) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const code = execSync(`curl -sL -o nul -w "%{http_code}" --max-time 15 "https://rdap.org/domain/${d}"`, { encoding: 'utf8' }).trim();
      if (code === '429') { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1800 * (attempt + 1)); continue; }
      return code;
    } catch { return 'ERR'; }
  }
  return '429';
};

const available = [], taken = [], unknown = [];
for (const d of candidates) {
  const code = check(d);
  if (code === '404') available.push(d);
  else if (code === '200') taken.push(d);
  else unknown.push(`${d}(${code})`);
  await new Promise((r) => setTimeout(r, 420));
}
console.log('══ AVAILABLE ══');
console.log(available.join('\n') || '(none)');
console.log('\n══ TAKEN ══');
console.log(taken.join(', ') || '(none)');
console.log('\n══ UNKNOWN ══');
console.log(unknown.join(', ') || '(none)');
