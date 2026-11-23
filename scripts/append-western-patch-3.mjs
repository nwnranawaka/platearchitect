// Patch batch 3 for the western catalog — appended to the seed SQL so local
// AND remote converge idempotently.
import fs from 'node:fs';

const file = 'prisma/d1-seed-western-500.sql';
let s = fs.readFileSync(file, 'utf8');
if (!s.endsWith('\n')) s += '\n';
if (s.includes('patch batch 3')) { console.log('patch batch 3 already present — skipping'); process.exit(0); }

s += `
-- patch batch 3: protein-keyword snacks use the designed role:SNACK tag override
-- (meal-roles.ts backfill path); composite-named snack cups become single-phrase.
UPDATE Recipe SET tags = JSON_INSERT(tags, '$[#]', 'role:SNACK') WHERE id IN ('west-488', 'west-490') AND tags NOT LIKE '%role:SNACK%';
UPDATE Recipe SET name = 'Avocado Chocolate Mousse Snack Cup' WHERE id = 'west-492';
UPDATE Recipe SET name = 'Cottage Cheese Peach Snack Cup' WHERE id = 'west-493';
`;
fs.writeFileSync(file, s);
console.log('patch batch 3 appended');
