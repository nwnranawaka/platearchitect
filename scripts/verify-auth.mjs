// Live verification of the social-auth surface (providers unconfigured = graceful).
const BASE = 'https://platearchitect.com';

const prov = await fetch(BASE + '/api/auth/providers').then(r => r.json());
console.log('providers endpoint:', JSON.stringify(prov), '(empty until you set provider secrets — buttons hidden)');

const me = await fetch(BASE + '/api/auth/me').then(r => r.json());
console.log('me (no session):', JSON.stringify(me));

const start = await fetch(BASE + '/api/auth/start?provider=google', { redirect: 'manual' });
console.log('start google (unconfigured):', start.status, '→', start.headers.get('location'));

const startBad = await fetch(BASE + '/api/auth/start?provider=x', { redirect: 'manual' });
console.log('start bogus:', startBad.status, '→', startBad.headers.get('location'));

const cb = await fetch(BASE + '/api/auth/callback/google?code=x&state=y', { redirect: 'manual' });
console.log('callback without handshake:', cb.status, '→', cb.headers.get('location'), '(state check blocks)');

const out = await fetch(BASE + '/api/auth/logout', { method: 'POST' });
console.log('logout:', out.status, '| cookie cleared:', (out.headers.get('set-cookie') ?? '').includes('Max-Age=0'));

const privacy = await fetch(BASE + '/privacy').then(r => r.text());
console.log('privacy has social section:', privacy.includes('Social sign-in'));
