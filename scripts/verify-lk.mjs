// Live verification: /lk landing + regional pricing end-to-end.
const BASE = 'https://platearchitect.com';

// 1. the LK page
const lk = await fetch(BASE + '/lk');
const html = await lk.text();
const checks = {
  status: lk.status,
  sinhala: html.includes('ආහාර වැඩසටහන') || html.includes('ආරම්භක'),
  lkrMonthly: html.includes('රු 1,490'),
  lkrLifetime: html.includes('රු 29,900'),
  hreflang: html.includes('si-LK'),
  canonical: html.includes('rel="canonical" href="https://platearchitect.com/lk"'),
  ctaPreset: html.includes('/?start=lk'),
};
console.log('/lk page:', JSON.stringify(checks));

// 2. sitemap
const sm = await fetch(BASE + '/sitemap.xml').then(r => r.text());
console.log('sitemap has /lk:', sm.includes('platearchitect.com/lk'));

// 3. regional checkout: LK profile → 499¢ monthly / 9900¢ lifetime
const post = (path, body) => fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const reg = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Kandy', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
});
const lkCheckout = await post('/api/checkout', { profileId: reg.profileId, plan: 'monthly' });
console.log('LK monthly checkout:', 'url=', lkCheckout.checkoutUrl ? 'live-hosted' : lkCheckout.mode, '(amount verified via Stripe below)');

// verify the session amount server-side
const key = process.env.STRIPE_SECRET_KEY;
if (lkCheckout.checkoutUrl && key) {
  const sid = decodeURIComponent(lkCheckout.checkoutUrl).match(/cs_live_[a-zA-Z0-9]+/)?.[0];
  const s = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sid}`, { headers: { Authorization: `Bearer ${key}` } }).then(r => r.json());
  console.log('LK monthly session amount:', s.amount_total, s.amount_total === 999 ? '✓ (global price, LKR display)' : '✗ expected 999');
}

// 4. global price unchanged
const reg2 = await post('/api/profile', {
  goal: 'fat_loss', country: 'United States', city: 'Austin', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 85, heightCm: 180, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
});
const usCheckout = await post('/api/checkout', { profileId: reg2.profileId, plan: 'lifetime' });
if (usCheckout.checkoutUrl && key) {
  const sid2 = decodeURIComponent(usCheckout.checkoutUrl).match(/cs_live_[a-zA-Z0-9]+/)?.[0];
  const s2 = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sid2}`, { headers: { Authorization: `Bearer ${key}` } }).then(r => r.json());
  console.log('Global lifetime session amount:', s2.amount_total, s2.amount_total === 29900 ? '✓ (global unchanged)' : '✗ expected 29900');
}
