// Social auth audit — providers configured, start URLs valid, callbacks gated.
const BASE = 'https://platearchitect.com';

// 1. providers list
const prov = await fetch(BASE + '/api/auth/providers').then(r => r.json());
console.log('providers:', JSON.stringify(prov.providers));
console.log(prov.providers?.length === 2 ? 'PASS — Google + Facebook configured' : 'FAIL');
console.log(prov.providers?.some(p => p.id === 'apple') ? 'FAIL — apple still listed' : 'PASS — Apple removed');

// 2. start redirects to real provider domains with correct client ids
const g = await fetch(BASE + '/api/auth/start?provider=google', { redirect: 'manual' });
const gUrl = g.headers.get('location') ?? '';
console.log(g.status === 307 && gUrl.startsWith('https://accounts.google.com/o/oauth2/v2/auth') ? 'PASS — google authorize 307' : 'FAIL — ' + g.status + ' ' + gUrl.slice(0, 60));
console.log(gUrl.includes('client_id=203299543953-gkoomtlihmlpcm22e878cc017fjmvlod.apps.googleusercontent.com') ? 'PASS — google client_id in URL' : 'FAIL — client_id missing');
console.log(gUrl.includes(encodeURIComponent('https://platearchitect.com/api/auth/callback/google')) ? 'PASS — google redirect_uri correct' : 'FAIL — redirect_uri');
console.log(gUrl.includes('code_challenge') ? 'PASS — PKCE present' : 'FAIL — no PKCE');

const f = await fetch(BASE + '/api/auth/start?provider=facebook', { redirect: 'manual' });
const fUrl = f.headers.get('location') ?? '';
console.log(f.status === 307 && fUrl.startsWith('https://www.facebook.com/v19.0/dialog/oauth') ? 'PASS — facebook authorize 307' : 'FAIL — ' + f.status);
console.log(fUrl.includes('client_id=2625131271263119') ? 'PASS — facebook app id in URL' : 'FAIL — app id missing');
console.log(fUrl.includes(encodeURIComponent('https://platearchitect.com/api/auth/callback/facebook')) ? 'PASS — facebook redirect_uri correct' : 'FAIL — redirect_uri');

// 3. apple now gracefully unconfigured
const a = await fetch(BASE + '/api/auth/start?provider=apple', { redirect: 'manual' });
console.log((a.headers.get('location') ?? '').includes('auth=unconfigured') ? 'PASS — apple start → unconfigured' : 'FAIL');

// 4. callback state gate still blocks
const cb = await fetch(BASE + '/api/auth/callback/google?code=x&state=y', { redirect: 'manual' });
console.log((cb.headers.get('location') ?? '').includes('auth=') ? 'PASS — forged callback rejected' : 'FAIL');

// 5. me/logout clean
const me = await fetch(BASE + '/api/auth/me').then(r => r.json());
console.log(me.session === null ? 'PASS — me null' : 'FAIL');
const out = await fetch(BASE + '/api/auth/logout', { method: 'POST' });
console.log(out.status === 200 ? 'PASS — logout' : 'FAIL');

// 6. landing renders the two buttons
const home = await fetch(BASE + '/lk').then(r => r.text()); // /lk has no social row; check main via geo=global
const en = await fetch(BASE + '/?geo=global').then(r => r.text());
console.log(en.includes('/api/auth/start?provider=google') && en.includes('/api/auth/start?provider=facebook') ? 'PASS — buttons rendered on landing' : 'FAIL — buttons not in HTML (client-side fetch renders them — check in browser)');
