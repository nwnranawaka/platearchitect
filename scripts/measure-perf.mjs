// AUDIT 2026-11 Phase 8 — production performance measurements.
// Real Chromium (Playwright library, repo-standard) with mobile +
// desktop profiles: navigates / and /lk on a throttled "slow 4G"
// profile and reports LCP / CLS / load timings from the browser's
// own PerformanceObserver — honest numbers, no synthetic scoring.
// Usage: node scripts/measure-perf.mjs [baseURL]
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'https://platearchitect.com';
const ROUNDS = Number(process.env.ROUNDS ?? 2);

const CLIENT_OBSERVER = () => {
  return new Promise((resolve) => {
    const out = { lcp: null, cls: 0, fcp: null, ttfb: null, errors: [] };
    try {
      new PerformanceObserver((l) => {
        const entries = l.getEntries();
        if (entries.length) out.lcp = Math.round(entries[entries.length - 1].startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) out.cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => {
        const f = l.getEntries()[0];
        if (f) out.fcp = Math.round(f.startTime);
      }).observe({ type: 'paint', buffered: true });
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav) out.ttfb = Math.round(nav.responseStart);
      window.addEventListener('pagehide', () => resolve(out));
      setTimeout(() => resolve(out), 12000);
    } catch (e) {
      out.errors.push(String(e));
      resolve(out);
    }
  });
};

const profiles = [
  { name: 'mobile-slow4g-390x844', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    throttle: { offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 } },
  { name: 'desktop-1440-fast', viewport: { width: 1440, height: 900 },
    throttle: null },
];

const run = async () => {
  const browser = await chromium.launch({ channel: 'chromium' });
  for (const p of profiles) {
    for (const path of ['/', '/lk']) {
      for (let i = 0; i < ROUNDS; i++) {
        const ctx = await browser.newContext({ viewport: p.viewport, isMobile: p.isMobile, hasTouch: p.hasTouch, deviceScaleFactor: p.deviceScaleFactor, userAgent: p.ua });
        const page = await ctx.newPage();
        const jsErrors = [];
        page.on('pageerror', (e) => jsErrors.push(String(e).slice(0, 120)));
        const cdp = await ctx.newCDPSession(page);
        if (p.throttle) await cdp.send('Network.emulateNetworkConditions', p.throttle);
        await cdp.send('Performance.enable');
        const t0 = Date.now();
        try {
          await page.goto(BASE + path, { waitUntil: 'load', timeout: 45000 });
        } catch (e) {
          console.log(`FAIL ${p.name} ${path} goto: ${String(e).slice(0, 80)}`);
          await ctx.close();
          continue;
        }
        const m = await page.evaluate(CLIENT_OBSERVER);
        const onLoad = Date.now() - t0;
        console.log(`${p.name} ${path} run${i + 1} | LCP ${m.lcp ?? '—'}ms | FCP ${m.fcp ?? '—'}ms | CLS ${(m.cls ?? 0).toFixed(3)} | TTFB ${m.ttfb ?? '—'}ms | load ${onLoad}ms | jsErrors ${jsErrors.length}${jsErrors.length ? ' → ' + jsErrors[0] : ''}`);
        await ctx.close();
      }
    }
  }
  await browser.close();
};
run().catch((e) => { console.error(String(e)); process.exit(1); });
