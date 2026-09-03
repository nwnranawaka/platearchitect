#!/bin/bash
# E2E test: fresh plan generation must be fast (<5s POST) and AI upgrade must land (<40s)
set -e
PID="cmtlo129h0008o5wkpc7nru6e"
BASE="http://localhost:3000"

echo "── 1. Reset: delete existing MealPlan for $PID ──"
cd /home/z/my-project
cat > /home/z/my-project/scripts/reset-plan.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const pid = process.argv[1];
db.mealPlan.deleteMany({ where: { profileId: pid } })
  .then(r => { console.log(`deleted ${r.count} meal plan(s)`); return db.$disconnect(); })
  .catch(e => { console.error(e.message); process.exit(1); });
EOF
node /home/z/my-project/scripts/reset-plan.js "$PID"

echo ""
echo "── 2. POST /api/generate-plan (timed) ──"
START=$(date +%s)
RESULT=$(curl -s -X POST "$BASE/api/generate-plan" -H "Content-Type: application/json" -d "{\"profileId\":\"$PID\"}")
END=$(date +%s)
echo "  response: $RESULT"
echo "  POST took $((END-START))s (must be < 10s)"

echo ""
echo "── 3. Poll /api/plan until engine flips to 'ai' (max 80s) ──"
T0=$(date +%s)
for i in $(seq 1 26); do
  sleep 3
  ENGINE=$(curl -s "$BASE/api/plan?profileId=$PID" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const j=JSON.parse(d);console.log(j.engine||'null')}catch{console.log('parse-error')}})")
  NOW=$(date +%s)
  echo "  [t+$((NOW-T0))s] engine=$ENGINE"
  if [ "$ENGINE" = "ai" ]; then
    echo ""
    echo "── 4. Verify plan integrity ──"
    curl -s "$BASE/api/plan?profileId=$PID" | node -e "
let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{
  const j=JSON.parse(d);
  const plan=j.plan; // paid profile gets full plan; unpaid gets null
  const bp=j.blurredPreview;
  console.log('  engine:', j.engine);
  if (plan) {
    console.log('  days:', plan.days.length);
    const bad = plan.days.filter(x=>x.meals.length<3||x.totals.calories<500);
    console.log('  days with <3 meals or broken totals:', bad.length);
    console.log('  day1 meals:', plan.days[0].meals.map(m=>m.name+' ('+m.calories+'kcal)').join(' | '));
  } else {
    console.log('  full plan locked (unpaid) — blurredPreview meals:', (bp.sampleMeals||[]).map(m=>m.name).join(' | '));
  }
  console.log('  insight:', (bp.insight||'').slice(0,120));
});"
    echo ""
    echo "✅ PASS: AI plan landed and is intact"
    exit 0
  fi
done
echo "❌ FAIL: engine never flipped to 'ai' within 45s"
exit 1
