// Post-fix regression: generate FRESH plans for the two worst cases
// (vegan fat_loss high_protein + omnivore fat_loss high_protein) and
// report engine + audit after the upgrade window settles.
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const post = async (path, body) => {
  const res = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let b; try { b = await res.json(); } catch { b = null; }
  return { status: res.status, body: b };
};
const get = async (path) => (await fetch(BASE + path)).json().catch(() => null);

const cases = [
  { label: 'vegan', answers: { goal: 'fat_loss', country: 'Sri Lanka', city: 'Kandy', diet: 'vegan', allergies: [], age: 29, gender: 'female', weightKg: 68, heightCm: 165, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7, stressLevel: 'moderate', macroPref: 'high_protein', cookingTime: 30 } },
  { label: 'omnivore-hp', answers: { goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [], age: 34, gender: 'male', weightKg: 84, heightCm: 178, workoutFreq: '3_4', workoutType: 'strength', sleepHours: 7, stressLevel: 'moderate', macroPref: 'high_protein', cookingTime: 30 } },
];

const ids = [];
for (const c of cases) {
  const prof = await post('/api/profile', c.answers);
  if (prof.status !== 200 || !prof.body?.profileId) { console.log(`FAIL — ${c.label} profile create ${prof.status}`); process.exit(1); }
  ids.push({ label: c.label, id: prof.body.profileId });
  console.log(`${c.label}: profile ${prof.body.profileId} · targets ${prof.body?.targets?.calories}kcal P${prof.body?.targets?.protein}g (${(prof.body?.targets?.protein / c.answers.weightKg).toFixed(2)} g/kg)`);
  const gen = await post('/api/generate-plan', { profileId: prof.body.profileId });
  console.log(`${c.label}: baseline engine=${gen.body?.engine} upgrading=${gen.body?.upgrading}`);
}

// poll both until upgrades settle (engine flips or upgrading clears)
const t0 = Date.now();
const settled = new Set();
while (settled.size < ids.length && Date.now() - t0 < 300_000) {
  await new Promise((r) => setTimeout(r, 10_000));
  for (const c of ids) {
    if (settled.has(c.label)) continue;
    const p = await get('/api/plan?profileId=' + c.id);
    const eng = p?.engine ?? 'null';
    const upg = p?.upgrading;
    if (eng === 'ai' || upg === false || upg === undefined && Date.now() - t0 > 120_000) {
      settled.add(c.label);
      console.log(`${c.label}: settled engine=${eng} at ${Math.round((Date.now() - t0) / 1000)}s (audit via DB next)`);
    }
  }
}
console.log('IDS=' + ids.map((c) => c.label + ':' + c.id).join(' '));
