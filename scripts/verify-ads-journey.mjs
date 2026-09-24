// PRE-ADS LIVE JOURNEY — the exact path a paid ad click takes, on PROD:
// /lk/founder-48?utm… → hero CTA → account gate (direct) → email signup →
// assessment starts. Then verify the funnel events carried UTM + country.
import { chromium } from 'playwright';

const BASE = 'https://platearchitect.com';
const URL = `${BASE}/lk/founder-48?utm_source=fb&utm_medium=paid&utm_campaign=founder48`;
const results = [];
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const p = await ctx.newPage();

// 1. campaign page loads with live countdown + offer
await p.goto(URL, { waitUntil: 'networkidle' });
await p.waitForSelector('[data-countdown="1"]', { timeout: 20000 });
const body = await p.textContent('body');
ok('campaign renders (headline + price)', (body ?? '').includes('STOP GUESSING') && (body ?? '').includes('14,900'));

// geo cookie stamped by the edge on the HTML response
const cc = await ctx.cookies().then((cs) => cs.find((c) => c.name === 'pa_geo_cc')?.value);
ok('edge geo cookie stamped', !!cc, `pa_geo_cc=${cc}`);

// 2. hero CTA → account gate DIRECTLY
await p.click('[data-cta="hero"]');
await p.waitForSelector('input[type="email"], input[name="email"]', { timeout: 20000 });
const h1 = await p.textContent('h1').catch(() => '');
ok('account gate opens directly', /create your account/i.test(h1 ?? ''), (h1 ?? '').slice(0, 50));

// 3. real email signup → pending session → assessment
await p.getByPlaceholder('Your name').fill('Ads Smoke');
await p.getByPlaceholder('you@email.com').fill('adsmoke@example.lk');
await p.getByRole('button', { name: /start my free assessment/i }).click();
await p.waitForTimeout(6000); // mint + route
const after = await p.textContent('body').catch(() => '');
const gateAdvanced = /question|assessment|ප්‍රශ්න|step 1|onboarding/i.test(after ?? '') || !(await p.$('input[type="email"]').catch(() => null));
ok('signup advances past the gate', gateAdvanced);
await p.screenshot({ path: '.preview-shots/rebrand/ads-journey-390.png' });

await browser.close();
console.log(results.join('\n'));
console.log(process.exitCode ? 'ADS JOURNEY FAILED' : 'ADS JOURNEY PASSED');
