// ═══════════════════════════════════════════════════════════════
// V3 PHASE 7C — "How PlateArchitect Works" demo footage (mobile).
// Two acts, one continuous product story, real UI only:
//   A) landing hook → signup → onboarding sprint → generating → paywall (declined)
//   B) demo dashboard → plan → SMART PLATE build/calculate/adjust/save/replace
// Output: raw webm segments for the 16:9 / 9:16 edits (see video-docs).
// Synthetic identity only. No live charges.
// ═══════════════════════════════════════════════════════════════
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:8787';
const DEMO_PID = process.argv[3] || 'cmvh79bnm000c01s63b44ese1';
const OUT = 'artifacts/v3/video/raw-demo';
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const mkContext = async () => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    recordVideo: { dir: OUT, size: { width: 390, height: 844 } },
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  return { ctx, p };
};
const log = (m) => console.log('[demo]', m);
const RUN = (process.env.RUN || 'AB').toUpperCase();
const tap = async (p, text, ms = 520) => {
  await p.locator(`button:has-text("${text}")`).first().click();
  await wait(ms);
};

// ── ACT A — first visit → paywall ──
if (RUN.includes(String.fromCharCode(65))) {
  const { ctx, p } = await mkContext();
  try {
    log('A: landing hook');
    await p.goto(`${BASE}/?geo=global`, { waitUntil: 'domcontentloaded' });
    await wait(3200);
    await p.evaluate(async () => {
      for (let y = 0; y <= 900; y += 45) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 65)); }
      window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 250));
    });
    await wait(800);

    log('A: gate + onboarding sprint');
    // heading-asserted: each step waits for its title before acting, so a
    // missed auto-advance can never cascade the whole sequence off-rail.
    const atStep = async (title) => {
      await p.getByRole('heading', { name: title }).first().waitFor({ timeout: 12000 });
      await wait(500);
    };
    const cont = async () => { await p.locator('footer button:has-text("Continue")').click(); await wait(650); };
    await p.getByRole('button', { name: /Architect My Plan/i }).click();
    await wait(1100);
    await p.getByPlaceholder('Your name').fill('Demo Nimal');
    await wait(420);
    await p.getByPlaceholder('you@email.com').fill('demo.nimal@example.lk');
    await wait(420);
    await p.locator('button:has-text("Start my free assessment")').click();
    await atStep('What is your primary goal?');
    await tap(p, 'Fat Loss');
    await atStep('Where do you live?');
    await p.getByPlaceholder('Search country…').fill('Sri Lanka');
    await wait(650);
    await tap(p, 'Sri Lanka', 500);
    await cont();
    await atStep('Which city?');
    await p.locator('input[placeholder="Colombo"]').fill('Kandy'); await wait(380);
    await cont();
    await atStep('Climate & weather sync');
    await wait(900); await cont();
    await atStep('Dietary preference');
    await tap(p, 'Omnivore');
    await atStep('Allergies & restrictions');
    await tap(p, 'I have no allergies', 450);
    await cont();
    await atStep('Your age');
    const num = p.locator('input[inputmode="decimal"]');
    await num.first().click(); await num.first().fill('34'); await num.first().press('Enter'); await wait(350);
    await cont();
    await atStep('Biological sex');
    await tap(p, 'Male');
    await atStep('Weight & height');
    const wh = p.locator('input[inputmode="decimal"]');
    await wh.nth(0).click(); await wh.nth(0).fill('78'); await wh.nth(0).press('Enter'); await wait(300);
    await wh.nth(1).click(); await wh.nth(1).fill('174'); await wh.nth(1).press('Enter'); await wait(350);
    await cont();
    await atStep('Workout frequency');
    await tap(p, '3–4 workouts');
    await atStep('Training style');
    await tap(p, 'Mixed');
    await atStep('Sleep');
    try {
      await p.locator('[role="slider"]').first().click({ force: true, timeout: 3500 });
      await p.keyboard.press('ArrowRight'); await wait(350);
    } catch { /* default 7h fine */ }
    await cont();
    await atStep('Stress level');
    await tap(p, 'Moderate');
    await atStep('Menstrual cycle phase');
    await cont();
    await atStep('Macro split preference');
    await tap(p, 'Balanced');
    await atStep('Cooking time per meal');
    await tap(p, '30 min');
    await atStep('Deep Health Scan — unlocked');
    await cont();
    await atStep('When does your energy dip?');
    await tap(p, 'Afternoon slump');
    await atStep('How have you been feeling?');
    await p.locator('button:has-text("Skip")').first().click(); await wait(430);
    await cont();
    await atStep('How does your body run');
    await tap(p, 'I run hot');
    await atStep('How is your digestion?');
    await p.locator('button:has-text("Skip")').first().click(); await wait(430);
    await cont();
    await atStep('What does your body process daily?');
    await p.locator('button:has-text("Skip")').first().click(); await wait(430);
    await cont();
    await atStep('Any diagnosed conditions?');
    await p.locator('button:has-text("Skip")').first().click(); await wait(430);
    await cont();
    await atStep('Recovery & immunity status?');
    await tap(p, 'Fully healthy');
    await atStep('What do you crave?');
    await tap(p, 'Minimal cravings', 800);
    // liked foods: two taps
    await p.locator('main button[aria-pressed]').nth(0).click().catch(() => {}); await wait(350);
    await p.locator('main button[aria-pressed]').nth(1).click().catch(() => {}); await wait(350);
    await p.locator('button:has-text("Generate My Plan")').click();
    log('A: generating → paywall');
    await wait(9000); // theater highlight
    for (let i = 0; i < 24; i++) {
      if (await p.locator('button:has-text("No thanks")').count()) break;
      await wait(2200);
    }
    await wait(2600); // paywall beat (NO purchase)
  } catch (e) {
    console.error('[demo] act A failed:', e.message);
  } finally {
    await ctx.close();
    log('act A saved');
  }
}

// ── ACT B — demo dashboard + SMART PLATE ──
if (RUN.includes(String.fromCharCode(66))) {// Warm-up context (UNRECORDED) absorbs the slow plan-restore fetch, then
// hands off storageState so the recorded context lands on the dashboard
// instantly — no dead air in the footage.
{
  const warm = await browser.newContext({ viewport: { width: 390, height: 844 } });
  {
    const wp = await warm.newPage();
    wp.setDefaultTimeout(15000);
    await wp.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await wp.evaluate((pid) => {
      localStorage.clear();
      localStorage.setItem('ai-diet-architect-profile', pid);
    }, DEMO_PID);
    await wp.reload({ waitUntil: 'domcontentloaded' });
    await wp.getByRole('tab', { name: /Build Plate/i }).waitFor({ state: 'visible', timeout: 120000 });
    await wait(1500);
    await warm.storageState({ path: 'artifacts/v3/video/raw-demo/state.json' });
    await warm.close();
    log('B: warm-up done (restore absorbed off-camera)');
  }
}
{
  const { ctx, p } = await mkContext();
  try {
    // seed localStorage from the warmed state via addInitScript
    await ctx.addInitScript((pid) => {
      try { localStorage.setItem('ai-diet-architect-profile', pid); } catch { /* */ }
    }, DEMO_PID);
    await p.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await p.getByRole('tab', { name: /Build Plate/i }).waitFor({ state: 'visible', timeout: 60000 });
    await wait(2000);
    log('B: plan view');
    await p.getByRole('tab', { name: /My Meals/i }).click();
    await wait(1600);
    await p.evaluate(async () => {
      for (let y = 0; y <= 700; y += 60) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
      window.scrollTo(0, 0);
    });
    await wait(900);

    log('B: smart plate');
    await p.getByRole('tab', { name: /Build Plate/i }).click();
    await wait(1500);
    await p.getByRole('button', { name: /දවල් කෑම|Lunch/i }).first().click();
    await wait(500);
    const pick = async (t) => { await p.locator(`button:has-text("${t}")`).first().click(); await wait(430); };
    await pick('රතු බත්');
    await pick('මාළු කරි');
    await pick('පරිප්පු');
    await pick('බෝංචි');
    await pick('පොල් සම්බෝල');
    await wait(600);
    await p.locator('button:has-text("මගේ ප්‍රමාණ ගණනය කරන්න"), button:has-text("Calculate my portions")').first().click();
    await wait(2400);
    await p.evaluate(async () => {
      for (let y = 0; y <= 900; y += 55) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 85)); }
    });
    await wait(1200);
    await p.evaluate(() => window.scrollTo(0, 1050));
    await wait(400);
    // adjust one portion (+ on the second component) and recalc
    await p.locator('button:text-is("+")').nth(1).click();
    await wait(450);
    await p.locator('button:has-text("මගේ ප්‍රමාණ ගණනය කරන්න"), button:has-text("Calculate my portions")').first().click();
    await wait(2200);
    // save + replace planned lunch
    await p.getByPlaceholder(/පිටට නමක්|Name this plate/i).fill('ගෙදර බත් සහ කරි');
    await p.locator('button:has-text("සුරකින්න"), button:has-text("Save")').first().click();
    await wait(1400);
    await p.locator('button:has-text("දවල් කෑම මාරු කරන්න"), button:has-text("Replace lunch")').first().click();
    await wait(3400);
    log('B: updated plan');
    await p.getByRole('tab', { name: /My Meals/i }).click();
    await wait(1700);
    await p.evaluate(async () => {
      for (let y = 0; y <= 420; y += 60) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
    });
    await wait(1800);
  } catch (e) {
    console.error('[demo] act B failed:', e.message);
  } finally {
    await ctx.close();
    log('act B saved');
  }
}
} // RUN B guard
await browser.close();
