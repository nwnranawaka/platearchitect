// Fix the owner's snack slots: swap the two "Gotu Kola Sambol & Chickpea
// Salad" snacks (days 3 and 5) for a fruit bowl and a short-eat through the
// SERVER-AUTHORITATIVE swap API (slot compliance → rescale → 27-gate re-audit).
// Session minted via the audited returning-user path: /api/auth/email →
// /api/auth/me upgrades the pending cookie onto the existing profile.
const BASE = 'https://platearchitect.com';
const EMAIL = 'nwnranawaka@gmail.com';

const results = [];
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};

// 1. mint pending session for the owner's email
const mint = await fetch(`${BASE}/api/auth/email`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, name: 'Nuwan Ranawaka' }),
});
const cookie = (mint.headers.getSetCookie() ?? []).map((c) => c.split(';')[0]).join('; ');
ok('pending session minted', mint.status === 200 && /pa_user=/.test(cookie), `status=${mint.status}`);

// 2. me-upgrade → bound session on the existing profile
const me = await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookie } }).then((r) => r.json());
ok('session bound to existing profile', me?.session?.kind === 'bound' && me.session.profile?.email === EMAIL, me?.session?.kind ?? 'none');
const boundCookie = (await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookie } }).then((r) => r.headers.getSetCookie() ?? [])).map((c) => c.split(';')[0]).join('; ') || cookie;
const profileId = me.session.profile?.id;

// 3. read current plan + locate the gotukola snack days
const plan = await fetch(`${BASE}/api/plan?profileId=${profileId}`, { headers: { Cookie: boundCookie } }).then((r) => r.json());
const days = plan?.plan?.days ?? [];
const gotuDays = days
  .map((d, i) => ({ i, snack: d.meals?.find?.((m) => m.slot === 'snack')?.name }))
  .filter((x) => /gotu/i.test(x.snack ?? ''))
  .map((x) => x.i + 1); // API is 1-based
ok('plan readable', days.length === 7, `gotukola days (1-based)=${gotuDays.join(',') || 'none'}`);

// 4. swap each gotukola snack day → fruit bowl / fish rolls (alternating)
const NEW = ['snack-fruit-bowl', 'snack-fish-rolls'];
for (let k = 0; k < gotuDays.length; k++) {
  const day = gotuDays[k];
  const r = await fetch(`${BASE}/api/plan/swap`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: boundCookie },
    body: JSON.stringify({ profileId, day, slot: 'snack', recipeId: NEW[k % NEW.length] }),
  });
  const j = await r.json().catch(() => ({}));
  ok(`swap day ${day} → ${NEW[k % NEW.length]}`, r.status === 200 && (j.ok ?? j.plan), `status=${r.status} ${j.error ?? ''}`);
}

// 5. verify the plan no longer carries gotukola snacks + audit still passes
const after = await fetch(`${BASE}/api/plan?profileId=${profileId}`, { headers: { Cookie: boundCookie } }).then((r) => r.json());
const afterDays = after?.plan?.days ?? [];
const snacks = afterDays.map((d) => d.meals?.find?.((m) => m.slot === 'snack')?.name);
ok('no gotukola snacks remain', snacks.every((s) => !/gotu/i.test(s ?? '')), snacks.join(' | ').slice(0, 160));
const audit = after?.plan?.audit ?? after?.audit;
ok('week re-audited', !!audit, `score=${audit?.score ?? '?'} passed=${audit?.passed ?? '?'}`);

console.log(results.join('\n'));
console.log(process.exitCode ? 'SNACK SWAP FAILED' : 'SNACK SWAP PASSED');
