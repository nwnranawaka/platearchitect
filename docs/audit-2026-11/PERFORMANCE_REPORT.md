# PERFORMANCE_REPORT.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`
Production measurements 2026-11-16 (`scripts/measure-perf.mjs` — Chromium + CDP slow-4G; Lighthouse mobile).

## 1. Results vs targets

| Target | EN `/` | `/lk` | Verdict |
|---|---|---|---|
| LCP ≤ 2.5 s (desktop 1440, unthrottled) | 1.14 / 1.26 s | 1.11 / 1.77 s | **PASS** |
| LCP ≤ 2.5 s (mobile 390×844, slow-4G 1.6 Mbps/150 ms) | 5.96 / 6.71 s | 5.92 / 5.94 s | **FAIL on throttled mobile** — hero art bound |
| CLS ≤ 0.1 | **0.000** (all 8 runs) | **0.000** | **PASS** |
| INP ≤ 200 ms | not measurable headless; 0 JS errors, hydration-light pages; field RUM not yet wired | — | **MONITOR** (add web-vitals beacon fast-follow) |
| Accessibility ≥ 95 | **100** | **100** | **PASS** |
| Critical JS errors | **0** across all runs/pages | **0** | **PASS** |
| Best-practices / SEO | 100 / 100 | 100 / 100 | **PASS** |
| FCP (slow-4G) | 2.4–3.2 s | 2.3–2.4 s | acceptable |

Load (full) times: desktop ~13.1–13.7 s unthrottled (tracked assets keep loading after LCP/CLS-relevant window), mobile slow-4G ~17.9 s — dominated by the v31 video set (5.8–10.2 MB MP4s, `preload="none"` + click-to-play, so they do NOT affect LCP) and the 2880-px cinematic art.

## 2. Viewport/browser matrix
Functional responsive coverage: repo suites `verify-responsive-v31` (320/375/390/768/1280/1920 × EN/SI, 36/36) and `audit-mobile` (390×844 + 360×800 tap-target/overflow/zoom) — **re-run post-deploy** (checklist). This engagement added the perf measurement script (6 viewports via 2 profiles) and re-verified 390 + 1440 rendering during manual walkthroughs. Firefox/Safari: not available in this environment — Playwright-webkit/Firefox channels recommended post-deploy (library installed; browsers not downloaded).

## 3. Why mobile LCP misses and the fix path (P2, not blocking)
The hero is a single 2880-px cinematic JPEG (`CINEMA.hero`, fetched with `fetchPriority=high`). On 1.6 Mbps that image alone costs ~4-5 s. Fix ladder (no layout change):
1. Generate 640/1024/1600/2880 variants (sharp, repo has `make-brand-icons` buffered-stage precedent) + `srcSet/sizes` → expected slow-4G LCP ≈ 2.3-3 s.
2. Serve AVIF/WebP alongside JPEG (accept-image aware `<picture>`).
3. Preconnect/early-hint for the hero asset.
Deliberately NOT shipped in this audit (asset-generation + visual QA cycle; hero is the brand surface — owner should approve the compress-QA pass).

## 4. Already-good fundamentals (keep)
Fonts via `next/font` (self-hosted, no FOUT); videos `preload=none` + poster + captions; SW caches only immutable static; server-rendered loading splash; no client data-fetching on critical marketing path; CDN edge via Cloudflare (TTFB 229-1075 ms observed).

## 5. Slow-network UX (real-device guidance)
On 3G-class connections the page is usable (FCP <2.5 s) with content visible progressively; the LCP miss affects only the perceived "hero fully painted" moment. The transcript `<details>` and poster-first video keep the experience honest on weak links (deliberate V3 design).

## 6. Account-step friction assessment (protocol Phase 7)
**Verdict: keep the step-0 account gate, with two softening changes already shipped** (email-code verification now doubles as identity proof; sticky CTA keeps the entry promise visible). Rationale: (a) registration-before-assessment is what makes session restore, cross-device login, entitlements and the founder funnel attribution work — the 2026 login-bug history shows the session handoff is the product's most fragile journey; (b) the gate costs one screen, not a form — social one-tap + name/email only. **Progressive-onboarding alternative (assessment-first, gate before generation)** is DESIGNED but NOT IMPLEMENTED here: it requires re-routing `POST /api/profile` to accept anonymous profiles + deferred identity adoption — an owner-approved experiment with the ads-journey metrics as the judge. Estimated 1-2 days + funnel A/B. Do not run both pricing states simultaneously with the founder flash live.
