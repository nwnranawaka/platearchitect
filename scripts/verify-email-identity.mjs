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

const stamp = Date.now();

// 1. register with a dotted, mixed-case Gmail variant
const reg1 = await post('/api/auth/email', { name: 'Identity Test', email: `N.W.Identity${stamp}@Gmail.com` });
ok('signup accepts dotted/mixed-case form', reg1.status === 200);
const prof1 = await post('/api/profile', assess(), reg1.cookie);
ok('assessment creates profile + binds session', prof1.status === 200 && !!prof1.cookie?.startsWith('pa_user=p.'));

// 2. fresh login with the PLAIN form (different device, same human)
const reg2 = await post('/api/auth/email', { name: 'Identity Test', email: `nwidentity${stamp}@gmail.com` });
const me = await fetch(BASE + '/api/auth/me', { headers: { Cookie: reg2.cookie ?? '' } }).then((r) => r.json());
ok('plain-form login → bound to the SAME profile', me?.session?.kind === 'bound' && me.session.profile?.id === prof1.body.profileId,
  `stored=${me.session?.profile?.email}`);

// 3. re-assessment while logged in → UPDATE, not duplicate
const prof2 = await post('/api/profile', { ...assess('Kandy'), email: `N.W.IDENTITY${stamp}@Gmail.com` }, reg2.cookie);
ok('re-assessment resumes the same profile', prof2.body?.profileId === prof1.body.profileId && prof2.body?.resumed === true);

// 4. exactly ONE profile exists for this identity (count via a second re-assess from another variant)
const reg3 = await post('/api/auth/email', { name: 'Identity Test', email: `n.w.identity.${stamp}@googlemail.com` });
const prof3 = await post('/api/profile', assess(), reg3.cookie);
ok('googlemail variant also resolves to the same profile', prof3.body?.profileId === prof1.body.profileId);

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
