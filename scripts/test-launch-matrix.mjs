// ═══════════════════════════════════════════════════════════════
// LAUNCH TEST MATRIX — fresh end-to-end plans across diets ×
// locations on the LIVE deployment (post test-data purge).
// For each combo: register → assess → generate → audit the plan
// from D1 (days, diet compliance by dish name, weather sanity,
// audit score). Uses the email-path session like a real user.
// ═══════════════════════════════════════════════════════════════
import { spawnSync } from 'node:child_process';

const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };
const post = async (p, b, cookie) => {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(b) });
  const sc = r.headers.get('set-cookie');
  return { status: r.status, body: await r.json().catch(() => null), cookie: sc ? sc.split(';')[0] : null };
};

const MEAT = /chicken|beef|pork|mutton|lamb|fish|tuna|salmon|prawn|shrimp|crab|meat|bacon|ham|turkey/i; // lacto-ovo vegetarian: eggs/dairy OK
const SEAFOOD = /fish|tuna|salmon|prawn|shrimp|crab|balaya|kelawalla/i;
// vegan name-check: unambiguous animal terms only (no milk/cheese/kiri —
// coconut-milk dishes like kiribath false-positive there; \begg\b so
// "veggie" doesn't match)
const ANIMAL = /chicken|beef|pork|mutton|lamb|meat|bacon|ham|turkey|fish|tuna|salmon|prawn|shrimp|crab|\begg\b/i;

const COMBOS = [
  { diet: 'vegan', country: 'Sri Lanka', city: 'Kandy', cuisine: 'local', forbid: ANIMAL, label: 'vegan local Kandy' },
  { diet: 'keto', country: 'United Kingdom', city: 'London', cuisine: 'western', forbid: null, label: 'keto London' },
  { diet: 'vegetarian', country: 'Japan', city: 'Tokyo', cuisine: 'mixed', forbid: MEAT, label: 'vegetarian Tokyo' },
  { diet: 'omnivore', country: 'United States', city: 'New York', cuisine: 'western', forbid: null, label: 'omnivore New York' },
  { diet: 'halal', country: 'United Arab Emirates', city: 'Dubai', cuisine: 'mixed', forbid: /pork|bacon|ham|alcohol|wine|beer|rum/i, label: 'halal Dubai' },
];

for (const c of COMBOS) {
  const email = `matrix${Date.now()}.${c.diet}@example.lk`;
  const reg = await post('/api/auth/email', { name: 'Matrix ' + c.label, email });
  const prof = await post('/api/profile', {
    goal: 'fat_loss', country: c.country, city: c.city, diet: c.diet, allergies: [],
    age: 32, gender: 'male', weightKg: 78, heightCm: 175, workoutFreq: '3_4', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: c.diet === 'keto' ? 'low_carb' : 'balanced',
    cookingTime: 30, fullName: '', email: '', whatsapp: '', cuisinePref: c.cuisine,
  }, reg.cookie);
  ok(`${c.label}: profile + session-bound plan flow`, prof.status === 200 && !!prof.body?.profileId && !!prof.cookie?.startsWith('pa_user=p.'));

  // city-level weather attached?
  ok(`${c.label}: city weather attached`, typeof prof.body?.weather?.temperature === 'number', `${prof.body?.weather?.temperature}°C ${prof.body?.weather?.description ?? ''}`);

  await post('/api/generate-plan', { profileId: prof.body.profileId }, reg.cookie);
  // Poll like the real client (generating screen + paywall watcher) until the
  // AI upgrade lands — the instant baseline is just the first draft.
  let engineNow = 'database';
  const t0 = Date.now();
  while (Date.now() - t0 < 180_000) {
    const j = await fetch(`${BASE}/api/plan?profileId=${prof.body.profileId}`).then((r) => r.json()).catch(() => null);
    engineNow = j?.engine ?? engineNow;
    if (engineNow === 'ai') break;
    await new Promise((r) => setTimeout(r, 10_000));
  }
  console.log(`   · ${c.label}: engine settled to '${engineNow}' in ${Math.round((Date.now() - t0) / 1000)}s`);

  // fetch the plan straight from D1 (unpaid API only shows the teaser)
  const sql = `SELECT planJson, auditJson, engine FROM MealPlan WHERE profileId='${prof.body.profileId}'`;
  const q = spawnSync('npx wrangler d1 execute ai-diet-architect-db --remote --json --command "' + sql.replace(/"/g, '\\"') + '"',
    { encoding: 'utf8', timeout: 120_000, shell: true });
  let plan = null, audit = null, engine = null;
  try {
    const out = JSON.parse((q.stdout ?? '').slice((q.stdout ?? '').indexOf('[')));
    const row = out[0]?.results?.[0];
    plan = JSON.parse(row?.planJson ?? 'null');
    audit = JSON.parse(row?.auditJson ?? 'null');
    engine = row?.engine ?? null;
  } catch { /* handled below */ }

  if (!plan?.days) { ok(`${c.label}: 7-day plan generated`, false, 'no plan row'); continue; }
  // Engine: 'ai' when the tier landed (needs Workers-AI neuron quota);
  // the audited database baseline is the guaranteed floor. Report both.
  ok(`${c.label}: 7-day audited plan delivered`, plan.days.length === 7, `engine=${plan.engine}${engineNow === 'ai' ? ' ✓AI' : ' (baseline — AI tier quota/model dependent)'}`);
  const crit = (audit?.deterministic?.issues ?? []).filter((i) => i.severity === 'critical').length;
  const major = (audit?.deterministic?.issues ?? []).filter((i) => i.severity === 'major').length;
  ok(`${c.label}: no critical/major audit issues`, crit === 0 && major === 0, `crit=${crit} major=${major} score=${audit?.score}`);
  const meals = plan.days.flatMap((d) => d.meals);
  ok(`${c.label}: 3-4 meals/day`, meals.length >= 21 && meals.length <= 28, `${meals.length} meals`);
  if (c.forbid) {
    const viol = meals.filter((m) => c.forbid.test(m.name ?? ''));
    ok(`${c.label}: diet compliance (names)`, viol.length === 0, viol.length ? `violations: ${viol.slice(0, 3).map((v) => v.name).join(', ')}` : 'clean');
  }
  if (c.diet === 'keto') {
    const carbs = plan.targets?.carbs ?? prof.body.targets?.carbs;
    ok(`${c.label}: keto carb ceiling`, typeof carbs === 'number' && carbs <= 50, `carbs=${carbs}g`);
  }
  const kcal = plan.targets?.calories ?? prof.body.targets?.calories;
  ok(`${c.label}: sane calorie band`, kcal >= 1200 && kcal <= 3200, `${kcal} kcal`);
  ok(`${c.label}: audit report attached`, typeof audit?.score === 'number' && audit.checksTotal >= 20, `score=${audit?.score} checks=${audit?.checksPassed}/${audit?.checksTotal}`);
}

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
