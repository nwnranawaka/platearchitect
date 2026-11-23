// ═══════════════════════════════════════════════════════════════
// EMAIL-IDENTITY AUDIT — one human, one account, across email
// variants. Simulates the owner's broken journey: register with a
// dotted/mixed-case Gmail, log in with the plain form, re-assess —
// every step must resolve to the SAME profile.
// ═══════════════════════════════════════════════════════════════
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };
const post = async (p, b, cookie) => {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null), cookie: r.headers.get('set-cookie')?.split(';')[0] ?? null };
};
const assess = (city = 'Colombo') => ({
  goal: 'fat_loss', country: 'Sri Lanka', city, diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
  fullName: '', email: '', whatsapp: '', cuisinePref: 'local',
});

// rate-limit tolerant: /api/auth/email is 10/10min per IP — sweeps can
// brush the limit; retry with backoff when the response lacks codeRequired.
const postEmail = async (body) => {
  for (let i = 0; i < 4; i++) {
    const r = await post('/api/auth/email', body);
    if (r.status === 200 && r.body && 'codeRequired' in r.body) return r;
    await new Promise((res) => setTimeout(res, 20000 * (i + 1)));
  }
  return post('/api/auth/email', body);
};

const stamp = Date.now();

// 1. register with a dotted, mixed-case Gmail variant
const reg1 = await postEmail({ name: 'Identity Test', email: `N.W.Identity${stamp}@Gmail.com` });
ok('signup accepts dotted/mixed-case form', reg1.status === 200);
const prof1 = await post('/api/profile', assess(), reg1.cookie);
ok('assessment creates profile + binds session', prof1.status === 200 && !!prof1.cookie?.startsWith('pa_user=p.'));

// 2. fresh login with the PLAIN form (different device, same human).
//    AUDIT P0-1: returning email-native logins demand mailbox proof — the
//    server must RECOGNIZE the normalized identity (codeRequired:true, dots
//    and case ignored) while leaking NO profile data to an unverified session.
const reg2 = await postEmail({ name: 'Identity Test', email: `nwidentity${stamp}@gmail.com` });
const me2 = await fetch(BASE + '/api/auth/me', { headers: { Cookie: reg2.cookie ?? '' } }).then((r) => r.json());
ok('plain-form login recognized → mailbox proof demanded (no data leak)',
  reg2.body?.codeRequired === true && me2?.session?.kind === 'pending' && !me2.session.profile,
  `codeRequired=${reg2.body?.codeRequired}`);

// 3. re-assessment on the ORIGINAL bound session with a variant-cased email
//    → UPDATE, not duplicate (normalizeEmail applied at update)
const prof2 = await post('/api/profile', { ...assess('Kandy'), email: `N.W.IDENTITY${stamp}@Gmail.com` }, prof1.cookie);
ok('re-assessment resumes the same profile', prof2.body?.profileId === prof1.body.profileId && prof2.body?.resumed === true);

// 4. exactly ONE profile exists for this identity — every variant login is
//    recognized (codeRequired) and the cockpit counts a single row.
const reg3 = await postEmail({ name: 'Identity Test', email: `n.w.identity.${stamp}@googlemail.com` });
const recognized = reg3.body?.codeRequired === true;
let total = null;
if (process.env.ADMIN_TOKEN) {
  const admin = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: process.env.ADMIN_TOKEN }) });
  const acookie = admin.headers.get('set-cookie')?.split(';')[0] ?? '';
  const users = await fetch(BASE + '/api/admin/users?search=' + encodeURIComponent(`nwidentity${stamp}`), { headers: { Cookie: acookie } }).then((r) => r.json());
  total = users?.total ?? null;
  ok('googlemail variant recognized + identity unique (ONE profile)',
    recognized && total === 1, `codeRequired=${recognized} total=${total}`);
} else {
  ok('googlemail variant recognized (ADMIN_TOKEN absent — count covered by audit-auth-flow)', recognized);
}

// 5. plan flow intact for the resumed profile
await post('/api/generate-plan', { profileId: prof1.body.profileId }, reg1.cookie);
await new Promise((r) => setTimeout(r, 5000));
const plan = await fetch(`${BASE}/api/plan?profileId=${prof1.body.profileId}`).then((r) => r.json());
ok('plan serves for the unified identity', !!plan.blurredPreview?.sampleMeals?.length, `${plan.blurredPreview?.sampleMeals?.length} teaser meals`);

// 6. new-window checkout deployed
const html = await fetch(`${BASE}/?geo=global`).then((r) => r.text());
const chunks = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\s]+?\.js/g)].map((m) => m[0]))];
let js = '';
for (const c of chunks) js += await (await fetch(BASE + c)).text();
ok('checkout opens in a new window + waits in-app', js.includes('finish in the new window') && js.includes('window.open'));

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
