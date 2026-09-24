// Offline unit test of parseDayJson/salvageMeals against captured raw outputs
import { parseDayJson } from '../src/lib/ai-engine';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

const dir = '/home/z/my-project/scripts';
const files = readdirSync(dir).filter((f) => f.startsWith('probe-day-') && f.endsWith('.txt'));
if (files.length === 0) {
  console.log('no probe files — synthesizing a truncated case');
} else {
  for (const f of files) {
    const raw = readFileSync(join(dir, f), 'utf8');
    const r = parseDayJson(raw);
    console.log(`${f}: ${raw.length} chars → ${r ? `OK (${r.meals.length} meals)` : 'FAIL'}`);
    if (r) console.log('   meals:', r.meals.map((m) => `${m.name}(${m.calories}kcal, instr:${Array.isArray(m.instructions) ? m.instructions.length : typeof m.instructions})`).join(' | '));
  }
}

// synthetic: truncated mid-array + unquoted amount + fence wrapper
const synth = '`json\n{"meals":[{"slot":"breakfast","name":"Kiribath","emoji":"🍚","calories":550,"protein":15,"carbs":85,"fat":20,"fiber":5,"prepMinutes":15,"ingredients":[{"item":"Rice","amount":"150g"},{"item":"Salt","amount":2g}],"instructions":["Cook rice","Serve"]},{"slot":"lunch","name":"Fish Curry","emoji":"🐟","calories":600,"protein":45,"carbs":60,"fat":20,"fiber":6,"prepMinutes":25,"ingredients":[{"item":"Fish","amount":"200g"}],"instructions":["Curry it"]},{"slot":"dinner","name":"Kottu","emoji":"🥘","calories":700,"protein":35,"carbs":80,"fat":25,"fiber":8,"prepMinutes":20,"ingredients":[{"item":"Roti","amount":3}],"instructions":["Chop","Fry"]}],"totals":{"calories":2100,"prot';
const r2 = parseDayJson(synth);
console.log(`synthetic truncated+unquoted: → ${r2 ? `OK (${r2.meals.length} meals)` : 'FAIL'}`);
if (r2) console.log('   meals:', r2.meals.map((m) => `${m.name}`).join(' | '));
