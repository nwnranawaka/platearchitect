// One-off: reproduce the reported journey — /lk → tap the hero CTA
// ('නොමිලේ මිනිත්තු 2ක ඇගයීම') → the ACCOUNT GATE must render (never the
// English marketing landing). iPhone 390 viewport, real Chromium.
import { chromium, devices } from 'playwright';

const iphone = devices['iPhone 13'];
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...iphone });
const page = await ctx.newPage();

await page.goto('https://platearchitect.com/lk', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);

// tap the hero CTA (matches both old and new label shapes)
const cta = page.locator('a[href="/?start=lk"]').first();
await cta.click();
await page.waitForTimeout(2500);

const url = page.url();
const gate = await page.locator('text=Continue with').first().isVisible().catch(() => false);
const gBtn = await page.getByRole('button', { name: /Continue with Google|Google/i }).first().isVisible().catch(() => false);
const h1 = await page.locator('h1').first().textContent().catch(() => '');

console.log('landed url:', url);
console.log('gate visible (Continue with label):', gate);
console.log('google button visible:', gBtn);
console.log('h1:', (h1 || '').slice(0, 60));

const onGate = url.includes('start=lk') && (gate || gBtn);
console.log(onGate ? 'PASS — CTA goes straight to the account gate' : 'FAIL — still landing elsewhere');
await browser.close();
process.exit(onGate ? 0 : 1);
