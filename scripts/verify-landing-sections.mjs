// V3 landing-sections regression: How-It-Works video + visitor plate demo.
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://127.0.0.1:8787';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.setDefaultTimeout(20000);
const fails = [];
const ok = (name, cond) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); if (!cond) fails.push(name); };

await page.goto(`${BASE}/?geo=global`, { waitUntil: 'domcontentloaded' });
await wait(4500);

// video section
ok('how-it-works section renders', await page.locator('#how-it-works').count() === 1);
const video = page.locator('#how-it-works video');
ok('video element with poster', (await video.count()) === 1 && (await video.getAttribute('poster')).includes('poster'));
ok('caption track present', await page.locator('#how-it-works track').count() >= 1);
ok('preload none (lazy)', (await video.getAttribute('preload')) === 'none');
const posterR = await page.request.get(`${BASE}/media/v31/how-it-works_poster_v31.webp`);
ok('poster fetches 200', posterR.status() === 200);
const vidHead = await page.request.fetch(`${BASE}/media/v31/how-it-works_16x9_en_v31_web.mp4`, { method: 'HEAD' });
ok('video file fetches 200', vidHead.status() === 200);

// visitor demo
ok('plate-demo section renders', await page.locator('[data-section=plate-demo]').count() === 1);
await page.locator('[data-section=plate-demo]').scrollIntoViewIfNeeded();
await page.locator('button:has-text("See an illustrative portion")').click();
await wait(2200);
const items = await page.locator('[data-section=plate-demo] li').count();
ok('demo result lists portions', items >= 3);
const demoText = await page.locator('[data-section=plate-demo]').innerText();
ok('demo shows kcal', /\d+ kcal/.test(demoText));
ok('demo carries the illustrative disclaimer', /Illustrative only|නියැදි පමණි/.test(demoText));

await page.screenshot({ path: 'artifacts/v3/screenshots/landing_platedemo_390.png' });
await page.locator('#how-it-works').scrollIntoViewIfNeeded();
await page.screenshot({ path: 'artifacts/v3/screenshots/landing_howitworks_390.png' });

await browser.close();
console.log(fails.length === 0 ? 'ALL LANDING CHECKS PASS' : `${fails.length} FAILURES: ${fails.join('; ')}`);
process.exit(fails.length ? 1 : 0);
