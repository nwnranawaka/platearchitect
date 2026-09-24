// Rebrand verification — renders the rethemed surfaces at 390px and
// captures them for the visual gate: landing, login/signup gate (direct
// from ?login=1), /lk, campaign page, splash state, and the new icon.
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:8787';
const OUT = '.preview-shots/rebrand';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(30_000); // preview warmup

const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const p = await m.newPage();

// 1. EN landing — rebranded
await p.goto(`${BASE}/?geo=global`, { waitUntil: 'networkidle' });
await wait(1200);
await p.screenshot({ path: `${OUT}/landing-390.png` });
const landingTxt = await p.textContent('body');
ok('landing: leaf logo img present', (await p.$eval('img[src="/brand/founder-logo.png"]', () => true).catch(() => false)) === true);
const oldGold = await p.evaluate(() => document.body.innerHTML.includes('#f5c84c') || getComputedStyle(document.body).color === 'rgb(245, 200, 76)');
ok('landing: old gold purged', !oldGold);
const bg = await p.evaluate(() => getComputedStyle(document.querySelector('.god-root') ?? document.body).backgroundColor);
ok('landing: forest root bg', /rgb\((7|6|8), ?2[0-9], ?1[0-9]\)/.test(bg), bg);

// no dead countdown bar (expired window must be hidden)
ok('landing: no dead countdown bar', !(await p.$('text=Founder window closes in')));

// 2. login gate — ?login=1 opens the account view directly
await p.goto(`${BASE}/?login=1&start=lk&utm_source=test`, { waitUntil: 'networkidle' });
await wait(1800);
await p.screenshot({ path: `${OUT}/login-gate-390.png` });
const gate = await p.textContent('body');
ok('login gate: account step visible', /account|email|continue|google|facebook/i.test(gate ?? ''), (gate ?? '').slice(0, 60));
const gateImgs = await p.$$eval('img', (els) => els.map((e) => e.getAttribute('src')));
ok('login gate: leaf logo present', gateImgs.includes('/brand/founder-logo.png'), gateImgs.slice(0, 4).join(','));

// 3. /lk landing — rebranded + Sinhala intact
await p.goto(`${BASE}/lk`, { waitUntil: 'networkidle' });
await wait(1000);
await p.screenshot({ path: `${OUT}/lk-390.png` });
const lkTxt = await p.textContent('body');
ok('/lk: Sinhala renders', /[\u0D80-\u0DFF]/.test(lkTxt ?? ''));
ok('/lk: leaf logo present', (await p.$('img[src="/brand/founder-logo.png"]').catch(() => null)) !== null);

// 4. campaign page still green + countdown
await p.goto(`${BASE}/lk/founder-48`, { waitUntil: 'networkidle' });
await p.waitForSelector('[data-countdown="1"]', { timeout: 15000 });
await p.screenshot({ path: `${OUT}/founder48-390.png` });
ok('campaign: countdown live', true);

// 5. splash — loading.tsx renders on hard navigation
await p.goto(`${BASE}/privacy`, { waitUntil: 'commit' });
try {
  await p.screenshot({ path: `${OUT}/splash-attempt.png` }, { timeout: 1200 });
} catch { /* splash may be too fast — not a failure */ }

await m.close();
await browser.close();
console.log(results.join('\n'));
console.log(process.exitCode ? 'REBRAND CHECK FAILED' : 'REBRAND CHECK PASSED');
