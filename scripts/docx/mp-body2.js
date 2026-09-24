// Master Plan body — Part 2: Sales & Legal … Handover Checklist
const { h1, h2, body, bullet, caption, tableTitle, mono, dataTable } = require("./mp-helpers");

function part2() {
  const c = [];

  // ── 9. SALES & LEGAL ──────────────────────────────────────
  c.push(h1("9. Sales, Pricing and Legal Layer"));
  c.push(body("The funnel applies research-backed sales psychology without fabrication: charm pricing ($9.99, the 9-ending MIT-validated uplift), anchoring (list $29 and $999 struck through next to founder prices), loss aversion (65 percent discount goes first; final CTA restates it), future pacing (the Picture Day-30 trio), cost reframing ($0.33 per day), honest urgency (a real server deadline from ScarcityState.campaignStart plus 14 days, and real counters), and a 7-day money-back guarantee. The comparison table positions the product against template apps and human dietitians on audit, localization, weather fusion and price — every row is a built capability, not a claim."));
  c.push(tableTitle("Table 9-1. Offers"));
  c.push(dataTable(
    ["Offer", "Price", "Anchor", "Supply", "Mechanics"],
    [
      ["Founding Membership", "$9.99/month", "$29 list, 65% off", "500 spots (counter-driven)", "Stripe subscription mode; locked-for-life price; claims a monthly spot"],
      ["Lifetime Founding Architect", "$299 one-time", "$999 list", "100 seats", "Stripe payment mode; one-time; claims a lifetime seat; breakeven math shown on paywall"],
    ],
    [24, 16, 20, 18, 22]
  ));
  c.push(body("Legal protection is live on three pages built from LegalShell: /privacy (GDPR Article 9 special-category disclosure covering health answers and Deep-Scan signals, AI processing disclosure, retention, user rights including the export endpoint), /terms (subscription terms, an honest definition of lifetime, the 7-day refund window, liability limits), and /disclaimer (AI-generated output, wellness-not-medical-advice positioning, a who-must-consult-a-doctor list, and a dedicated Deep Health Scan and Vital Signals section stating signals are wellness indicators, never diagnoses, and always optional). Micro-disclaimers with links appear on the paywall, dashboard and footer. ZCode must keep these pages in sync with any feature that touches health data."));

  // ── 10. SUPABASE RUNBOOK ──────────────────────────────────
  c.push(h1("10. Deployment Runbook I — Supabase Database"));
  c.push(body("Goal: the production database is a Supabase Postgres project and the app talks to it through the transaction pooler. Time: about ten minutes. The full guide also lives in docs/supabase-setup.md inside the repo; this section is the authoritative sequence."));
  c.push(bullet("**Step 1.** Create the project at supabase.com (region close to users; Singapore or Mumbai for South Asia). Save the database password."));
  c.push(bullet("**Step 2.** SQL Editor: paste supabase/schema.sql and run it (enums, 7 tables, indexes, functions, triggers, RLS, realtime). Then paste supabase/seed.sql and run it (scarcity singleton plus a sanity report)."));
  c.push(bullet("**Step 3.** Collect two connection strings from Project Settings > Database. Runtime DATABASE_URL uses the transaction pooler on port 6543 with pgbouncer=true and connection_limit=1. DIRECT_DATABASE_URL uses the direct connection on port 5432 and is required for schema operations only."));
  c.push(bullet("**Step 4.** Switch Prisma to Postgres and push: npm run use:postgres, then put both URLs in .env, then npx prisma db push, then npm run db:seed (seeds scarcity plus the 75-recipe database through the same Prisma client)."));
  c.push(bullet("**Step 5.** Verify locally: npm run dev, complete one funnel walk, confirm rows appear in Table Editor, and check /api/health reports database ok with recipes 75."));
  c.push(mono("DATABASE_URL=\"postgresql://postgres.<ref>:<pw>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1\""));
  c.push(mono("DIRECT_DATABASE_URL=\"postgresql://postgres.<ref>:<pw>@aws-0-<region>.pooler.supabase.com:5432/postgres\""));
  c.push(body("Why two URLs: serverless runtimes must not hold open TCP connections; PgBouncer multiplexes thousands of requests over a few connections. DDL (prisma db push, migrations) does not run reliably through transaction-mode pooling, so schema work uses the direct URL. The Postgres schema variant declares directUrl for exactly this split. Row Level Security ships enabled with owner-only policies keyed on profiles.user_id for any future Supabase-Auth client path; the server currently connects as table owner, which bypasses RLS by design."));

  // ── 11. CLOUDFLARE RUNBOOK ────────────────────────────────
  c.push(h1("11. Deployment Runbook II — Cloudflare Workers"));
  c.push(body("The adapter of record is @opennextjs/cloudflare, which supports all Next.js 16 versions. The worker bundle was built successfully in this environment (npm run cf:build produced .open-next/worker.js), so the path is proven, not theoretical. Full guide: docs/deploy-cloudflare.md."));
  c.push(bullet("**Step 1.** npx wrangler login (or set CLOUDFLARE_API_TOKEN)."));
  c.push(bullet("**Step 2.** Secrets: npx wrangler secret put for DATABASE_URL, DIRECT_DATABASE_URL, AI_API_KEY (plus optional AI_BASE_URL, AI_MODEL, AI_VISION_MODEL), STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET when Stripe goes live."));
  c.push(bullet("**Step 3.** npm run cf:build, then npm run cf:deploy. The worker serves the app and static assets from the .open-next bundle."));
  c.push(bullet("**Step 4.** Smoke test: GET /api/health must return ok true with database ok and the recipe count; then walk the funnel once on the deployed URL."));
  c.push(bullet("**Step 5.** Custom domain: point DNS to Cloudflare, uncomment the routes block in wrangler.jsonc with the domain, redeploy; TLS is automatic. Optional CI: the GitHub Actions snippet is in docs/deploy-cloudflare.md."));
  c.push(body("Behavioral notes for Workers: without AI_API_KEY the app serves template plans (by design, never errors); Stripe stays in demo mode until STRIPE_SECRET_KEY exists; the weather proxy adds no key requirements. The next.config.ts output flag is conditional — local Node production start uses NEXT_OUTPUT=standalone (npm run build:standalone then npm start), while the Cloudflare build leaves it unset. The service worker registers only in production builds, so local dev is never cached."));

  // ── 12. STRIPE RUNBOOK ────────────────────────────────────
  c.push(h1("12. Deployment Runbook III — Stripe Go-Live"));
  c.push(body("The Stripe integration is SDK-free (REST), dual-offer, and already sends client_reference_id plus metadata (profileId, plan) on every session, which is exactly what the webhook reads. Going live is four steps."));
  c.push(bullet("**Step 1.** In the Stripe Dashboard, create the two prices (or let inline price_data create them on first session): $9.99/month subscription and $299 one-time payment, currency USD."));
  c.push(bullet("**Step 2.** Set STRIPE_SECRET_KEY as a Worker secret. The paywall switches from demo to hosted Checkout automatically (STRIPE_ENABLED), with Apple Pay and Google Pay via Link on the hosted page."));
  c.push(bullet("**Step 3.** Add a webhook endpoint in Stripe Developers pointing to https://<domain>/api/stripe/webhook, subscribed to checkout.session.completed, invoice.paid and customer.subscription.deleted. Put the signing secret in STRIPE_WEBHOOK_SECRET."));
  c.push(bullet("**Step 4.** Test with a live-mode test card in test mode first using a test webhook secret; verify the audit: profile flips isPaid, Payment row paid, correct counter increments (monthly spot vs lifetime seat), and the dashboard unlocks."));
  c.push(body("Webhook security: the route verifies Stripe's HMAC-SHA256 scheme in constant time with a 300-second tolerance and fails closed with 503 when no secret is configured. Handlers are idempotent (already-paid profiles short-circuit), subscription renewals keep access alive, and cancellations revoke it. Until the webhook is configured, demo checkout remains the only paid-path — intentionally, so the funnel is fully testable before Stripe approval."));

  // ── 13. ENV REFERENCE ─────────────────────────────────────
  c.push(h1("13. Environment Variables Reference"));
  c.push(tableTitle("Table 13-1. All environment variables"));
  c.push(dataTable(
    ["Variable", "Required", "Used for", "Notes"],
    [
      ["DATABASE_URL", "Yes", "Prisma runtime", "SQLite file locally; Supabase pooler 6543 in prod (pgbouncer=true, connection_limit=1)"],
      ["DIRECT_DATABASE_URL", "Postgres mode", "Prisma db push / migrate", "Supabase direct 5432; declared as directUrl in schema.postgres.prisma"],
      ["AI_API_KEY", "No", "AI text + vision", "Any OpenAI-compatible key; absence triggers z-ai SDK then template fallback"],
      ["AI_BASE_URL", "No", "AI endpoint", "Default https://api.openai.com/v1"],
      ["AI_MODEL", "No", "Plan generation + audit", "Default glm-4.6"],
      ["AI_VISION_MODEL", "No", "Photo Log vision", "Default glm-4.5v"],
      ["STRIPE_SECRET_KEY", "No", "Live checkout", "Absence keeps demo mode"],
      ["STRIPE_WEBHOOK_SECRET", "Live payments", "Webhook verification", "whsec_... from Stripe Developers"],
      ["WEATHER_API_KEY", "No", "Reserved", "open-meteo needs no key today"],
      ["NEXT_PUBLIC_APP_NAME", "No", "Worker vars", "Cosmetic; set in wrangler.jsonc vars"],
      ["NEXT_OUTPUT", "Build-time", "Local Node start", "Set to standalone for npm run build:standalone"],
    ],
    [24, 14, 26, 36]
  ));
  c.push(caption("Template files: .env.example (local dev) and .dev.vars.example (wrangler dev). Never commit real secrets; Workers secrets are set via wrangler secret put."));

  // ── 14. VERIFICATION ──────────────────────────────────────
  c.push(h1("14. Verification and Quality Gates"));
  c.push(body("The handover audit, executed on this exact snapshot, produced the following results. ZCode can reproduce every line with the listed commands; these are also the acceptance gates for any future refactor."));
  c.push(tableTitle("Table 14-1. Audit results (handover snapshot)"));
  c.push(dataTable(
    ["Gate", "Command", "Result"],
    [
      ["Lint", "npm run lint", "0 problems"],
      ["Types", "npx tsc --noEmit", "App code clean (only scaffold examples/ and internal skills/ noise)"],
      ["Cloudflare build", "npm run cf:build", "Worker saved in .open-next/worker.js"],
      ["API layer", "verify script section 1", "11/11: health ok, recipes 75, scarcity dual counters, manifest/sw/icon/sitemap 200, webhook fail-closed 503, export 404"],
      ["Funnel E2E", "bash scripts/verify/verify-v5-surgical.sh", "Landing > 24 steps > paywall audit badge > demo checkout > dashboard; zero console errors"],
      ["AI pipeline", "server log + /api/plan", "engine flipped to ai; 7 days delivered; audit certificate stored (22/27 checks, 4 auto-corrections on the audited run)"],
    ],
    [20, 34, 46]
  ));
  c.push(body("The E2E driver (scripts/verify/verify-v5-surgical.sh) encodes two operational lessons worth keeping: the assessment footer always offers a valid Continue (Skip only clears selections), so the walker advances by pressing Continue and tracking the N/24 header counter; and the app restores the last profile from localStorage, so a fresh-session test must clear storage and verify the landing actually rendered. The AI upgrade intentionally lands after the baseline — typically 40 to 90 seconds — because it runs the full five-pass audit; pollers should treat that latency as normal, not as failure."));

  // ── 15. KNOWN ISSUES ──────────────────────────────────────
  c.push(h1("15. Known Issues and Technical Debt"));
  c.push(bullet("**AI JSON robustness.** The provider occasionally returns truncated or non-strict JSON; the repair + salvage pipeline and per-day retries handle it (one transient invalid-JSON day occurred during the final audit and recovered on retry). If ZCode swaps AI_MODEL, re-run the truncation and parse-failure tests in scripts/."));
  c.push(bullet("**Provider concurrency.** The AI endpoint caps at two concurrent requests; the two-worker pool is tuned to that. A different provider may allow raising the pool for faster upgrades."));
  c.push(bullet("**No auth yet.** Profiles are identified by localStorage id; the SQL schema already reserves profiles.user_id for Supabase Auth. Until auth exists, a cleared browser loses plan access (data still in DB)."));
  c.push(bullet("**Scaffold noise.** examples/, skills/, mini-services/ and tool-results/ are environment scaffolding, excluded from the handover zip, and safe to delete in the target repo."));
  c.push(bullet("**shadcn Dialog aria warning.** One pre-existing Radix aria validation warning in console; cosmetic, no user impact."));
  c.push(bullet("**Photolog payloads.** Images are stored as ~600px data URLs in Postgres text columns. Fine at launch scale; move to object storage (R2/Supabase Storage) if volume grows."));
  c.push(bullet("**Country copy parity.** The dataset holds 47 country profiles; landing copy says 46 countries. Align the copy or trim the dataset at will — the number is derived from src/lib/countries.ts."));

  // ── 16. ROADMAP ───────────────────────────────────────────
  c.push(h1("16. Product Roadmap (Researched Next Moves)"));
  c.push(body("The following queue reflects user-approved backlog plus market research; each item names its natural integration point so planning is concrete rather than aspirational."));
  c.push(tableTitle("Table 16-1. Roadmap"));
  c.push(dataTable(
    ["Move", "Value", "Integration point"],
    [
      ["HealthKit / Google Fit sync", "Auto-import weight, steps, sleep; closes the loop with check-ins", "New /api/integrations/* routes; extend CoachTab + nasm.ts activity multiplier"],
      ["El Nino ingredient-swap engine + price alerts", "Seasonal substitution and budget awareness for tropical markets", "Extend plan-builder scoring with a seasonality table; new weather-adjacent data source"],
      ["i18n (EU expansion)", "European launch readiness", "next-intl is already installed; legal pages first, then assessment copy"],
      ["Referral / viral loop", "Give a month, get a month; founder-seat social sharing", "Stripe coupons + share cards; hook into checkout success"],
      ["Wearable / CGM tier", "Higher-ARPU tier with glucose-aware plan adaptation", "vital-signals.ts gets a live-signals source; audit gains a glycemic gate"],
      ["30-day check-in + adaptive replan", "Monthly re-assessment refreshes targets and strategy", "Reuse /api/profile flow; version MealPlan rows instead of upsert"],
      ["Meal swap + regenerate UI", "Per-meal regenerate and like/dislike learning", "ai-engine day regeneration already supports corrections; surface in Dashboard"],
      ["Native shell (Expo)", "App-store presence", "docs/REACT_NATIVE_EXPO_STRUCTURE.md sketches the structure; API is mobile-ready"],
    ],
    [26, 34, 40]
  ));

  // ── 17. HANDOVER CHECKLIST ────────────────────────────────
  c.push(h1("17. Handover Checklist for ZCode"));
  c.push(body("Execute in order. Items 1-4 complete the launch; items 5-8 harden it. Every step references an in-repo file so nothing depends on tribal knowledge."));
  c.push(bullet("**1. Unpack and baseline.** Unzip the handover archive, npm install, copy .env.example to .env (SQLite default), npx prisma db push, npm run db:seed, npm run dev. Walk the funnel locally."));
  c.push(bullet("**2. Supabase.** Follow section 10 (or docs/supabase-setup.md): create project, run schema.sql then seed.sql, npm run use:postgres, push, seed, verify /api/health."));
  c.push(bullet("**3. Cloudflare.** Follow section 11 (or docs/deploy-cloudflare.md): wrangler login, put secrets (both DATABASE_URLs, AI key), npm run cf:deploy, smoke-test /api/health and one funnel walk on the workers.dev URL."));
  c.push(bullet("**4. Stripe.** Follow section 12: keys, webhook endpoint and secret, test-mode pass, then flip live. Confirm both offers claim the correct counters."));
  c.push(bullet("**5. Domain + polish.** Custom domain in wrangler.jsonc, meta/OG images if desired, sitemap.xml domain matches production."));
  c.push(bullet("**6. Monitoring.** Point an uptime monitor at /api/health; Cloudflare observability is enabled in wrangler.jsonc."));
  c.push(bullet("**7. Legal review.** Have counsel skim /privacy, /terms, /disclaimer for jurisdiction specifics (Sri Lanka or EU first)."));
  c.push(bullet("**8. Backups.** Enable Supabase backups (Pro) or schedule the pg_dump snippet from docs/supabase-setup.md."));
  c.push(body("With those eight boxes ticked, AI Diet Architect is live: a $9.99/month and $299 lifetime funnel, audited plans for 47 countries, a daily coaching loop, an honest scarcity engine, and a deployment that costs cents to run. The engineering bar used throughout — every claim verifiable, every failure mode defined, every number traceable to code — is the same bar ZCode should hold future changes to."));

  return c;
}

module.exports = { part2 };
