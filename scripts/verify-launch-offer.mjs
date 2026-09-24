// 48-HOUR LAUNCH OFFER verification — API truth + live checkout gate +
// popup render (Playwright). Run: node scripts/verify-launch-offer.mjs
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };

// 1. server truth endpoint
const offer = await fetch(BASE + '/api/launch-offer').then((r) => r.json()).catch(() => null);
ok('launch-offer endpoint responds', !!offer && typeof offer.active === 'boolean');
ok('launch window active', offer?.active === true, `endsAt=${offer?.endsAt} seats=${offer?.seatsLeft}/${offer?.spots}`);
ok('price truth (රු14,900 / $45.43 / 4543¢)', offer?.lkr === 14900 && offer?.usd === 45.43);

// 2. checkout mints a live session for plan 'launch' (amount gate = 4543¢ server-side)
const prof = await fetch(BASE + '/api/profile', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [], age: 30, gender: 'male', weightKg: 75, heightCm: 175, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7, stressLevel: 'moderate', macroPref: 'balanced', cookingTime: 30, email: 'launch-offer-check@example.lk' }),
}).then((r) => r.json());
const co = await fetch(BASE + '/api/checkout', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: prof.profileId, plan: 'launch' }),
}).then((r) => r.json());
ok('launch checkout mints live Stripe session', co?.mode === 'live' && /cs_live_/.test(co?.checkoutUrl ?? ''), String(co?.checkoutUrl ?? co?.error ?? '').slice(0, 40));
ok('checkout reports plan launch', co?.plan === 'launch');

// 3. unpaid session grants nothing (amount gate backup)
const sid = decodeURIComponent(co.checkoutUrl ?? '').match(/cs_live_[a-zA-Z0-9]+/)?.[0];
const ver = await fetch(BASE + '/api/checkout/verify?session_id=' + encodeURIComponent(sid)).then((r) => r.json()).catch(() => null);
ok('unpaid launch session grants nothing', ver?.paid === false);

// 4. popup renders on the public landing after the 7s trigger (real browser)
try {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); // mobile width
  await page.goto(BASE + '/?geo=global', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.removeItem('pa_launch_popup')); // fresh frequency cap
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-launch-popup="1"]', { timeout: 12000 });
  const popupText = (await page.textContent('[data-launch-popup="1"]')) ?? '';
  ok('popup renders on landing (mobile)', popupText.includes('48-HOUR'), popupText.slice(0, 50).replace(/\s+/g, ' '));
  ok('popup shows launch price', popupText.includes('45.43'));
  const cta = await page.$('[data-launch-popup="1"] button.god-btn-gold');
  const box = await cta?.boundingBox();
  ok('popup CTA ≥44px touch target', !!box && box.height >= 44, box ? `${Math.round(box.height)}px` : 'missing');
  await page.screenshot({ path: 'scripts/tmp-launch-popup.png' });
  await browser.close();
} catch (e) {
  ok('popup renders on landing (mobile)', false, String(e.message ?? e).slice(0, 80));
}

// 5. /lk popup (Sinhala price)
try {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(BASE + '/lk', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.removeItem('pa_launch_popup'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-launch-popup="1"]', { timeout: 12000 });
  const t = (await page.textContent('[data-launch-popup="1"]')) ?? '';
  ok('/lk popup renders with LKR price', t.includes('14,900'), t.slice(0, 50).replace(/\s+/g, ' '));
  await browser.close();
} catch (e) {
  ok('/lk popup renders with LKR price', false, String(e.message ?? e).slice(0, 80));
}

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
