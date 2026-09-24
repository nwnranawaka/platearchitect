// Facebook (and Google) OAuth dialog probes.
// LIVE app + whitelisted redirect_uri → dialog/login page (200, login markup).
// Dev-mode app or bad redirect_uri → Facebook error page mentioning the problem.
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };

// 1. mint fresh start URLs from our own API
for (const provider of ['facebook', 'google']) {
  const start = await fetch(`https://platearchitect.com/api/auth/start?provider=${provider}`, { redirect: 'manual' });
  const dialogUrl = start.headers.get('location');
  ok(`${provider}: start mints OAuth redirect`, start.status === 307 && dialogUrl?.includes(provider === 'facebook' ? 'facebook.com' : 'accounts.google.com'), `${start.status}`);

  // 2. probe the provider dialog (follow to the login page)
  const r = await fetch(dialogUrl, { redirect: 'follow' });
  const html = await r.text();
  // note: `access_denied` appears inside Facebook's own cancel_url plumbing
  // on every live dialog — not a config error, so it is not flagged here.
  const bad = /URL Blocked|not whitelisted|Can't Load URL|redirect_uri_mismatch|App Not Set Up|is inactive/i.test(html);
  const looksLikeLogin = /login|email|password|sign in|continue/i.test(html);
  ok(`${provider}: dialog reachable (200)`, r.status === 200, `${r.status}, ${html.length} bytes`);
  ok(`${provider}: dialog shows no config error`, !bad, bad ? html.match(/(URL Blocked|not whitelisted|Can't Load URL|redirect_uri_mismatch|App Not Set Up|is inactive)/i)?.[0] ?? 'flagged' : 'clean');
  ok(`${provider}: dialog renders login/consent UI`, looksLikeLogin);
}

// 3. callback without code → graceful: redirects into the app (final 200 landing)
const cb = await fetch('https://platearchitect.com/api/auth/callback/facebook?state=xyz');
ok('facebook callback w/o code resolves gracefully', cb.status === 200, `${cb.status}`);
const cbBody = await cb.text().catch(() => '');
ok('facebook callback leaks no stack trace', !/at \/srv|at node:|Error: /i.test(cbBody));

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
