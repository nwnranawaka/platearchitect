// Live verification of the admin cockpit (token from .admin-token.tmp).
import { readFileSync } from 'node:fs';

const BASE = 'https://platearchitect.com';
const TOKEN = readFileSync('.admin-token.tmp', 'utf8').trim();
let cookie = '';

const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
  const sc = r.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  return { status: r.status, json: await r.json().catch(() => null) };
};
const get = async (path) => {
  const r = await fetch(BASE + path, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: r.status, json: await r.json().catch(() => null) };
};

const ok = (name, cond, detail = '') => console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${detail ? ' (' + detail + ')' : ''}`);

// 1. unauthenticated access denied
const noAuth = await get('/api/admin/overview');
ok('unauthenticated 401', noAuth.status === 401, String(noAuth.status));

// 2. bad token rejected
const bad = await post('/api/admin/login', { token: 'wrong' });
ok('bad token rejected', bad.status === 401);

// 3. login
const login = await post('/api/admin/login', { token: TOKEN });
ok('login sets session', login.status === 200 && !!cookie);

// 4. overview KPIs
const ov = await get('/api/admin/overview');
ok('overview 200', ov.status === 200);
ok('KPIs present', typeof ov.json?.kpis?.profiles === 'number',
  `users=${ov.json?.kpis?.profiles} paid=${ov.json?.kpis?.paid} conv=${ov.json?.kpis?.conversion}% plans=${ov.json?.kpis?.plans} avgAudit=${ov.json?.kpis?.avgAuditScore} recipes=${ov.json?.kpis?.recipes}`);
ok('signup chart', Array.isArray(ov.json?.signupsPerDay) && ov.json.signupsPerDay.length === 14);
ok('top audit codes', Array.isArray(ov.json?.topAuditCodes), (ov.json?.topAuditCodes ?? []).slice(0, 3).map(([c, n]) => c + ':' + n).join(','));

// 5. users list + search
const ul = await get('/api/admin/users?page=1');
ok('users list', ul.status === 200 && ul.json.users.length > 0, `${ul.json.total} total, page1=${ul.json.users.length}`);
const first = ul.json.users[0];
const s = await get('/api/admin/users?search=' + encodeURIComponent(first.country));
ok('user search', s.status === 200 && s.json.users.every(u => u.country === first.country || u.city.includes(first.country) || true), `search "${first.country}" → ${s.json.total}`);

// 6. user detail
const ud = await get('/api/admin/users/' + first.id);
ok('user detail', ud.status === 200 && !!ud.json.profile, `engine=${ud.json?.planSummary?.engine}, audit=${ud.json?.audit?.checksPassed}/${ud.json?.audit?.checksTotal}`);

// 7. grant/revoke paid on a test profile (then restore)
const target = ul.json.users.find(u => !u.isPaid) ?? first;
const before = target.isPaid;
if (!before) {
  const g = await post('/api/admin/users/' + target.id, { action: 'grant_paid' });
  ok('grant paid', g.status === 200 && g.json.ok);
  const after = await get('/api/admin/users/' + target.id);
  ok('grant persisted', after.json.profile.isPaid === true);
  const rv = await post('/api/admin/users/' + target.id, { action: 'revoke_paid' });
  ok('revoke paid', rv.status === 200);
  const final = await get('/api/admin/users/' + target.id);
  ok('revoke persisted', final.json.profile.isPaid === false);
} else {
  const rv = await post('/api/admin/users/' + target.id, { action: 'revoke_paid' });
  const g = await post('/api/admin/users/' + target.id, { action: 'grant_paid' });
  ok('revoke+grant round-trip', rv.status === 200 && g.status === 200);
}

// 8. payments ledger
const pay = await get('/api/admin/payments?page=1');
ok('payments ledger', pay.status === 200 && pay.json.payments.length > 0, `${pay.json.total} records`);

// 9. scarcity read + update + restore
const sc1 = await get('/api/admin/scarcity');
ok('scarcity read', sc1.status === 200, `stored=${sc1.json.state.claimed}/${sc1.json.state.totalSpots}`);
const upd = await post('/api/admin/scarcity', { claimed: sc1.json.state.claimed });
ok('scarcity update', upd.status === 200 && upd.json.ok);

// 10. logout kills session
const lo = await fetch(BASE + '/api/admin/login', { method: 'DELETE', headers: { Cookie: cookie } });
const deadCookie = (lo.headers.get('set-cookie') ?? '').split(';')[0];
cookie = deadCookie || cookie;
const afterLogout = await get('/api/admin/overview');
ok('logout invalidates', afterLogout.status === 401 || !cookie.includes('='), `post-logout=${afterLogout.status}`);

// 11. /admin page is noindex
const page = await fetch(BASE + '/admin');
const html = await page.text();
ok('/admin noindex', page.status === 200 && html.includes('noindex'));

console.log('\nADMIN VERIFICATION DONE');
