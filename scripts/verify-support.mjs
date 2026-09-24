// SUPPORT-FLOW AUDIT — user sends from app → admin sees/replies.
// Uses the real ADMIN_TOKEN (env) for cockpit API access.
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };
const post = async (p, b, cookie) => {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null), cookie: r.headers.get('set-cookie')?.split(';')[0] ?? null };
};

// 1. validation gate
const bad = await post('/api/support', { message: 'hi' });
ok('support rejects too-short message', bad.status === 400);

// 2. anonymous send
const anon = await post('/api/support', { message: 'Support audit: anonymous question about the founder price.', email: 'support-audit@example.lk' });
ok('anonymous user can send', anon.status === 201 && anon.body?.ok === true);

// 3. rate limit (same email within a minute)
const again = await post('/api/support', { message: 'Second message immediately — should be limited.', email: 'support-audit@example.lk' });
ok('rate limit: second message within a minute rejected', again.status === 429);

// 4. logged-in user send (session attaches identity)
const reg = await post('/api/auth/email', { name: 'Support Session', email: `support-sess${Date.now()}@example.lk` });
const sess = await post('/api/support', { message: 'Support audit: sent with a registered session.' }, reg.cookie);
ok('session user can send', sess.status === 201);

// 5. admin login + inbox
const TOKEN = process.env.ADMIN_TOKEN;
if (!TOKEN) { console.log('FAIL | admin login (ADMIN_TOKEN missing in env)'); process.exit(1); }
const login = await post('/api/admin/login', { token: TOKEN });
const adminCookie = login.cookie;
ok('admin login', login.status === 200 && !!adminCookie);

const inbox = await fetch(BASE + '/api/admin/support', { headers: { Cookie: adminCookie ?? '' } }).then((r) => r.json());
ok('admin inbox lists messages', Array.isArray(inbox.messages) && inbox.messages.length >= 2, `${inbox.counts?.new} new / ${inbox.counts?.total} total`);
const mine = inbox.messages.find((m) => m.message.includes('anonymous question'));
ok('anonymous message visible to admin', !!mine);

// 6. mark read
const read = await post('/api/admin/support', { id: mine.id, action: 'read' }, adminCookie);
ok('mark read works', read.status === 200);

// 7. reply (emailed when address present)
const reply = await post('/api/admin/support', { id: mine.id, action: 'reply', reply: 'Audit reply: confirmed working. — Team' }, adminCookie);
ok('admin reply accepted', reply.status === 200 && reply.body?.ok === true, `emailed=${reply.body?.emailed}`);

// 8. inbox reflects replied state
const inbox2 = await fetch(BASE + '/api/admin/support', { headers: { Cookie: adminCookie ?? '' } }).then((r) => r.json());
const mine2 = inbox2.messages.find((m) => m.id === mine.id);
ok('message shows replied + stored reply', mine2?.status === 'replied' && (mine2?.adminReply ?? '').includes('Audit reply'));

// 9. admin APIs stay guarded without the cookie
const guarded = await fetch(BASE + '/api/admin/support');
ok('support admin API gated (401)', guarded.status === 401);

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
