// Validation battery for prisma/d1-seed-western-500.sql — mirrors the
// SL Catalog V2 clinical contract before the file touches any database.
import fs from 'node:fs';

const sql = fs.readFileSync('prisma/d1-seed-western-500.sql', 'utf8');
const rowRe = /VALUES \('([^']+)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '([^']*)', '([^']*)', '([^']*)', '([^']*)', (\d+), ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+), (\d+),/g;
const rows = [...sql.matchAll(rowRe)];
const g = (r, i) => r[i];

console.log('rows parsed:', rows.length);
if (rows.length !== 500) console.log('⚠️ expected 500 rows');

const ids = rows.map((r) => g(r, 1));
console.log('unique ids:', new Set(ids).size, '| dup ids:', ids.length - new Set(ids).size);
console.log('foreign-prefix ids (non-west-):', ids.filter((i) => !i.startsWith('west-')).length);

const badKcal = rows.filter((r) => Number(g(r, 8)) !== Math.round(4 * Number(g(r, 9)) + 4 * Number(g(r, 10)) + 9 * Number(g(r, 11))));
console.log('kcal mismatches:', badKcal.length, badKcal.slice(0, 5).map((r) => `${g(r, 1)}:${g(r, 8)} vs ${Math.round(4 * g(r, 9) + 4 * g(r, 10) + 9 * g(r, 11))}`).join(' | '));

const mt = {}, dt = {}, ct = {};
rows.forEach((r) => { mt[g(r, 6)] = (mt[g(r, 6)] || 0) + 1; dt[g(r, 7)] = (dt[g(r, 7)] || 0) + 1; ct[g(r, 4)] = (ct[g(r, 4)] || 0) + 1; });
console.log('mealTypes:', JSON.stringify(mt));
console.log('diets:', JSON.stringify(dt));
console.log('countries:', JSON.stringify(ct));

const prep = rows.map((r) => Number(g(r, 12)));
console.log('prep min/max:', Math.min(...prep), '/', Math.max(...prep), '| >60min rows:', prep.filter((p) => p > 60).length);

const moji = rows.filter((r) => /[Γ┬Ãâ€]/.test(g(r, 2)) || /[Γ┬Ãâ€]/.test(g(r, 3)));
console.log('mojibake names:', moji.length, moji.slice(0, 3).map((r) => g(r, 1)).join(' | '));

const big = rows.filter((r) => Number(g(r, 8)) > 900);
console.log('meals >900 kcal:', big.length, big.slice(0, 4).map((r) => `${g(r, 1)}:${g(r, 8)}`).join(' | '));
const tiny = rows.filter((r) => Number(g(r, 8)) < 150);
console.log('meals <150 kcal:', tiny.length, tiny.slice(0, 4).map((r) => `${g(r, 1)}:${g(r, 8)}`).join(' | '));

const validDiets = new Set(['vegan', 'vegetarian', 'pescatarian', 'omnivore', 'halal', 'keto']);
console.log('invalid diet values:', rows.filter((r) => !validDiets.has(g(r, 7))).length);

// ingredient JSON parse sanity
const badJson = rows.filter((r) => { try { JSON.parse(sql.match(new RegExp(`'${g(r, 1)}'[^[]*?(\\[\\{"item[^]]*\\])`))?.[1] ?? 'x'); return false; } catch { return true; } });
console.log('unparseable ingredient JSON (heuristic):', badJson.length);

// name duplicates within the file
const names = rows.map((r) => g(r, 2).toLowerCase());
const dupNames = names.filter((n, i) => names.indexOf(n) !== i);
console.log('duplicate names in file:', new Set(dupNames).size, [...new Set(dupNames)].slice(0, 5).join(' | '));
