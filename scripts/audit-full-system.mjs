// FULL SYSTEM AUDIT — post-fix batch: city weather, account gate,
// email signup, checkout verify, payments, links, health.
const BASE = 'https://platearchitect.com';
const ok = (n, c, d = '') => console.log(`${c ? 'PASS' : 'FAIL'} — ${n}${d ? ' (' + d + ')' : ''}`);

// ── 1. CITY-LEVEL WEATHER (the Anuradhapura complaint) ──
const post = (path, body) => fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const mk = (city) => post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city, diet: 'omnivore', allergies: [], age: 30, gender: 'male',
  weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7,
  stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
  fullName: 'Weather Audit', email: `wx${Date.now()}@example.lk`,
});
const anu = await mk('Anuradhapura');
const col = await mk('Colombo');
ok('Anuradhapura weather present', !!anu.weather?.temperature, `${anu.weather?.temperature}°C ${anu.weather?.description}`);
ok('Colombo weather present', !!col.weather?.temperature, `${col.weather?.temperature}°C ${col.weather?.description}`);
// Hour-proof geocoding proof: temps can legitimately converge (evening), so
// instead of comparing cities to each other, match EACH city against its own
// geocoded station reading. If the app fell back to the country centroid,
// one of the two will mismatch.
for (const [city, res] of [['Anuradhapura', anu], ['Colombo', col]]) {
  const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1`).then(r => r.json());
  const { latitude, longitude } = geo.results?.[0] ?? {};
  const station = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m`).then(r => r.json());
  const match = Math.abs(station.current.temperature_2m - (res.weather?.temperature ?? -99)) <= 1.5;
  ok(`${city} matches its own live station (${latitude?.toFixed(2)},${longitude?.toFixed(2)})`, match, `app=${res.weather?.temperature}°C vs station=${station.current.temperature_2m}°C`);
}

// ── 2. ACCOUNT GATE ──
const meNone = await fetch(BASE + '/api/auth/me').then(r => r.json());
ok('me clean without session', meNone.session === null);
const badEmail = await post('/api/auth/email', { name: 'X', email: 'nope' });
ok('email signup rejects invalid', (await fetch(BASE + '/api/auth/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'X', email: 'nope' }) })).status === 400);
const good = await fetch(BASE + '/api/auth/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Gate Test', email: `gate${Date.now()}@example.lk` }) });
const gateCookie = (good.headers.get('set-cookie') ?? '').split(';')[0];
ok('email signup sets pending session', good.status === 200 && gateCookie.includes('pa_user='));
const mePending = await fetch(BASE + '/api/auth/me', { headers: { Cookie: gateCookie } }).then(r => r.json());
ok('pending session visible', mePending.session?.kind === 'pending', JSON.stringify(mePending.session?.provider));
// assessment adoption: create profile with the pending cookie
const adopted = await fetch(BASE + '/api/profile', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: gateCookie },
  body: JSON.stringify({ goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [], age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30 }),
}).then(r => r.json());
ok('pending session adopts new profile', !!adopted.profileId);

// ── 3. CHECKOUT VERIFY endpoint ──
const noSid = await fetch(BASE + '/api/checkout/verify');
ok('verify without session_id → 400', noSid.status === 400);
const fakeSid = await fetch(BASE + '/api/checkout/verify?session_id=cs_live_fake');
ok('verify with fake id → graceful', fakeSid.status === 200 || fakeSid.status === 404, String(fakeSid.status));

// ── 4. PAYMENTS still green ──
const key = process.env.STRIPE_SECRET_KEY;
const lkP = await mk('Kandy');
const c = await post('/api/checkout', { profileId: lkP.profileId, plan: 'monthly' });
if (c.checkoutUrl && key) {
  const sid = decodeURIComponent(c.checkoutUrl).match(/cs_live_[a-zA-Z0-9]+/)?.[0];
  const s = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sid}`, { headers: { Authorization: `Bearer ${key}` } }).then(r => r.json());
  ok('live checkout session minted', s.amount_total === 999, `amount=${s.amount_total}`);
  // verify endpoint against the REAL session (unpaid → paid:false, no flip)
  const v = await fetch(`${BASE}/api/checkout/verify?session_id=${sid}`).then(r => r.json());
  ok('verify: unpaid session → paid:false (no false entitlement)', v.paid === false, JSON.stringify(v).slice(0, 60));
}

// ── 5. landing / account entry surfaces ──
const landing = await fetch(BASE + '/?geo=global').then(r => r.text());
ok('landing loads', landing.includes('Architect My Plan') || landing.includes('audited'));
const health = await fetch(BASE + '/api/health').then(r => r.json());
ok('health', health.ok && health.checks?.stripe === 'live', `recipes=${health.checks?.recipes}`);

console.log('\nAUDIT DONE');
