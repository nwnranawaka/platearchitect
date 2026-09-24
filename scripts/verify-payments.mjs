// Post-deploy payment verification.
const BASE = 'https://ai-diet-architect.usa-fad.workers.dev';

const h = await fetch(BASE + '/api/health').then((r) => r.json());
console.log('HEALTH:', JSON.stringify({ ok: h.ok, db: h.checks?.database, recipes: h.checks?.recipes, stripe: h.checks?.stripe }));

const p = await fetch(BASE + '/api/profile', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [], age: 30, gender: 'male', weightKg: 78, heightCm: 174, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7, stressLevel: 'moderate', macroPref: 'balanced', cookingTime: 30 }),
}).then((r) => r.json());

const c = await fetch(BASE + '/api/checkout', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: p.profileId, plan: 'monthly' }),
}).then((r) => r.json());
console.log('CHECKOUT | mode:', c.mode, '| hosted url:', c.checkoutUrl ? new URL(c.checkoutUrl).host : '(none)');

// runner plan: must FAIL without the signed pa_jog offer cookie (400) —
// amount gate + offer window enforced server-side.
const rj = await fetch(BASE + '/api/checkout', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: p.profileId, plan: 'runner' }),
});
console.log('RUNNER w/o cookie →', rj.status, '(expect 400)');

const w = await fetch(BASE + '/api/stripe/webhook', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad',
});
console.log('UNSIGNED WEBHOOK →', w.status, '(expect 400)');
