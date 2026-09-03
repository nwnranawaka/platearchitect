const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const pid = process.argv[1];
db.mealPlan.deleteMany({ where: { profileId: pid } })
  .then(r => { console.log(`deleted ${r.count} meal plan(s)`); return db.$disconnect(); })
  .catch(e => { console.error(e.message); process.exit(1); });
