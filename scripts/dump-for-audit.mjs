// Regenerate .audit-profiles.json / .audit-plans.json from the REMOTE D1
// (wrangler --json output starts with a banner — strip everything before
// the first '[' so the audit script gets clean JSON).
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

function dump(cmd, out) {
  const raw = execSync(cmd, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const clean = raw.replace(/\x1b\[[0-9;]*m/g, ''); // strip ANSI banner colors
  const lines = clean.split(/\r?\n/);
  const idx = lines.findIndex((l) => l.startsWith('[{') || l.trim() === '[');
  if (idx === -1) throw new Error(`no JSON in output for ${out}`);
  const json = lines.slice(idx).join('\n');
  writeFileSync(out, json);
  console.log(`${out}: ${JSON.parse(json)[0].results.length} rows`);
}

dump('npx wrangler d1 execute ai-diet-architect-db --remote --json --command "SELECT * FROM Profile" -y', '.audit-profiles.json');
dump('npx wrangler d1 execute ai-diet-architect-db --remote --json --command "SELECT profileId, engine, planJson, auditJson FROM MealPlan" -y', '.audit-plans.json');
