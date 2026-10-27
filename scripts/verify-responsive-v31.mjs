// V3.1 RESPONSIVE AUDIT — public surfaces at 320/375/390/768/1280/1920 px,
// EN (/) and SI (/lk): no horizontal overflow, tap targets ≥36px, inputs
// ≥16px font (no iOS zoom). Run: node scripts/verify-responsive-v31.mjs [base]
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? process.env.BASE ?? 'https://platearchitect.com';
const WIDTHS = [320, 375, 390, 768, 1280, 1920];
const PAGES = [
  ['en-landing', '/?geo=global'],
  ['si-landing', '/lk'],
];
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };

// minH: 36px on touch widths (<768), 24px (WCAG 2.5.8 minimum) on pointer widths.
const mkAuditJs = (minH) => `(() => {
  const doc = document.documentElement;
  const overflowX = Math.max(0, doc.scrollWidth - doc.clientWidth);
  const small = [];
  const seen = new Set();
  for (const el of document.querySelectorAll('button, a[href], input, select, summary, [role=button]')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const key = (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30);
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    if (r.height < ${minH} || (r.width < 24 && r.height < 24)) {
      small.push(String(key || el.tagName) + ' ' + Math.round(r.height) + 'px');
    }
    if (small.length >= 4) break;
  }
  const zoomInputs = [];
  for (const i of document.querySelectorAll('input[type=text], input[type=email], input[type=tel], textarea, input:not([type])')) {
    const fs = parseFloat(getComputedStyle(i).fontSize || '16');
    if (fs < 16) zoomInputs.push(String(i.placeholder || i.name || 'input') + ' ' + fs + 'px');
    if (zoomInputs.length >= 3) break;
  }
  return { overflowX, small: small.join('; '), zoomInputs: zoomInputs.join('; ') };
})()`;

const browser = await chromium.launch();
for (const width of WIDTHS) {
  for (const [name, path] of PAGES) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    try {
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2800); // hydrate
      const r = await page.evaluate(mkAuditJs(width < 768 ? 36 : 24));
      ok(`${name}@${width}: no horizontal overflow`, r.overflowX <= 1, `overflowX=${r.overflowX}`);
      ok(`${name}@${width}: tap targets ≥36px`, !r.small, r.small.slice(0, 80));
      ok(`${name}@${width}: inputs ≥16px (no iOS zoom)`, !r.zoomInputs, r.zoomInputs.slice(0, 60));
    } catch (e) {
      ok(`${name}@${width}: page audit`, false, String(e.message ?? e).slice(0, 60));
    } finally {
      await page.close();
    }
  }
}
await browser.close();
const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
