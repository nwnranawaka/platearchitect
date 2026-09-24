// Final quality evidence: omnivore plan through the new engine —
// targets honesty, macro bands, variety, audit score.
const BASE = 'https://ai-diet-architect.usa-fad.workers.dev';
const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
};

const prof = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: ['peanuts'],
  age: 34, gender: 'male', weightKg: 84, heightCm: 178, workoutFreq: '3_4', workoutType: 'strength',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'high_protein', cookingTime: 30,
  likedRecipes: [],
});
const profileId = prof.json.profileId;
await post('/api/generate-plan', { profileId });
await post('/api/checkout', { profileId, plan: 'monthly' });
let plan = null;
for (let i = 0; i < 20; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  const j = await fetch(`${BASE}/api/plan?profileId=${profileId}`).then((r) => r.json());
  if (j?.plan?.days?.length === 7) { plan = j.plan; break; }
}
const t = plan.targets;
const perDay = plan.days.map((d) => ({
  kcal: d.totals.calories, p: d.totals.protein, c: d.totals.carbs, f: d.totals.fat,
  calDev: Math.abs(d.totals.calories - t.calories) / t.calories,
  pOk: d.totals.protein >= t.protein * 0.9,
}));
const names = plan.days.flatMap((d) => d.meals.map((m) => m.name.toLowerCase()));
const uniq = new Set(names).size;
const audit = plan.audit;
console.log('OMNIVORE m34y 84kg — target:', t.calories, 'kcal P' + t.protein, 'C' + t.carbs, 'F' + t.fat);
console.log('days kcal vs target (±8% band):', perDay.map((d) => `${d.kcal}(${Math.round(d.calDev * 100)}%)`).join(' '));
console.log('protein in ≥90% band:', perDay.filter((d) => d.pOk).length + '/7', '| per-day P:', perDay.map((d) => d.p).join(','));
console.log('variety: unique dishes', uniq, 'of', names.length, '(was ~10 with ×7 repeats)');
console.log('audit:', audit.checksPassed + '/' + audit.checksTotal, 'score', audit.score, '| failing codes:', [...new Set(audit.deterministic.issues.map((i) => i.code))].join(',') || 'none');
console.log('profileId:', profileId);
