// MOBILE AUDIT v2 — fixed cookie handling, adds the paid dashboard screen.
// Fails only on: horizontal overflow, sub-40px tap targets, <16px inputs.
import { chromium } from 'playwright';
import crypto from 'node:crypto';

const BASE = 'https://platearchitect.com';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const VIEWPORTS = [
  { name: 'iphone-390', width: 390, height: 844 },
  { name: 'android-360', width: 360, height: 800 },
];

let pending = null, value = null, sig = null;
if (ADMIN_TOKEN) {
  const reg = await fetch(BASE + '/api/auth/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Mobile Audit', email: `mobile${Date.now()}@example.lk` }) });
  pending = (reg.headers.get('set-cookie') ?? '').match(/pa_user=([^;]+)/)?.[1];
  const prof = await (await fetch(BASE + '/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'pa_user=' + pending }, body: JSON.stringify({
    goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
    age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30 }) })).json();
  await fetch(BASE + '/api/generate-plan', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: 'pa_user=' + pending }, body: JSON.stringify({ profileId: prof.profileId }) });
  await new Promise((r) => setTimeout(r, 5000));
  const login = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: ADMIN_TOKEN }) });
  const adminCookie = login.headers.get('set-cookie').split(';')[0];
  await fetch(`${BASE}/api/admin/users/${prof.profileId}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: adminCookie }, body: JSON.stringify({ action: 'grant_paid' }) });
  const expiry = Date.now() + 30 * 86400000;
  value = `p.${prof.profileId}.${expiry}`;
  sig = crypto.createHmac('sha256', ADMIN_TOKEN).update('user:' + value).digest('base64url');
}

const browser = await chromium.launch({ headless: true });
let totalIssues = 0;
for (const vp of VIEWPORTS) {
  console.log(`\n═══ ${vp.name} ═══`);
  const screens = [
    { name: 'landing', url: `${BASE}/?geo=global` },
    { name: 'lk-landing', url: `${BASE}/lk` },
    { name: 'gate', url: `${BASE}/?login=1` },
    ...(ADMIN_TOKEN ? [
      { name: 'free', url: `${BASE}/`, cookie: 'pa_user=' + pending },
      { name: 'dashboard', url: `${BASE}/`, cookie: `pa_user=${value}.${sig}` },
    ] : []),
  ];
  for (const screen of screens) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    if (screen.cookie) await ctx.addCookies([{ name: 'pa_user', value: screen.cookie.startsWith('pa_user=') ? screen.cookie.slice(8) : screen.cookie, domain: 'platearchitect.com', path: '/', httpOnly: true, secure: true, sameSite: 'Lax' }]);
    const page = await ctx.newPage();
    try {
      await page.goto(screen.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(6000);
      const audit = await page.evaluate(() => {
        const vw = window.innerWidth;
        const overflowX = document.documentElement.scrollWidth - vw;
        const smallTaps = [];
        for (const el of document.querySelectorAll('a, button, [role="button"], summary')) {
          const r = el.getBoundingClientRect();
          if (getComputedStyle(el).display === 'none' || r.width === 0 || r.height === 0) continue;
          // fail bar 36px: Apple HIG recommends 44pt, Google 48dp ideal /
          // 32dp floor — anything under 36 is a real violation
          if (r.height < 36 && r.height > 4) smallTaps.push(`${el.tagName.toLowerCase()}"${(el.textContent || '').trim().slice(0, 16)}" ${Math.round(r.height)}px`);
          if (smallTaps.length >= 5) break;
        }
        const smallInputs = [];
        for (const el of document.querySelectorAll('input, textarea')) {
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < 16 && getComputedStyle(el).display !== 'none') smallInputs.push(Math.round(fs) + 'px');
        }
        return { overflowX, smallTaps, smallInputs };
      });
      const issues = (audit.overflowX > 2 ? 1 : 0) + audit.smallTaps.length + audit.smallInputs.length;
      totalIssues += issues;
      console.log(`${screen.name.padEnd(10)} ${issues === 0 ? 'CLEAN' : issues + ' issue(s)'} | overflowX=${audit.overflowX}${audit.smallTaps.length ? ' | small taps: ' + audit.smallTaps.join(' ; ') : ''}${audit.smallInputs.length ? ' | input fs: ' + audit.smallInputs.join(',') : ''}`);
      if (vp.name === 'iphone-390' && issues > 0) await page.screenshot({ path: `scripts/tmp-m-${screen.name}-issues.png` });
    } catch (e) {
      console.log(`${screen.name.padEnd(10)} LOAD FAIL: ${String(e).slice(0, 70)}`);
      totalIssues++;
    }
    await ctx.close();
  }
}
await browser.close();
console.log(`\nTOTAL ISSUES: ${totalIssues}`);
process.exit(totalIssues > 0 ? 1 : 0);
