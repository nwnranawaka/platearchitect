// Preview verification for /lk/founder-48 — mobile-first.
// 1) renders at 390×844 with countdown ticking + no horizontal overflow
// 2) sticky CTA appears after scroll, 48px target
// 3) hero CTA hop preserves UTM params
// 4) full-page captures 390 / 768 / 1440 for the visual gate
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:8787';
const PAGE_URL = `${BASE}/lk/founder-48?utm_source=wa&utm_medium=social&utm_campaign=founder48`;
const OUT = '.preview-shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};

// ── mobile 390×844 ──
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const mp = await m.newPage();
await mp.goto(PAGE_URL, { waitUntil: 'networkidle' });
await mp.waitForSelector('[data-countdown="1"]', { timeout: 15000 });
await mp.screenshot({ path: `${OUT}/mobile-hero-390.png` });

const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
ok('390px no horizontal overflow', overflow <= 0, `delta=${overflow}px`);

const cd = await mp.textContent('[data-countdown="1"]');
ok('countdown renders server-truth digits', /^\d{2}\s*:?\s*\d{2}\s*:?\s*\d{2}$/.test((cd ?? '').trim()), `digits=${cd}`);

const h1 = await mp.textContent('h1');
ok('hero headline', (h1 ?? '').includes('STOP GUESSING'), (h1 ?? '').slice(0, 40));

const heroCta = await mp.$('[data-cta="hero"]');
const ctaBox = await heroCta.boundingBox();
ok('hero CTA ≥48px tall', (ctaBox?.height ?? 0) >= 48, `h=${ctaBox?.height?.toFixed(1)}`);

// sticky CTA hidden at top, visible after scroll
const hiddenAtTop = await mp.$eval('[data-sticky-cta="1"]', (el) => el.classList.contains('translate-y-full'));
ok('sticky CTA hidden at top', hiddenAtTop);
await mp.evaluate(() => window.scrollTo(0, 1200));
await mp.waitForTimeout(500);
const stickyShown = await mp.$eval('[data-sticky-cta="1"]', (el) => !el.classList.contains('translate-y-full'));
const stickyBtn = await mp.$eval('[data-sticky-cta="1"] a', (el) => el.getBoundingClientRect().height);
ok('sticky CTA appears after scroll', stickyShown);
ok('sticky CTA ≥48px', stickyBtn >= 48, `h=${stickyBtn.toFixed(1)}`);
await mp.screenshot({ path: `${OUT}/mobile-sticky-390.png` });

// offer card renders with price + save line
await mp.evaluate(() => document.querySelector('#offer')?.scrollIntoView());
await mp.waitForTimeout(600);
const offerTxt = await mp.textContent('#offer');
ok('offer price රු 14,900', (offerTxt ?? '').includes('14,900'));
ok('legit anchor රු 98,150', (offerTxt ?? '').includes('98,150'));
ok('save line රු 83,250', (offerTxt ?? '').includes('83,250'));
ok('bank transfer block present', (offerTxt ?? '').includes('111714004889'));

// CLS-safe images: hero + walkthrough + gallery have explicit dimensions
const badImg = await mp.evaluate(() =>
  [...document.querySelectorAll('img')].filter((i) => !i.width || !i.height).map((i) => i.getAttribute('src')),
);
ok('all imgs have intrinsic size (CLS-safe)', badImg.length === 0, badImg.join(',').slice(0, 80));

// broken images
const broken = await mp.evaluate(() =>
  [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src')),
);
ok('no broken images', broken.length === 0, broken.join(',').slice(0, 120));

await mp.evaluate(() => window.scrollTo(0, 0));
await mp.waitForTimeout(400);
await mp.screenshot({ path: `${OUT}/mobile-full-390.png`, fullPage: true });

// ── UTM persistence across the CTA hop ──
// (the app shell consumes ?login=1&start=lk&… then cleans the URL via
// history.replace by design — attribution must survive via pa_utm, and
// the click/view events must be in D1 with UTM attached)
await mp.click('[data-cta="hero"]');
await mp.waitForLoadState('domcontentloaded');
await mp.waitForTimeout(2500);
const landed = mp.url();
ok('CTA hop lands in the app shell', new URL(landed).pathname === '/', landed.slice(0, 80));
const lsUtm = await mp.evaluate(() => localStorage.getItem('pa_utm'));
ok('pa_utm persisted in localStorage', /utm_source/.test(lsUtm ?? ''), (lsUtm ?? '').slice(0, 60));
await mp.screenshot({ path: `${OUT}/mobile-after-cta-390.png` });
await m.close();

// ── tablet 768 + desktop 1440 ──
for (const [w, h, tag] of [[768, 1024, 'tablet'], [1440, 900, 'desktop']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  await p.goto(PAGE_URL, { waitUntil: 'networkidle' });
  await p.waitForSelector('[data-countdown="1"]', { timeout: 15000 });
  await p.screenshot({ path: `${OUT}/${tag}-hero-${w}.png` });
  await p.screenshot({ path: `${OUT}/${tag}-full-${w}.png`, fullPage: true });
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(`${w}px no horizontal overflow`, ov <= 0, `delta=${ov}px`);
  if (w >= 1024) {
    const stickyH = await p.$eval('[data-sticky-cta="1"]', (el) => el.getBoundingClientRect().height);
    ok('1440px sticky bar hidden (mobile-only pattern)', stickyH === 0, `h=${stickyH}`);
  }
  await ctx.close();
}

await browser.close();
console.log(results.join('\n'));
console.log(process.exitCode ? 'PREVIEW CHECK FAILED' : 'PREVIEW CHECK PASSED');
