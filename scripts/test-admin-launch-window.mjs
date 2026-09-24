// Proves the admin "arm the 48h window without redeploy" flow against the
// LOCAL preview: login → POST launchEndsAt → /api/launch-offer reflects it →
// clear override → falls back to the wrangler var. Leaves state restored.
const BASE = 'http://127.0.0.1:8787';
const TOKEN = process.argv[2];
if (!TOKEN) {
  console.error('usage: node scripts/test-admin-launch-window.mjs <ADMIN_TOKEN>');
  process.exit(1);
}

const j = async (path, opts = {}) => {
  const r = await fetch(BASE + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers ?? {}) } });
  return { status: r.status, body: await r.json().catch(() => null), cookies: r.headers.getSetCookie?.() ?? [] };
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(30_000); // preview warmup when launched fresh

const results = [];
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};

// login → cookie
const login = await j('/api/admin/login', { method: 'POST', body: JSON.stringify({ token: TOKEN }) });
const cookie = login.cookies.map((c) => c.split(';')[0]).join('; ');
ok('admin login mints session', login.status === 200 && !!cookie, `status=${login.status}`);
const auth = { Cookie: cookie };

// baseline offer deadline
const before = await j('/api/launch-offer');
ok('offer active (var fallback)', before.body.active === true, `endsAt=${before.body.endsAt}`);

// arm override: +2h from now (proves DB > var precedence — must DIFFER from the var)
const override = new Date(Date.now() + 2 * 3600_000).toISOString();
const set = await j('/api/admin/scarcity', { method: 'POST', headers: auth, body: JSON.stringify({ launchEndsAt: override }) });
ok('cockpit sets launchEndsAt', set.status === 200 && set.body?.ok === true, JSON.stringify(set.body?.updated ?? set.body));

const during = await j('/api/launch-offer');
ok('offer endpoint honors override', Math.abs((during.body.endsAt ?? 0) - Date.parse(override)) < 2000, `endsAt=${during.body.endsAt}`);

// clear override → var fallback returns
const clear = await j('/api/admin/scarcity', { method: 'POST', headers: auth, body: JSON.stringify({ launchEndsAt: null }) });
ok('cockpit clears override', clear.status === 200);
const after = await j('/api/launch-offer');
ok('offer falls back to var', after.body.endsAt === before.body.endsAt, `endsAt=${after.body.endsAt}`);

// funnel metrics endpoint
const funnel = await j('/api/admin/campaign-funnel', { headers: auth });
ok('funnel metrics respond', funnel.status === 200 && typeof funnel.body.events === 'object', `events=${Object.keys(funnel.body.events ?? {}).length}`);

// unauthenticated POST must be rejected
const denied = await j('/api/admin/scarcity', { method: 'POST', body: JSON.stringify({ launchEndsAt: override }) });
ok('unauthenticated write denied', denied.status === 401 || denied.status === 403, `status=${denied.status}`);

console.log(results.join('\n'));
console.log(process.exitCode ? 'ADMIN WINDOW TEST FAILED' : 'ADMIN WINDOW TEST PASSED');
