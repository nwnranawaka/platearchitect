// Diagnostic: why does /?login=1 render the landing instead of AccountGate?
import { chromium } from 'playwright';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('console', (m) => { if (m.type() === 'error') console.log('console.error:', m.text().slice(0, 160)); });
p.on('pageerror', (e) => console.log('pageerror:', String(e).slice(0, 200)));

await p.goto('http://127.0.0.1:8787/?login=1&start=lk', { waitUntil: 'networkidle' });
await p.waitForTimeout(3500);

const hasEmailInput = await p.$('input[type="email"], input[name="email"]').catch(() => null);
const stepZero = await p.textContent('body').then((t) => /Step 0|your account|Create your|sign in|Sign in/i.test(t ?? ''));
const h1 = await p.textContent('h1').catch(() => null);
console.log('url:', p.url());
console.log('email input present:', !!hasEmailInput);
console.log('gate text present:', stepZero);
console.log('h1:', (h1 ?? '').slice(0, 80));

// try clicking the landing's primary CTA to see where it leads
const cta = await p.$('a[href*="start"], button:has-text("Architect My Plan"), a:has-text("Start Assessment")');
if (cta) {
  await cta.click();
  await p.waitForTimeout(2500);
  const h1b = await p.textContent('h1').catch(() => null);
  const email2 = await p.$('input[type="email"], input[name="email"]').catch(() => null);
  console.log('after CTA click — url:', p.url());
  console.log('after CTA click — h1:', (h1b ?? '').slice(0, 80));
  console.log('after CTA click — email input:', !!email2);
  await p.screenshot({ path: '.preview-shots/rebrand/login-after-cta-390.png' });
}
await browser.close();
