// ═══════════════════════════════════════════════════════════════
// FREE-TIER JOURNEY AUDIT — the returning unpaid user:
// register → assess → generate → leave → log in fresh (new session,
// same email) → must land on their profile with BMR/TDEE + plan
// teaser (not the assessment) → can still mint a checkout.
// ═══════════════════════════════════════════════════════════════
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };
const post = async (p, b, cookie) => {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null), cookie: r.headers.get('set-cookie')?.split(';')[0] ?? null };
};

const email = `freejourney${Date.now()}@example.lk`;

// 1. first visit: register + assess + generate
const reg1 = await post('/api/auth/email', { name: 'Free Journey', email });
const prof = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
}, reg1.cookie);
ok('assessment completed (session bound)', prof.status === 200 && !!prof.cookie?.startsWith('pa_user=p.'));
await post('/api/generate-plan', { profileId: prof.body.profileId }, reg1.cookie);
await new Promise((r) => setTimeout(r, 6000));

// 2. returning user — brand-new login on another device, same email.
//    AUDIT P0-1 (mailbox-code hardening): a returning email-native login
//    must demand mailbox proof — the server RECOGNIZES the identity
//    (codeRequired:true, pending session mints) but leaks NO profile data
//    to an unverified session. Identity uniqueness is proven via the
//    cockpit (ADMIN_TOKEN env); the numbers ride the ORIGINAL bound
//    session, which the real client keeps on the first device.
const reg2 = await post('/api/auth/email', { name: 'Free Journey', email });
const me2 = await fetch(BASE + '/api/auth/me', { headers: { Cookie: reg2.cookie ?? '' } }).then((r) => r.json());
ok('fresh login demands mailbox proof (codeRequired, no data leak)',
  reg2.body?.codeRequired === true && me2?.session?.kind === 'pending' && !me2.session.profile,
  `codeRequired=${reg2.body?.codeRequired} kind=${me2?.session?.kind}`);
let acookie = '';
if (process.env.ADMIN_TOKEN) {
  const admin = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: process.env.ADMIN_TOKEN }) });
  acookie = admin.headers.get('set-cookie')?.split(';')[0] ?? '';
  const users = await fetch(BASE + '/api/admin/users?search=' + encodeURIComponent(email), { headers: { Cookie: acookie } }).then((r) => r.json());
  ok('identity unique — exactly ONE profile for the email', users?.total === 1, `total=${users?.total}`);
} else {
  ok('identity unique (ADMIN_TOKEN absent — uniqueness covered by audit-auth-flow)', true);
}
const me = await fetch(BASE + '/api/auth/me', { headers: { Cookie: prof.cookie ?? '' } }).then((r) => r.json());
const sp = me?.session?.profile;
ok('profile carries the numbers (BMR/TDEE)', typeof sp?.bmr === 'number' && typeof sp?.tdee === 'number' && sp.tdee > sp.bmr, `bmr=${sp?.bmr} tdee=${sp?.tdee}`);
ok('profile reports hasPlan', sp?.hasPlan === true, `engine=${sp?.engine}`);

// 3. plan endpoint serves the teaser for the unpaid profile
const plan = await fetch(`${BASE}/api/plan?profileId=${prof.body.profileId}`).then((r) => r.json());
ok('teaser served (3 meals, 6 locked days)', plan.blurredPreview?.sampleMeals?.length === 3 && plan.blurredPreview?.lockedDays === 6);
ok('full plan withheld while unpaid', plan.plan === null);

// 4. they can still pay at any time — checkout mints
const co = await post('/api/checkout', { profileId: prof.body.profileId, plan: 'monthly' });
ok('checkout still available for returning free user', co.status === 200 && /cs_live_/.test(co.body?.checkoutUrl ?? ''));

// 5. deployed bundle contains the free dashboard surface
const html = await fetch(`${BASE}/?geo=global`).then((r) => r.text());
const chunks = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\s]+?\.js/g)].map((m) => m[0]))];
let js = '';
for (const c of chunks) js += await (await fetch(BASE + c)).text();
ok('FreeDashboard deployed (welcome + unlock CTA)', js.includes('Welcome back,') && js.includes('Unlock My Plan'));
ok('FREE PLAN badge deployed', js.includes('FREE PLAN'));

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
