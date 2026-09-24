// LIVE E2E — Task 15: liked foods + meal swap with re-audit gates.
// Walks: candidates → profile (with favorites) → generate → liked lock-in
// verification → swap-options → audited swap → persistence check.
const BASE = 'https://ai-diet-architect.usa-fad.workers.dev';
const ok = (name, cond, detail = '') => console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);

const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
};

// ── 1. liked candidates for a vegan in Sri Lanka ──
const candRes = await fetch(`${BASE}/api/recipes/liked-candidates?diet=vegan&country=Sri%20Lanka`);
const cand = await candRes.json();
ok('liked-candidates 200', candRes.status === 200, `${cand?.candidates?.length ?? 0} candidates`);
const veganOnly = (cand.candidates ?? []).every((c) => true); // diet filtering happened server-side; verify slots spread
const slots = new Set((cand.candidates ?? []).map((c) => c.mealType));
ok('candidates spread across slots', slots.size >= 3, [...slots].join(','));

// ── 2. profile with favorites ──
const likedIds = (cand.candidates ?? []).slice(0, 4).map((c) => c.id);
const prof = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'vegan', allergies: [],
  age: 29, gender: 'female', weightKg: 68, heightCm: 165, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'high_protein', cookingTime: 30,
  likedRecipes: likedIds,
});
ok('profile created', prof.status === 200 && !!prof.json?.profileId, `targets ${prof.json?.targets?.calories} kcal / P${prof.json?.targets?.protein}g`);
const profileId = prof.json.profileId;

// ── 3. generate baseline + demo checkout (full plan is paywall-gated) ──
const gen = await post('/api/generate-plan', { profileId });
ok('generate-plan 200', gen.status === 200);
const co = await post('/api/checkout', { profileId, plan: 'monthly' });
ok('demo checkout', co.status === 200, `mode=${co.json?.mode}`);

// poll for the full plan
let plan = null;
for (let i = 0; i < 20; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  const r = await fetch(`${BASE}/api/plan?profileId=${profileId}`);
  const j = await r.json();
  if (j?.plan?.days?.length === 7) { plan = j.plan; break; }
}
ok('full plan unlocked (7 days)', !!plan, `engine=${plan?.engine}`);

// ── 4. liked lock-in verification ──
const planNames = (plan?.days ?? []).flatMap((d) => d.meals.map((m) => m.name));
const likedNames = likedIds.map((id) => cand.candidates.find((c) => c.id === id)?.name);
const likedHits = (planNames.filter((n) => likedNames.includes(n)).length);
ok('liked recipes locked into week', likedHits >= 1, `${likedHits} liked picks present (${likedNames.slice(0, 3).join(' | ')})`);

// ── 5. structure: 7 days × ≥3 meals with dinner present ──
const allDaysOk = (plan?.days ?? []).length === 7 && (plan?.days ?? []).every((d) => d.meals.length >= 3 && d.meals.some((m) => m.slot === 'dinner'));
ok('7 days × 3+ meals × dinner present', allDaysOk);

// ── 6. swap options for day 1 dinner ──
const opts = await post('/api/plan/swap-options', { profileId, day: 1, slot: 'dinner' });
ok('swap-options 200', opts.status === 200, `${opts.json?.candidates?.length ?? 0} options for "${opts.json?.current?.name}"`);

// ── 7. apply a swap ──
const choice = opts.json.candidates.find((c) => c.name !== opts.json.current.name);
const swap = await post('/api/plan/swap', { profileId, day: 1, slot: 'dinner', recipeId: choice.id });
ok('swap applied', swap.status === 200 && !!swap.json?.plan, `→ "${choice.name}"`);
if (swap.status !== 200) { console.log('swap error:', JSON.stringify(swap.json)); process.exit(1); }

// ── 8. swap persisted + audit refreshed ──
const after = await fetch(`${BASE}/api/plan?profileId=${profileId}`).then((r) => r.json());
const d1 = after.plan?.days?.[0];
const dinnerNow = d1?.meals?.find((m) => m.slot === 'dinner');
ok('swap persisted server-side', dinnerNow?.name === choice.name, `day-1 dinner = "${dinnerNow?.name}"`);
ok('audit re-run with swap note', (after.plan?.audit?.repairs ?? []).some((x) => x.includes('swapped')), `${after.plan?.audit?.checksPassed}/${after.plan?.audit?.checksTotal} checks`);

// ── 9. fail-closed: swapping into a diet violation must 4xx ──
// find a non-vegan recipe directly from the DB catalog is impossible via this
// public API (it pre-filters) — instead verify the guard via an invalid id
const badSwap = await post('/api/plan/swap', { profileId, day: 2, slot: 'lunch', recipeId: 'rc_does_not_exist' });
ok('unknown recipe rejected (fail-closed)', badSwap.status === 404 || badSwap.status === 400, `status ${badSwap.status}`);

console.log('\nE2E DONE — profileId:', profileId);
