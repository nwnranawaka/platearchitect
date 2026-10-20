// ═══════════════════════════════════════════════════════════════
// V3 PHASE 7B — onboarding QA recording (mobile 390×844).
// Records the REAL app: landing → signup → all 24 onboarding steps →
// generating → paywall (no purchase) → free dashboard → [edit cut:
// demo entitlement granted out-of-band] → dashboard → Smart Plate
// build → calculate → adjust → replace planned lunch → persist.
// Synthetic demo identity only. No real PII, no live charges.
// Usage: node scripts/record-v3-onboarding-qa.mjs [baseUrl]
// ═══════════════════════════════════════════════════════════════
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:8787';
const OUT_DIR = 'artifacts/v3/video/raw';
const DEMO = { name: 'Demo Nimal', email: 'demo.nimal@example.lk' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  recordVideo: { dir: OUT_DIR, size: { width: 390, height: 844 } },
});
const page = await context.newPage();
page.setDefaultTimeout(20000);

const log = (m) => console.log('[rec]', m);
const shot = (n) => page.screenshot({ path: `artifacts/v3/screenshots/qa_${n}.png` }).catch(() => {});

try {
  // ── 1. landing ──
  log('landing');
  await page.goto(`${BASE}/?geo=global`, { waitUntil: 'domcontentloaded' });
  await wait(3500);
  await shot('01_landing');
  await page.evaluate(async () => {
    for (let y = 0; y < 1800; y += 120) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    window.scrollTo(0, 0);
  });
  await wait(800);

  // ── 2. account gate (email signup) ──
  log('account gate');
  await page.getByRole('button', { name: /Architect My Plan/i }).click();
  await page.getByPlaceholder('Your name').waitFor({ state: 'visible' });
  await wait(700);
  await page.getByPlaceholder('Your name').fill(DEMO.name);
  await wait(350);
  await page.getByPlaceholder('you@email.com').fill(DEMO.email);
  await wait(350);
  await shot('02_gate');
  // the gate's continue button (email section)
  await page.locator('button:has-text("Start my free assessment")').click();
  await wait(2000);

  // ── 3. the 24-step assessment ──
  log('onboarding steps');
  const step = async (n, label, fn) => {
    log(`  step ${n}: ${label}`);
    await fn();
    await wait(950); // let auto-advance + insight flash land
  };

  await step(0, 'goal', async () => {
    await page.locator('button:has-text("Fat Loss")').first().click();
  });
  await step(1, 'country', async () => {
    await page.getByPlaceholder('Search country…').fill('Sri Lanka');
    await wait(700);
    await page.locator('button:has-text("Sri Lanka")').first().click();
    await wait(600);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(2, 'city', async () => {
    const city = page.locator('input[placeholder="Colombo"], input[placeholder*="city" i]').first();
    await city.fill('Kandy');
    await wait(400);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(3, 'weather sync', async () => {
    await wait(1200); // live weather preview beat
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(4, 'diet', async () => {
    await page.locator('button:has-text("Omnivore")').first().click();
  });
  await step(5, 'allergies', async () => {
    await page.locator('button:has-text("I have no allergies")').click();
    await wait(500);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(6, 'age', async () => {
    const input = page.locator('input[inputmode="decimal"]').first();
    await input.click();
    await input.fill('34');
    await input.press('Enter');
    await wait(400);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(7, 'sex', async () => {
    await page.locator('button:has-text("Male")').first().click();
  });
  await step(8, 'weight/height', async () => {
    const inputs = page.locator('input[inputmode="decimal"]');
    await inputs.nth(0).click(); await inputs.nth(0).fill('78'); await inputs.nth(0).press('Enter');
    await wait(300);
    await inputs.nth(1).click(); await inputs.nth(1).fill('174'); await inputs.nth(1).press('Enter');
    await wait(400);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(9, 'workout freq', async () => {
    await page.locator('button:has-text("3–4 workouts")').first().click();
  });
  await step(10, 'training style', async () => {
    await page.locator('button:has-text("Mixed")').first().click();
  });
  await step(11, 'sleep slider', async () => {
    try {
      await page.locator('[role="slider"]').first().click({ force: true, timeout: 4000 });
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await wait(400);
    } catch { /* default 7h is fine */ }
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(12, 'stress', async () => {
    await page.locator('button:has-text("Moderate")').first().click();
  });
  await step(13, 'cycle (skipped for male)', async () => {
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(14, 'macro split', async () => {
    await page.locator('button:has-text("Balanced")').first().click();
  });
  await step(15, 'cooking time', async () => {
    await page.locator('button:has-text("30 min")').first().click();
  });
  await step(16, 'deep scan intro', async () => {
    await page.locator('footer button:has-text("Continue")').click();
    await wait(1400);
  });
  await step(17, 'energy dip', async () => {
    await page.locator('button:has-text("Afternoon slump")').first().click();
  });
  await step(18, 'mood (skip)', async () => {
    await page.locator('button:has-text("Skip")').first().click();
    await wait(500);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(19, 'body heat', async () => {
    await page.locator('button:has-text("I run hot")').first().click();
  });
  await step(20, 'digestion (skip)', async () => {
    await page.locator('button:has-text("Skip")').first().click();
    await wait(500);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(21, 'exposures (skip)', async () => {
    await page.locator('button:has-text("Skip")').first().click();
    await wait(500);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(22, 'conditions (skip)', async () => {
    await page.locator('button:has-text("Skip")').first().click();
    await wait(500);
    await page.locator('footer button:has-text("Continue")').click();
  });
  await step(23, 'recovery', async () => {
    await page.locator('button:has-text("Fully healthy")').first().click();
  });
  log('  step 24: cravings + liked foods + contact');
  await page.locator('button:has-text("Minimal cravings")').first().click();
  await wait(900);
  await shot('03_step24');
  // liked foods — pick the first three candidate chips
  const likedButtons = page.locator('main button', { hasText: /.+/ }).filter({ has: page.locator('[aria-pressed]') });
  for (const t of ['Koka', 'Kand', 'Rice']) {
    await page.locator(`button:has-text("${t}")`).first().click().catch(() => {});
    await wait(250);
  }
  // contact already prefilled from the account gate (pending session)
  await wait(600);
  await page.locator('button:has-text("Generate My Plan")').click();
  log('generating…');

  // ── 4. generating theater → paywall (record honestly, no purchase) ──
  await wait(14000); // theater beat
  await shot('04_generating');
  // wait for the paywall view (min theater 11s + AI grace up to 33s; cap 50s)
  for (let i = 0; i < 20; i++) {
    const h1 = await page.locator('h1').first().textContent().catch(() => '');
    if (/is Ready|plan/i.test(h1 ?? '') && (await page.locator('button:has-text("Unlock")').count())) break;
    await wait(2500);
  }
  await wait(1500);
  await shot('05_paywall');
  log('paywall reached — declining to free tier');
  await page.locator('button:has-text("No thanks")').first().click();
  await wait(2500);
  await shot('06_free_dashboard');

  // ── 5. EDIT CUT — grant demo entitlement out-of-band (local fixture) ──
  const pid = await page.evaluate(() => localStorage.getItem('ai-diet-architect-profile'));
  log(`demo profile: ${pid}`);
  if (BASE.includes('127.0.0.1') && pid) {
    execSync(`npx wrangler d1 execute ai-diet-architect-db --local --command "UPDATE Profile SET isPaid=1 WHERE id='${pid}'"`, { stdio: 'pipe' });
    log('demo entitlement granted (LOCAL D1 fixture)');
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  // plan restore can take up to ~45s locally (first-hit AI upgrade poll)
  await page.getByRole('tab', { name: /Build Plate/i }).waitFor({ state: 'visible', timeout: 120000 });
  await wait(2500);
  await shot('07_dashboard');

  // ── 6. Smart Plate flow ──
  log('smart plate flow');
  await page.getByRole('tab', { name: /Build Plate/i }).click();
  await wait(1600);
  await shot('08_plate_builder');
  await page.getByRole('button', { name: /දවල් කෑම|Lunch/i }).first().click();
  await wait(400);
  const pick = async (label) => { await page.locator(`button:has-text("${label}")`).first().click(); await wait(350); };
  await pick('රතු බත්');
  await pick('මාළු කරි');
  await pick('පරිප්පු');
  await pick('බෝංචි');
  await pick('පොල් සම්බෝල');
  await shot('09_plate_selected');
  await page.locator('button:has-text("මගේ ප්‍රමාණ ගණනය කරන්න"), button:has-text("Calculate my portions")').first().click();
  await wait(2600);
  await shot('10_plate_result');
  // one adjustment: bump the fish curry +
  const plus = page.locator('button:text-is("+")');
  await plus.nth(1).click();
  await wait(500);
  await page.locator('button:has-text("මගේ ප්‍රමාණ ගණනය කරන්න"), button:has-text("Calculate my portions")').first().click();
  await wait(2400);
  await shot('11_plate_adjusted');
  // save favorite
  await page.getByPlaceholder(/පිටට නමක්|Name this plate/i).fill('Home rice & curry');
  await page.locator('button:has-text("සුරකින්න"), button:has-text("Save")').first().click();
  await wait(1500);
  // replace planned day-1 lunch (audited)
  await page.locator('button:has-text("දවල් කෑම මාරු කරන්න"), button:has-text("Replace lunch")').first().click();
  await wait(3200);
  await shot('12_plate_replaced');

  // ── 7. persistence proof: reload → saved plate + replaced meal ──
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('tab', { name: /Build Plate/i }).waitFor({ state: 'visible', timeout: 120000 });
  await wait(2000);
  await page.getByRole('tab', { name: /Build Plate/i }).click();
  await wait(1800);
  await shot('13_persisted_saved_plate');
  await page.getByRole('tab', { name: /My Meals/i }).click();
  await wait(1500);
  await shot('14_persisted_plan');
  log('done — closing');
} catch (e) {
  console.error('[rec] FAILED at:', e.message);
  await shot('99_failure');
} finally {
  const video = page.video;
  await context.close();
  let path = null;
  try { path = video?.path?.(); } catch { /* older API */ }
  if (!path) {
    const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.webm'))
      .map((f) => `${OUT_DIR}/${f}`)
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    path = files[0] ?? '(no video file)';
  }
  console.log('VIDEO_SAVED=' + path);
  if (typeof pid !== 'undefined') console.log('PURGE_ID_HINT=' + (pid ?? ''));
  await browser.close();
}
