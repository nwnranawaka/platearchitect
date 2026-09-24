// Live verify: external z.ai AI provider (AI_API_KEY + AI_BASE_URL secrets) drives
// the poll-driven plan upgrade. Creates one throwaway profile, generates the
// audited baseline, polls /api/plan until engine==='ai'. Purge after by profileId.
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const post = async (path, body) => {
  const res = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let b; try { b = await res.json(); } catch { b = null; }
  return { status: res.status, body: b };
};
const get = async (path) => {
  const res = await fetch(BASE + path);
  let b; try { b = await res.json(); } catch { b = null; }
  return { status: res.status, body: b };
};

const prof = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Anuradhapura', diet: 'omnivore', allergies: ['peanuts'],
  age: 34, gender: 'male', weightKg: 84, heightCm: 178, workoutFreq: '3_4', workoutType: 'strength',
  sleepHours: 7, stressLevel: 'moderate', macroPref: 'high_protein', cookingTime: 30,
});
const profileId = prof.body?.profileId;
if (prof.status !== 200 || !profileId) { console.log('FAIL — profile create', prof.status, JSON.stringify(prof.body).slice(0, 200)); process.exit(1); }
console.log(`profile ${profileId} · weather ${prof.body?.weather?.temperature}°C · water ${prof.body?.targets?.water}L`);

const gen = await post('/api/generate-plan', { profileId });
if (gen.status !== 200 || gen.body?.ok !== true) { console.log('FAIL — generate-plan', gen.status, JSON.stringify(gen.body).slice(0, 200)); process.exit(1); }
console.log(`baseline generated · engine=${gen.body?.engine} upgrading=${gen.body?.upgrading}`);

const t0 = Date.now();
let engine = null, last = null;
for (let i = 0; i < 40; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const p = await get('/api/plan?profileId=' + profileId);
  engine = p.body?.engine ?? null;
  last = p.body;
  if (i % 3 === 0 || engine === 'ai') console.log(`poll ${i + 1} · ${Math.round((Date.now() - t0) / 1000)}s · engine=${engine}${p.body?.upgrading ? ' upgrading' : ''}`);
  if (engine === 'ai') break;
}
if (engine === 'ai') {
  const days = last?.plan?.days?.length ?? last?.blurredPreview ? '?' : 0;
  console.log(`PASS — plan upgraded via external AI (z.ai glm-4.6) in ${Math.round((Date.now() - t0) / 1000)}s · AI-generated=${last?.aiGenerated ?? last?.upgradedAt ?? 'n/a'}`);
} else {
  console.log(`FAIL — engine still ${engine} after ${Math.round((Date.now() - t0) / 1000)}s · upgrading=${last?.upgrading}`);
}
console.log(`PURGE_ID=${profileId}`);
process.exit(engine === 'ai' ? 0 : 1);
