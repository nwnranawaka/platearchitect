// Verify security headers + favicon + fleet-wide plan-quality summary.
const SITE = 'https://platearchitect.com';

const h = await fetch(SITE);
const headers = {
  frameOptions: h.headers.get('x-frame-options'),
  contentTypeOptions: h.headers.get('x-content-type-options'),
  referrerPolicy: h.headers.get('referrer-policy'),
  hsts: h.headers.get('strict-transport-security')?.slice(0, 40),
  permissionsPolicy: h.headers.get('permissions-policy'),
};
console.log('security headers:', JSON.stringify(headers));

const fav = await fetch(SITE + '/favicon.ico', { redirect: 'manual' });
console.log('favicon.ico:', fav.status, '→', fav.headers.get('location'));

const health = await fetch(SITE + '/api/health').then(r => r.json());
console.log('health:', JSON.stringify({ ok: health.ok, recipes: health.checks?.recipes, stripe: health.checks?.stripe }));
