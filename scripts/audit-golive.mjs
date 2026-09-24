// Go-live audit — infra, security, and claims surface checks.
const SITE = 'https://platearchitect.com';
const out = {};

// 1. response headers
const h = await fetch(SITE);
out.headers = {
  status: h.status,
  server: h.headers.get('server'),
  frameOptions: h.headers.get('x-frame-options'),
  contentTypeOptions: h.headers.get('x-content-type-options'),
  referrerPolicy: h.headers.get('referrer-policy'),
  hsts: h.headers.get('strict-transport-security'),
  cacheControl: h.headers.get('cache-control'),
};

// 2. unauthenticated data exposure
const bogus = await fetch(SITE + '/api/export?profileId=cmtrbogus000000notreal');
out.exportBogus = bogus.status; // 404 expected — no data leak
const planNoPay = await fetch(SITE + '/api/plan?profileId=cmtrf7qlr000301s6pglvak3x').then(r => r.json());
out.planUnpaid = { hasFullPlan: !!planNoPay.plan, hasBlurred: !!planNoPay.blurredPreview, locked: planNoPay.locked ?? 'n/a' };

// 3. infra surfaces
for (const p of ['/robots.txt', '/sitemap.xml', '/manifest.webmanifest', '/google13f7c94c60f34202.html', '/icons/icon-192.png', '/favicon.ico']) {
  const r = await fetch(SITE + p);
  out[p] = r.status;
}

// 4. API hardening probes
const gen = await fetch(SITE + '/api/generate-plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
out.generateNoBody = gen.status; // 400 expected
const swapNoAuth = await fetch(SITE + '/api/plan/swap', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profileId: 'x', day: 1, slot: 'dinner', recipeId: 'y' }) });
out.swapBogus = swapNoAuth.status; // 404 expected
const webhook = await fetch(SITE + '/api/stripe/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
out.webhookUnsigned = webhook.status; // 400 expected

// 5. countries count (claims: 46 countries)
const countries = await fetch(SITE + '/api/recipes/liked-candidates?diet=omnivore&country=United%20States').then(r => r.json());
out.likedCandidates = countries.candidates?.length ?? 0;

console.log(JSON.stringify(out, null, 1));
