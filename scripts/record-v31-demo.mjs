// ═══════════════════════════════════════════════════════════════
// V3.1 DEMO RECORDER — one language per run (RUN_LANG=en|si), one
// viewport per run (VIEW=tablet|mobile). Records the REAL app only:
//   tablet (1280×800) → 16:9 masters; mobile (390×844) → 9:16 cuts.
// Story (EN or SI consistently — Smart Plate language toggle set):
//   landing hook → onboarding sprint (maintenance goal → plan that
//   HONESTLY passes 29/29) → generating (compressed in the edit) →
//   dashboard plan → Build Plate end-to-end (calculate → adjust →
//   save → replace → undo unavailable? no: replace + updated plan +
//   honest audit banner) → end card added in the edit.
// The demo profile is granted the paid entitlement LOCALLY ONLY and
// is a synthetic identity — no real PII, no live charges.
// ═══════════════════════════════════════════════════════════════
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:8787';
const LANG = (process.env.RUN_LANG || 'en').toLowerCase(); // en | si
const VIEW = (process.env.VIEW || 'tablet').toLowerCase(); // tablet | mobile
const OUT = `artifacts/v3/video/raw-v31-${LANG}-${VIEW}`;
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EMAIL = `demo.v31.${LANG}@example.lk`;
const NAME = LANG === 'si' ? 'නිමල් උදාහරණ' : 'Demo Nimal';

const VP = VIEW === 'tablet' ? { width: 1280, height: 800 } : { width: 390, height: 844 };
const browser = await chromium.launch();
const log = (m) => console.log(`[v31-${LANG}-${VIEW}]`, m);

// ── ACT A — signup + onboarding (maintenance goal → clean-pass plan) ──
{
  const ctx = await browser.newContext({
    viewport: VP, deviceScaleFactor: 2, isMobile: VIEW === 'mobile', hasTouch: VIEW === 'mobile',
    recordVideo: { dir: OUT, size: VP },
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  try {
    log('landing hook');
    await p.goto(`${BASE}/?geo=global`, { waitUntil: 'domcontentloaded' });
    await wait(2600);
    await p.evaluate(async () => { window.scrollTo(0, 260); await new Promise((r) => setTimeout(r, 500)); window.scrollTo(0, 0); });
    await wait(600);

    const atStep = async (title) => {
      await p.getByRole('heading', { name: title }).first().waitFor({ timeout: 12000 });
      await wait(420);
    };
    const cont = async () => { await p.locator('footer button:has-text("Continue")').click(); await wait(560); };
    const tap = async (t, ms = 480) => { await p.locator(`button:has-text("${t}")`).first().click(); await wait(ms); };

    log('gate');
    await p.getByRole('button', { name: /Architect My Plan/i }).click();
    await wait(900);
    await p.getByPlaceholder('Your name').fill(NAME);
    await wait(300);
    await p.getByPlaceholder('you@email.com').fill(EMAIL);
    await wait(300);
    await p.locator('button:has-text("Start my free assessment")').click();
    await atStep('What is your primary goal?');
    await tap('Maintenance');
    await atStep('Where do you live?');
    await p.getByPlaceholder('Search country…').fill('Sri Lanka');
    await wait(600);
    await tap('Sri Lanka', 420);
    await cont();
    await atStep('Which city?');
    await p.locator('input[placeholder="Colombo"]').fill('Kandy'); await wait(320);
    await cont();
    await atStep('Climate & weather sync');
    await wait(700); await cont();
    await atStep('Dietary preference');
    await tap('Omnivore');
    await atStep('Allergies & restrictions');
    await tap('I have no allergies', 380); await cont();
    await atStep('Your age');
    const num = p.locator('input[inputmode="decimal"]');
    await num.first().click(); await num.first().fill('35'); await num.first().press('Enter'); await wait(280);
    await cont();
    await atStep('Biological sex');
    await tap('Male');
    await atStep('Weight & height');
    const wh = p.locator('input[inputmode="decimal"]');
    await wh.nth(0).click(); await wh.nth(0).fill('72'); await wh.nth(0).press('Enter'); await wait(240);
    await wh.nth(1).click(); await wh.nth(1).fill('172'); await wh.nth(1).press('Enter'); await wait(280);
    await cont();
    await atStep('Workout frequency');
    await tap('3–4 workouts');
    await atStep('Training style');
    await tap('Mixed');
    await atStep('Sleep');
    await cont();
    await atStep('Stress level');
    await tap('Moderate');
    await atStep('Menstrual cycle phase');
    await cont();
    await atStep('Macro split preference');
    await tap('Balanced');
    await atStep('Cooking time per meal');
    await tap('30 min');
    await atStep('Deep Health Scan — unlocked');
    // V3.1 quick intake: USE the honest skip (the feature we shipped)
    await p.locator('button:has-text("Skip the Deep Scan")').click();
    await wait(900);
    await atStep('What do you crave?');
    await tap('Minimal cravings', 700);
    await p.locator('main button[aria-pressed]').nth(0).click().catch(() => {}); await wait(300);
    await p.locator('main button[aria-pressed]').nth(1).click().catch(() => {}); await wait(300);
    await p.locator('button:has-text("Generate My Plan")').click();
    log('generating (edit will compress)');
    await wait(6000);
    for (let i = 0; i < 30; i++) {
      if (await p.locator('button:has-text("No thanks")').count()) break;
      await wait(2000);
    }
    await wait(1800); // paywall beat — NO purchase
  } catch (e) {
    console.error('act A failed:', e.message);
  } finally {
    await ctx.close();
    log('act A saved');
  }
}

// find the demo profile id from local D1 and grant paid (LOCAL fixture only)
const pidOut = execSync(
  `npx wrangler d1 execute ai-diet-architect-db --local --json --command "SELECT id FROM Profile WHERE email='${EMAIL}' ORDER BY createdAt DESC LIMIT 1;"`,
  { encoding: 'utf8' },
);
const pid = JSON.parse(pidOut.slice(pidOut.indexOf('[')))[0].results[0]?.id;
log('demo profile: ' + pid);
if (pid) execSync(`npx wrangler d1 execute ai-diet-architect-db --local --command "UPDATE Profile SET isPaid=1 WHERE id='${pid}'"`, { stdio: 'pipe' });

if (pid) {
  // ── warm-up (UNRECORDED) — absorbs the slow first /api/plan fetch ──
  {
    const warm = await browser.newContext({ viewport: VP });
    const wp = await warm.newPage();
    await wp.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await wp.evaluate((id) => localStorage.setItem('ai-diet-architect-profile', id), pid);
    // set the Smart Plate language for a CONSISTENT interface
    await wp.evaluate((l) => localStorage.setItem('pa-plate-lang', l), LANG);
    await wp.reload({ waitUntil: 'domcontentloaded' });
    await wp.getByRole('tab', { name: /Build Plate/i }).waitFor({ state: 'visible', timeout: 120000 });
    await wait(1200);
    await warm.close();
    log('warm-up done');
  }

  // ── ACT B — dashboard + Smart Plate end-to-end ──
  {
    const ctx = await browser.newContext({
      viewport: VP, deviceScaleFactor: 2, isMobile: VIEW === 'mobile', hasTouch: VIEW === 'mobile',
      recordVideo: { dir: OUT, size: VP },
    });
    await ctx.addInitScript((id) => {
      try { localStorage.setItem('ai-diet-architect-profile', id); } catch { /* */ }
    }, pid);
    const p = await ctx.newPage();
    p.setDefaultTimeout(20000);
    try {
      await p.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
      await p.evaluate((l) => localStorage.setItem('pa-plate-lang', l), LANG);
      await p.reload({ waitUntil: 'domcontentloaded' });
      await p.getByRole('tab', { name: /Build Plate/i }).waitFor({ state: 'visible', timeout: 60000 });
      await wait(1800);

      log('plan view');
      await p.getByRole('tab', { name: /My Meals/i }).click();
      await wait(1500);
      await p.evaluate(async () => {
        for (let y = 0; y <= 620; y += 55) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 70)); }
        window.scrollTo(0, 0);
      });
      await wait(1400);

      log('smart plate — full workflow');
      await p.getByRole('tab', { name: /Build Plate/i }).click();
      await wait(1400);
      const pick = async (t) => { await p.locator(`button:has-text("${t}")`).first().click(); await wait(380); };
      // language-independent selectors: the food chips are the same components in both languages
      const chips = LANG === 'si'
        ? ['රතු බත්', 'මාළු කරි', 'පරිප්පු', 'බෝංචි', 'පොල් සම්බෝල']
        : ['Red rice', 'Fish curry', 'Dhal curry', 'Beans curry', 'Pol sambol'];
      const lunch = LANG === 'si' ? 'දවල් කෑම' : 'Lunch';
      await p.getByRole('button', { name: new RegExp(lunch) }).first().click();
      await wait(420);
      for (const c of chips) await pick(c);
      await wait(500);
      const calcBtn = LANG === 'si' ? 'මගේ ප්‍රමාණ ගණනය කරන්න' : 'Calculate my portions';
      await p.locator(`button:has-text("${calcBtn}")`).first().click();
      await wait(2300);
      await p.evaluate(async () => {
        for (let y = 0; y <= 850; y += 50) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 75)); }
      });
      await wait(900);
      // adjust one portion and recalculate (the differentiated workflow)
      await p.locator('button:text-is("+")').nth(1).click();
      await wait(420);
      await p.locator(`button:has-text("${calcBtn}")`).first().click();
      await wait(2100);
      // save favorite
      const namePh = LANG === 'si' ? 'පිටට නමක්' : 'Name this plate';
      const saveB = LANG === 'si' ? 'සුරකින්න' : 'Save';
      await p.getByPlaceholder(new RegExp(namePh)).fill(LANG === 'si' ? 'ගෙදර බත් සහ කරි' : 'Home rice & curry');
      await p.locator(`button:has-text("${saveB}")`).first().click();
      await wait(1300);
      // replace planned lunch → visible updated plan + audit banner
      const replaceB = LANG === 'si' ? 'දවල් කෑම මාරු කරන්න' : 'Replace lunch';
      await p.locator(`button:has-text("${replaceB}")`).first().click();
      await wait(3200);
      log('updated plan + audit banner');
      await p.evaluate(() => window.scrollTo(0, 0)); // clear the fixed bottom-bar overlay for the final tab tap
      await p.evaluate(() => { const t = Array.from(document.querySelectorAll('[role=tab]')).find((el) => /My Meals/i.test(el.textContent || '')); if (t) t.click(); });
      await wait(1600);
      await p.evaluate(async () => {
        for (let y = 0; y <= 1250; y += 60) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
      });
      await wait(1500); // honest audit banner fully visible
    } catch (e) {
      console.error('act B failed:', e.message);
    } finally {
      await ctx.close();
      log('act B saved');
    }
  }
}

await browser.close();
fs.writeFileSync(`${OUT}/demo-pid.txt`, String(pid ?? ''));
console.log('V31_RECORDING_DONE');
