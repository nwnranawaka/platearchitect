// Verify the health batch live: hot-city water bonus, heat protocol note,
// realistic goal line, snack sanity in a fresh plan, and /lk login link.
const BASE = 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };
const post = async (p, b, c) => {
  const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(c ? { Cookie: c } : {}) }, body: JSON.stringify(b) });
  return { body: await r.json().catch(() => null), cookie: r.headers.get('set-cookie')?.split(';')[0] ?? null };
};

// 1. hot-city water (Anuradhapura is hot right now — El Niño)
const reg = await fetch(BASE + '/api/auth/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Heat Test', email: `heat${Date.now()}@example.lk` }) });
const cookie = reg.headers.get('set-cookie').split(';')[0];
const wx = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=8.31&longitude=80.40&current=temperature_2m')).json();
const temp = wx.current.temperature_2m;
const prof = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Anuradhapura', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
}, cookie);
const baseWater = Math.round(75 * 0.035 * 10) / 10; // 2.6 L baseline for 75 kg
const expected = temp >= 35 ? baseWater + 1.5 : temp >= 33 ? baseWater + 1.0 : temp >= 31 ? baseWater + 0.7 : temp >= 29 ? baseWater + 0.4 : baseWater;
ok(`water adapts to heat (${temp}°C)`, Math.abs(prof.body?.targets?.water - expected) < 0.11, `water=${prof.body?.targets?.water}L (base ${baseWater} + heat bonus), expected ~${expected}`);

// 2. cool-city control (London)
const reg2 = await fetch(BASE + '/api/auth/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Cool Test', email: `cool${Date.now()}@example.lk` }) });
const cookie2 = reg2.headers.get('set-cookie').split(';')[0];
const prof2 = await post('/api/profile', {
  goal: 'fat_loss', country: 'United Kingdom', city: 'London', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
}, cookie2);
const wx2 = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&current=temperature_2m')).json();
ok(`cool city water stays near baseline (${wx2.current.temperature_2m}°C)`, prof2.body?.targets?.water <= baseWater + 0.45, `water=${prof2.body?.targets?.water}L`);

// 3. plan heat protocol + snack sanity in the hot plan
await post('/api/generate-plan', { profileId: prof.body.profileId }, cookie);
await new Promise((r) => setTimeout(r, 6000));
const plan = await fetch(`${BASE}/api/plan?profileId=${prof.body.profileId}`).then((r) => r.json());
const note = plan.blurredPreview?.weatherNote ?? '';
ok('heat protocol note when hot', temp >= 31 ? /HEAT PROTOCOL|cooling/i.test(note) : true, note.slice(0, 90) || '(no note)');
ok('gotukola no longer a snack', (await fetch(`${BASE}/api/recipes/liked-candidates?diet=vegan&country=Sri+Lanka`).then((r) => r.json())).candidates.every((c) => !/gotu kola sambol/i.test(c.name) || c.mealType !== 'snack'), 'slot fixed');

// 4. /lk login link + whatsapp
const lk = await (await fetch(BASE + '/lk')).text();
ok('/lk has Log in link', lk.includes('පිවිසෙන්න')); // 2026-11-24: compact Sinhala label on mobile
ok('/lk footer has WhatsApp support', lk.includes('+94 72 956 7777'));

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
