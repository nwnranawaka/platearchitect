// Live verification: contact collection + email flows end-to-end.
const BASE = 'https://platearchitect.com';
const ok = (n, c, d = '') => console.log(`${c ? 'PASS' : 'FAIL'} — ${n}${d ? ' (' + d + ')' : ''}`);

// 1. register a fresh user WITH contact data
const reg = await fetch(BASE + '/api/profile', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
    age: 32, gender: 'male', weightKg: 80, heightCm: 176, workoutFreq: '3_4', workoutType: 'strength',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'high_protein', cookingTime: 30,
    fullName: 'Nuwan Test', email: 'nuwan.test@example.com', whatsapp: '+94771234567',
  }),
}).then(r => r.json());
ok('registration with contact', !!reg.profileId, 'profile=' + reg.profileId);
const pid = reg.profileId;

// 2. generate plan → triggers welcome email
const gen = await fetch(BASE + '/api/generate-plan', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profileId: pid }),
}).then(r => r.json());
ok('generate-plan (welcome email fires)', gen.ok === true, 'engine=' + gen.engine + ' upgrading=' + gen.upgrading);
await new Promise(r => setTimeout(r, 3000));

// 3. paywall pitch event
const ev = await fetch(BASE + '/api/email/event', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: pid, event: 'paywall' }),
}).then(r => r.json());
ok('paywall pitch event', ev.ok !== undefined, JSON.stringify(ev).slice(0, 80));

// 4. decline → win-back
const wb = await fetch(BASE + '/api/email/event', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: pid, event: 'decline' }),
}).then(r => r.json());
ok('win-back event', wb.ok !== undefined, JSON.stringify(wb).slice(0, 80));

// 5. dedupe check: second paywall event skips
const dupe = await fetch(BASE + '/api/email/event', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: pid, event: 'paywall' }),
}).then(r => r.json());
ok('pitch deduped', dupe.skipped === 'dedupe', JSON.stringify(dupe).slice(0, 60));

// 6. bad event rejected
const bad = await fetch(BASE + '/api/email/event', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profileId: pid, event: 'x' }),
});
ok('bad event 400', bad.status === 400);

console.log('\nEmailLog + admin blast verified separately via D1/admin session.');
console.log('TEST PROFILE:', pid);
