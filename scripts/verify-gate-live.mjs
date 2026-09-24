// Task-28 live deployment verification: registration gate, tap-to-type inputs,
// payment-return handling — checked against the actually-served JS bundle.
// Read-only + one stateless POST /api/auth/email (mints a pending cookie, no DB row).
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
};

// 1. landing HTML → collect served chunk URLs
const html = await (await fetch(`${BASE}/?geo=global`, { redirect: 'follow' })).text();
const chunkUrls = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\s]+?\.js/g)].map((m) => m[0]))];
check('landing serves _next chunks', chunkUrls.length > 0, `${chunkUrls.length} chunk(s)`);

// 2. concat chunks → marker greps (static imports land in the initial graph)
let js = '';
for (const u of chunkUrls) js += await (await fetch(BASE + u)).text();
check('AccountGate email CTA deployed', js.includes('Start my free assessment'));
check('AccountGate social buttons deployed', js.includes('Continue with ')); // label renders from /api/auth/providers
check('tap-to-type NumberField deployed', /inputMode:\s*"decimal"/.test(js));
check('Stripe return (?session_id) verify wired', js.includes('checkout/verify'));

// 3. email signup mints the 3-part b64 pending session
const r = await fetch(`${BASE}/api/auth/email`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'Bundle Check', email: 'bundle.check@platearchitect.test' }),
});
const setCookie = r.headers.get('set-cookie') ?? '';
const m = setCookie.match(/pa_user=([^;]+)/);
const token = m ? decodeURIComponent(m[1]) : '';
check('email signup returns 200', r.status === 200);
check('pending cookie format n.<b64url>.<expiry>.<hmac-b64url>', /^n\.[A-Za-z0-9_=-]+\.\d+\.[A-Za-z0-9_=-]+$/.test(token) && token.split('.').length === 4, token.slice(0, 14) + '…');
if (token.startsWith('n.')) {
  try {
    const blob = JSON.parse(
      Buffer.from(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    );
    check(
      'pending blob payload correct',
      blob.provider === 'email' && blob.email === 'bundle.check@platearchitect.test' && !!blob.name,
      `provider=${blob.provider}`,
    );
  } catch (e) {
    check('pending blob payload correct', false, e.message);
  }
}

const fails = results.filter((x) => !x.ok);
console.log(`\n${results.length - fails.length}/${results.length} PASS`);
process.exit(fails.length ? 1 : 0);
