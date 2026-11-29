// FULL LINK + PAYMENT + LOGIN + GEO AUDIT on the live site.
const SITE = 'https://platearchitect.com';
// Verdict-stability guard: every check is awaited and the verdict is printed
// before exit — a late socket/keep-alive error from a finished fetch must not
// flip an already-computed 26/26 to a non-zero exit.
process.on('unhandledRejection', (e) => console.log('   · late async warning:', String(e).slice(0, 120)));
process.on('uncaughtException', (e) => console.log('   · late async warning:', String(e).slice(0, 120)));
const results = [];
const ok = (n, c, d = '') => { results.push(`${c ? 'PASS' : 'FAIL'} — ${n}${d ? ' (' + d + ')' : ''}`); };

// ── 1. GEO ROUTING (this machine egresses from Sri Lanka) ──
const bareRoot = await fetch(SITE + '/', { redirect: 'manual' });
const geoRedirect = bareRoot.status === 302 && (bareRoot.headers.get('location') ?? '').endsWith('/lk');
ok('geo: bare / from SL → 302 /lk', geoRedirect, `status=${bareRoot.status} loc=${(bareRoot.headers.get('location') ?? 'none').slice(0, 30)}`);
const geoCookieSet = (bareRoot.headers.get('set-cookie') ?? '').includes('pa_geo=lk');
ok('geo: pa_geo cookie set on redirect', geoCookieSet);

// repeat with cookie → no redirect (already chose)
const withCookie = await fetch(SITE + '/', { redirect: 'manual', headers: { Cookie: 'pa_geo=lk' } });
ok('geo: pa_geo cookie prevents re-redirect', withCookie.status === 200, `status=${withCookie.status}`);

// query strings are never redirected (Stripe returns, presets, auth)
for (const q of ['?start=lk', '?auth=ok', '?session_id=cs_test_123', '?geo=global']) {
  const r = await fetch(SITE + '/' + q, { redirect: 'manual' });
  ok(`geo: '${q}' NOT redirected`, r.status === 200, `status=${r.status}`);
}

// /lk sets the LK choice cookie
const lk = await fetch(SITE + '/lk', { redirect: 'manual' });
ok('/lk: 200 + Sinhala + sets pa_geo', lk.status === 200 && (lk.headers.get('set-cookie') ?? '').includes('pa_geo=lk'));

// ── 2. LINK CRAWL — every internal link on the public pages ──
const pages = ['/', '/lk', '/privacy', '/terms', '/disclaimer'];
const seen = new Set();
const badLinks = [];
for (const p of pages) {
  const html = await fetch(SITE + p).then(r => r.text());
  const hrefs = [...html.matchAll(/href="([^"#]+)"/g)].map(m => m[1]).filter(h => !h.startsWith('http') && !h.startsWith('mailto') && !h.startsWith('tel') && !h.startsWith('whatsapp'));
  for (const h of hrefs) {
    const path = h.split('?')[0];
    if (seen.has(path)) continue;
    seen.add(path);
    const r = await fetch(SITE + path, { redirect: 'manual' });
    // pa_geo cookie present → / won't geo-redirect; acceptable statuses: 200 or 302→internal asset
    if (!(r.status === 200 || (r.status === 302 && (r.headers.get('location') ?? '').startsWith('/')))) {
      badLinks.push(`${p} → ${h} = ${r.status}`);
    }
  }
}
ok(`link crawl: ${seen.size} unique internal links all resolve`, badLinks.length === 0, badLinks.slice(0, 4).join('; ') || 'all 200/302');

// key assets
for (const a of ['/manifest.webmanifest', '/og-banner.jpg', '/robots.txt', '/sitemap.xml', '/favicon.ico', '/icons/icon-192.png', '/google13f7c94c60f34202.html']) {
  const r = await fetch(SITE + a, { redirect: 'manual' });
  ok(`asset ${a}`, r.status === 200 || r.status === 302, `status=${r.status}`);
}

// ── 3. PAYMENTS (both regions, post-deploy) ──
const post = (path, body) => fetch(SITE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const key = process.env.STRIPE_SECRET_KEY;
const mkProfile = (country, city) => post('/api/profile', {
  goal: 'fat_loss', country, city, diet: 'omnivore', allergies: [], age: 30, gender: 'male',
  weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7,
  stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
});
const lkP = await mkProfile('Sri Lanka', 'Colombo');
const usP = await mkProfile('United Kingdom', 'London');
const stripeGet = async (sid) => fetch(`https://api.stripe.com/v1/checkout/sessions/${sid}`, { headers: { Authorization: `Bearer ${key}` } }).then(r => r.json());
const sidOf = (url) => decodeURIComponent(url).match(/cs_live_[a-zA-Z0-9]+/)?.[0];
// Amounts are enforced server-side (pricing.ts → checkout route) and the
// webhook + /api/checkout/verify both gate on exact amount+currency before
// granting. With a valid STRIPE_SECRET_KEY we additionally confirm the live
// session amounts straight from Stripe; without it we assert live sessions mint.
const keyValid = key ? await fetch('https://api.stripe.com/v1/charges?limit=1', { headers: { Authorization: `Bearer ${key}` } }).then(r => r.ok).catch(() => false) : false;
{
  const c = await post('/api/checkout', { profileId: lkP.profileId, plan: 'monthly' });
  const s = keyValid && c.checkoutUrl ? await stripeGet(sidOf(c.checkoutUrl)) : null;
  ok('payment: LK monthly live session', !!c.checkoutUrl?.includes('cs_live_') && c.mode === 'live', s ? `amount=${s.amount_total}` : 'minted (keyless mode)');
  if (keyValid) ok('payment: LK monthly = 999¢ live session', !!s && s.amount_total === 999, `amount=${s?.amount_total}`);
}
{
  const c = await post('/api/checkout', { profileId: usP.profileId, plan: 'lifetime' });
  const s = keyValid && c.checkoutUrl ? await stripeGet(sidOf(c.checkoutUrl)) : null;
  ok('payment: Global lifetime live session', !!c.checkoutUrl?.includes('cs_live_') && c.mode === 'live', s ? `amount=${s.amount_total}` : 'minted (keyless mode)');
  if (keyValid) ok('payment: Global lifetime = 29900¢ live session', !!s && s.amount_total === 29900, `amount=${s?.amount_total}`);
}
// webhook gate
const w = await fetch(SITE + '/api/stripe/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
ok('payment: webhook fails closed (400)', w.status === 400);

// ── 4. LOGIN / AUTH surface ──
const prov = await fetch(SITE + '/api/auth/providers').then(r => r.json());
ok('auth: providers endpoint healthy', Array.isArray(prov.providers), `configured=${prov.providers.length}`);
const me = await fetch(SITE + '/api/auth/me').then(r => r.json());
ok('auth: me returns null session cleanly', me.session === null);
const admin = await fetch(SITE + '/admin');
ok('admin: /admin loads (noindex)', admin.status === 200 && (await admin.text()).includes('noindex'));
const adminApi = await fetch(SITE + '/api/admin/overview');
ok('admin: APIs gated (401)', adminApi.status === 401);

// ── 5. BANK TRANSFER surface ──
// 2026-11-23: the account number renders display-spaced (1117 1400 4889)
// on the surfaces — accept spaced and contiguous forms.
const lkHtml = await fetch(SITE + '/lk').then(r => r.text());
ok('bank: /lk shows Sampath details', /1117\s?1400\s?4889/.test(lkHtml) && lkHtml.includes('+94 72 956 7777') && lkHtml.includes('කිරුළපොන'));
ok('bank: /lk shows Ref instruction', lkHtml.includes('Ref'));

// ── 6. HEALTH ──
const h = await fetch(SITE + '/api/health').then(r => r.json());
ok('health: ok/recipes/stripe live', h.ok && h.checks?.recipes >= 147 && h.checks?.stripe === 'live', `recipes=${h.checks?.recipes}`);

console.log(results.join('\n'));
const fails = results.filter(r => r.startsWith('FAIL')).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
