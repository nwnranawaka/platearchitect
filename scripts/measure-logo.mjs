// Measure the rendered logo size on the live campaign page (mobile+desktop)
// and capture a screenshot for the visual gate.
import { chromium } from 'playwright';

const browser = await chromium.launch();
for (const [w, h, tag] of [[390, 844, 'mobile'], [1440, 900, 'desktop']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, deviceScaleFactor: w < 500 ? 2 : 1 });
  const p = await ctx.newPage();
  await p.goto('https://platearchitect.com/lk/founder-48', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('img[src="/brand/founder-logo.png"]', { timeout: 15000 });
  await p.waitForTimeout(800);
  const logo = await p.$eval('img[src="/brand/founder-logo.png"]', (e) => {
    const r = e.getBoundingClientRect();
    return { h: Math.round(r.height), w: Math.round(r.width) };
  });
  console.log(`${tag} logo: ${logo.w}x${logo.h}px`);
  if (w < 500) await p.screenshot({ path: '.preview-shots/rebrand/founder48-logo-390.png' });
  await ctx.close();
}
await browser.close();
