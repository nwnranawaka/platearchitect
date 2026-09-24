// Live mobile check of the new app UI with the owner's session:
// mint cookie → / → dashboard renders MEAL PLAN FIRST + bottom tab bar.
import { chromium } from 'playwright';

const BASE = 'https://platearchitect.com';
const EMAIL = 'nwnranawaka@gmail.com';

const results = [];
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} | ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};

const mint = await fetch(`${BASE}/api/auth/email`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, name: 'Nuwan Ranawaka' }),
});
const setCookie = mint.headers.getSetCookie() ?? [];
const cookieStr = setCookie.map((c) => c.split(';')[0]).join('; ');
ok('session minted', /pa_user=/.test(cookieStr));
const me = await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookieStr } });
const finalCookie = (me.headers.getSetCookie() ?? []).map((c) => c.split(';')[0]).join('; ') || cookieStr;
const meJ = await me.json();
ok('bound to owner profile', meJ?.session?.kind === 'bound');
const [name, value] = finalCookie.split('=');

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await ctx.addCookies([{ name, value: `=${value}`.startsWith('=') ? value : decodeURIComponent(value), domain: 'platearchitect.com', path: '/' }]);
const p = await ctx.newPage();
await p.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await p.waitForTimeout(6000); // session restore → dashboard (polling prevents networkidle)

const body = await p.textContent('body');
ok('dashboard rendered (7-Day Plan visible)', /7-Day Plan|My Meals/i.test(body ?? ''), (body ?? '').slice(0, 80));
// meal plan FIRST screen: the plan swipe header must be visible within the first viewport
const planHeader = await p.$('text=7-Day Plan');
const box = planHeader ? await planHeader.boundingBox() : null;
ok('meal plan on FIRST screen (no scroll needed)', !!box && box.y < 844, `y=${box?.y?.toFixed(0)}`);

// bottom tab bar present + fixed at bottom
const bottomBar = await p.evaluate(() => {
  const el = [...document.querySelectorAll('[role="tablist"]')].find((n) => getComputedStyle(n).position === 'fixed');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { h: r.height, bottom: window.innerHeight - r.bottom, tabs: el.querySelectorAll('[role="tab"]').length };
});
ok('fixed bottom tab bar (mobile)', !!bottomBar && bottomBar.bottom < 8, JSON.stringify(bottomBar));
ok('6 tabs in bottom bar', (bottomBar?.tabs ?? 0) === 6);

// default active tab = My Meals (plan)
const active = await p.evaluate(() => document.querySelector('[role="tab"][data-state="active"]')?.textContent ?? '');
ok('meal plan tab active by default', /My Meals/i.test(active), active.trim());

await p.screenshot({ path: '.preview-shots/rebrand/dashboard-mobile-390.png' });
await browser.close();
console.log(results.join('\n'));
console.log(process.exitCode ? 'MOBILE APP CHECK FAILED' : 'MOBILE APP CHECK PASSED');
