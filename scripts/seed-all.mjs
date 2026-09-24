// ─────────────────────────────────────────────────────────────
// scripts/seed-all.mjs — ONE command to seed the entire database.
// Runs every seed module in order against whatever DATABASE_URL
// the active Prisma schema points at (SQLite locally, Supabase
// Postgres in production after `npm run use:postgres`).
//
//   npm run db:seed
// ─────────────────────────────────────────────────────────────
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const seeds = readdirSync('/home/z/my-project/scripts')
  .filter((f) => f.startsWith('seed-') && (f.endsWith('.js') || f.endsWith('.mjs')))
  .sort();

// Ensure the scarcity singleton exists first (plain Prisma snippet).
const scarcityCode = `
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
(async () => {
  await db.scarcityState.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton', totalSpots: 500, claimed: 376, lifetimeSpots: 100, lifetimeClaimed: 91 },
  });
  console.log('[seed] scarcity singleton ready (44/500 monthly · 9/100 lifetime shown as drift)');
  await db.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
`;
const tmp = '/home/z/my-project/scripts/.seed-scarcity.cjs';
writeFileSync(tmp, scarcityCode);

const steps = [tmp, ...seeds.map((s) => path.join('/home/z/my-project/scripts', s))];
let failed = false;

for (const step of steps) {
  if (!existsSync(step)) continue;
  console.log(`\n▶ seeding: ${path.basename(step)}`);
  const r = spawnSync('node', [step], { stdio: 'inherit', cwd: '/home/z/my-project' });
  if (r.status !== 0) {
    console.error(`✗ failed: ${step}`);
    failed = true;
    break;
  }
}

console.log(
  failed
    ? '\n✗ Seeding finished with errors — fix the failing step and re-run (all steps are idempotent-safe).'
    : `\n✔ Database fully seeded (${steps.length} steps).`
);
process.exit(failed ? 1 : 0);
