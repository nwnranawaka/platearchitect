/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const pid = process.argv[2];
db.mealPlan.deleteMany({ where: { profileId: pid } })
  .then(r => { console.log(`deleted ${r.count} meal plan(s)`); return db.$disconnect(); })
  .catch(e => { console.error(e.message); process.exit(1); });
