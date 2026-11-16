// E2E API walk against the deployed Worker (canonical domain):
// health â†’ profile â†’ generate-plan â†’ paywall teaser â†’ scarcity â†’ live checkout
// mint â†’ unpaid-session verify (no false entitlement) â†’ GDPR export.
// Asserts every step and exits non-zero on any failure. NEVER completes a
// real payment â€” checkout is verified by session minting + verify endpoint.
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} â€” ${n}${d ? ' (' + d + ')' : ''}`); };

// AUDIT 2026-11: session cookie jar — /api/export now requires a BOUND
// session that owns the profile (crown-jewel IDOR fix), so the walk mints
// an identity first and carries the session end-to-end like a real user.
const jar = new Map();
function storeCookies(res) {
  const sc = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const c of sc) {
    const [kv] = c.split(';');
    const eq = kv.indexOf('=');
    if (eq > 0) jar.set(kv.slice(0, eq), kv.slice(eq + 1));
  }
}
const cookieHeader = () => [...jar.entries()].filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('; ');
const j = async (path, opts = {}) => {
  const res = await fetch(BASE + path, { ...opts, headers: { ...(opts.headers ?? {}), Cookie: cookieHeader() } });
  storeCookies(res);
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text.slice(0, 200); }
  return { status: res.status, body };
};
const post = (path, body) => j(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// 1. health
const health = await j('/api/health');
ok('health ok, database + recipes', health.status === 200 && health.body?.checks?.database === 'ok' && health.body?.checks?.recipes >= 147, `recipes=${health.body?.checks?.recipes}`);

// 1b. identity mint (audit: session-carrying walk). A fresh @example.lk
// address → pending cookie, no verification code needed for NEW accounts.
const E2E_EMAIL = `e2e-${Date.now()}@example.lk`;
const auth = await post('/api/auth/email', { name: 'E2E Walk', email: E2E_EMAIL });
ok('auth/email mints pending session', auth.status === 200 && auth.body?.ok === true && auth.body?.codeRequired === false, `email=${E2E_EMAIL}`);

// 2. profile (Anuradhapura â€” city-level weather guard)
const prof = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Anuradhapura', diet: 'omnivore', allergies: ['peanuts'],
  age: 34, gender: 'male', weightKg: 84, heightCm: 178, workoutFreq: '3_4', workoutType: 'strength',
  sleepHours: 7, stressLevel: 'moderate', macroPref: 'high_protein', cookingTime: 30,
});
const profileId = prof.body?.profileId;
ok('profile created with targets', prof.status === 200 && !!profileId && prof.body?.targets?.calories > 0, `kcal=${prof.body?.targets?.calories}`);
ok('session bound to profile (pending adopted)', jar.has('pa_user') && (prof.body?.resumed ?? true) && !/^[np]\./.test([...jar.values()].find(v => v.includes('.')) ?? ''), `resumed=${prof.body?.resumed}`);
ok('city weather attached', !!prof.body?.weather?.temperature, `${prof.body?.weather?.temperature}Â°C`);
if (!profileId) process.exit(1);

// 3. generate-plan (audited baseline, instant; AI upgrade in background)
const gen = await post('/api/generate-plan', { profileId });
ok('generate-plan returns baseline', gen.status === 200 && gen.body?.ok === true, `engine=${gen.body?.engine} upgrading=${gen.body?.upgrading}`);

// 4. plan (pre-pay â†’ paywall teaser by design)
const plan1 = await j('/api/plan?profileId=' + profileId);
const prev = plan1.body?.blurredPreview;
ok('plan preview: 3 meals, 6 locked days', plan1.status === 200 && prev?.sampleMeals?.length === 3 && prev?.lockedDays === 6, `engine=${plan1.body?.engine}`);
ok('unpaid profile gets no full plan', plan1.body?.plan === null, 'paywall intact');

// 5. scarcity
const scarcity = await j('/api/scarcity');
ok('scarcity counters live', scarcity.status === 200 && scarcity.body?.totalSpots === 500 && typeof scarcity.body?.spotsLeft === 'number', `spots left=${scarcity.body?.spotsLeft}/${scarcity.body?.totalSpots}`);

// 6. live checkout mint (never completed)
const co = await post('/api/checkout', { profileId, plan: 'monthly' });
ok('checkout mints live session', co.status === 200 && co.body?.mode === 'live' && /cs_live_/.test(co.body?.checkoutUrl ?? ''), 'cs_live session');

// 7. verify endpoint on the UNPAID session â€” must not grant
const sid = decodeURIComponent(co.body.checkoutUrl).match(/cs_live_[a-zA-Z0-9]+/)?.[0];
const ver = await j('/api/checkout/verify?session_id=' + encodeURIComponent(sid));
ok('verify: unpaid session grants nothing', ver.status === 200 && ver.body?.paid === false, `paid=${ver.body?.paid}`);

// 8. gdpr export
const exportResp = await j('/api/export?profileId=' + profileId);
ok('gdpr export returns data', exportResp.status === 200 && JSON.stringify(exportResp.body).length > 1000, `bytes=${JSON.stringify(exportResp.body).length}`);

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS Â· PROFILE_ID=${profileId}`);
process.exit(fails ? 1 : 0);
