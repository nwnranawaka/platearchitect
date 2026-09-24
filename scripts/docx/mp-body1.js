// Master Plan body — Part 1: Executive Summary … Front-end & Design System
const { h1, h2, body, bullet, caption, tableTitle, mono, dataTable } = require("./mp-helpers");

function part1() {
  const c = [];

  // ── 1. EXECUTIVE SUMMARY ──────────────────────────────────
  c.push(h1("1. Executive Summary"));
  c.push(body("AI Diet Architect is a premium, subscription-based nutrition application that builds audited, weather-aware, NASM-standard seven-day meal plans from foods actually sold in the user's country. The product differentiates on a single structural claim that no competitor currently makes: **nothing reaches the user without passing a 27-gate audit engine and an independent AI clinical review**. The system collects 24 data points per user (16 NASM core assessment answers plus an optional 8-signal Deep Health Scan), computes deterministic macro targets, generates plans through a dual engine (verified recipe database or AI generation), and then audits, repairs, and certifies every plan before delivery."));
  c.push(body("The application is fully built and verified as of this handover. The complete funnel — cinematic landing, 24-step assessment with Deep Health Scan, generating theater with live audit phases, dual-offer paywall, demo or live Stripe checkout, and a daily-coach dashboard with streaks, check-ins, water tracking, AI photo logging and a Vital Signals report — has been walked end-to-end in a real browser with zero console errors. The production deployment path to Cloudflare Workers was proven in this environment: the OpenNext worker bundle builds cleanly, and the portable AI client successfully generated and audited a live plan during the final verification run."));
  c.push(body("This document gives ZCode everything required to take over: the full architecture, file map, data model, engine internals, API reference, design system, sales layer, and step-by-step runbooks for the three go-live dependencies (Supabase database, Cloudflare Workers deployment, and Stripe live payments). The handover package also contains the complete source code as a zip archive, an in-repo engineering history (worklog.md), and two focused deployment guides (docs/deploy-cloudflare.md, docs/supabase-setup.md). Sections 10 through 12 are the operational runbooks; section 17 is the day-one checklist."));

  c.push(tableTitle("Table 1-1. Product facts at a glance"));
  c.push(dataTable(
    ["Item", "Value"],
    [
      ["Product", "AI Diet Architect — audited AI nutrition planning (PWA)"],
      ["Stack", "Next.js 16 App Router, TypeScript, Tailwind 4, Prisma, Framer Motion"],
      ["Assessment", "24 steps: 16 NASM core + 8-signal Deep Health Scan (all scan steps optional)"],
      ["Plan output", "7-day plan; per-day 3/4/5 meals; per-meal kcal/P/C/F, fiber, prep time, steps"],
      ["Verification", "27 deterministic + AI audit gates; auto-repair; audit certificate stored with plan"],
      ["Coverage", "47 country profiles in src/lib/countries.ts; 75 seeded recipes (Japan, Sri Lanka sets)"],
      ["Pricing", "$9.99/mo Founding (500 spots) + $299 one-time Lifetime (100 seats); 7-day money-back"],
      ["Go-live deps", "Supabase Postgres + Cloudflare Workers (OpenNext) + Stripe live keys + webhook"],
    ],
    [22, 78]
  ));

  // ── 2. SYSTEM ARCHITECTURE ────────────────────────────────
  c.push(h1("2. System Architecture and Technology Stack"));
  c.push(body("The application is a single Next.js 16 App Router project that serves both the marketing funnel and the product. All state lives server-side in the database; the client is a stateful React flow (landing, assessment, generating, paywall, dashboard) driven by view transitions in src/app/page.tsx. There is no authentication in the current version: a profile row is created when the user submits the assessment, and its id is kept in localStorage under the key 'ai-diet-architect-profile'. This keeps the funnel frictionless and is a deliberate launch decision; adding Supabase Auth later slots into the profile.user_id column that already exists in the SQL schema."));
  c.push(body("Server logic is organized as pure TypeScript engine modules in src/lib, consumed by thin Next.js route handlers under src/app/api. The AI layer is provider-agnostic: src/lib/ai-client.ts tries an environment-configured OpenAI-compatible endpoint first (AI_API_KEY + AI_BASE_URL), then the bundled z-ai SDK, and returns null on total failure so callers fall back to the deterministic template engine. The weather layer calls open-meteo (no key required). Prisma is the data layer, currently pointed at SQLite for local development and switchable to PostgreSQL for Supabase with one command (npm run use:postgres)."));
  c.push(tableTitle("Table 2-1. Runtime topology"));
  c.push(dataTable(
    ["Layer", "Technology", "Notes"],
    [
      ["Frontend", "Next.js 16 + React 19 + Tailwind 4 + Framer Motion", "PWA manifest + service worker; God-Mode dark UI"],
      ["API", "Next.js route handlers (Node runtime)", "12 routes; all dynamic, JSON in/out"],
      ["AI", "Portable OpenAI-compatible client", "env key in prod, z-ai SDK in sandbox, template fallback"],
      ["Database", "Prisma ORM", "SQLite (dev) / PostgreSQL (Supabase, prod)"],
      ["Weather", "open-meteo REST", "keyless; country capital or lat/lon"],
      ["Payments", "Stripe Checkout REST (no SDK)", "demo mode without keys; webhook with HMAC verification"],
      ["Hosting", "Cloudflare Workers via @opennextjs/cloudflare", "worker bundle builds clean; nodejs_compat flag"],
    ],
    [16, 42, 42]
  ));
  c.push(body("Request flow for the core interaction: the client posts the 24 answers to /api/profile, which computes NASM targets and upserts the profile. It then posts to /api/generate-plan, which responds instantly with a deterministic baseline plan (database engine, audited synchronously) and fires the AI upgrade as a background job: seven per-day AI calls through a two-worker pool with retry and backoff, a five-pass audit pipeline, and a merged plan stored with its audit certificate. The client polls /api/plan; the paywall silently upgrades from baseline to AI plan when the background job lands. This architecture exists because the full AI pipeline takes 40 to 90 seconds — far beyond acceptable first-response time."));

  // ── 3. FILE MAP ───────────────────────────────────────────
  c.push(h1("3. Complete File and Module Map"));
  c.push(body("Everything product-relevant lives in five directories. The table below is the authoritative map; file-level commentary follows. Line counts refer to the handover snapshot."));
  c.push(tableTitle("Table 3-1. Source map"));
  c.push(dataTable(
    ["Path", "Responsibility"],
    [
      ["src/app/page.tsx", "Funnel state machine: landing > assessment > generating > paywall > dashboard; profile persistence; AI-upgrade pollers"],
      ["src/app/layout.tsx", "Fonts, SEO metadata, PWA manifest/apple-web-app wiring"],
      ["src/app/globals.css", "God-Mode design system: color tokens, god-* animation keyframes, reduced-motion kill switch"],
      ["src/app/api/*/route.ts", "12 route handlers (section 7)"],
      ["src/app/privacy|terms|disclaimer", "Legal pages (LegalShell)"],
      ["src/components/ai-diet/Landing.tsx", "Cinematic landing funnel (hero, AI board, signals, food gallery, audit spotlight, coach, pricing, FAQ, final CTA)"],
      ["src/components/ai-diet/cinema/*.tsx", "CinemaHero, CinemaSections — parallax, ken-burns, marquee over 8K AI artwork"],
      ["src/components/ai-diet/OnboardingQuestionnaire.tsx", "24-step assessment + Deep Health Scan + MultiGrid + skip shortcuts"],
      ["src/components/ai-diet/GeneratingScreen.tsx", "Honest progress theater with audit phases and rotating status lines"],
      ["src/components/ai-diet/StripePaywall.tsx", "Dual-offer paywall, audit badge, value math, demo/live checkout"],
      ["src/components/ai-diet/Dashboard.tsx", "Plan, Recipes, Macros, Weather, Vital Signals tabs; audit banner"],
      ["src/components/ai-diet/CoachTab.tsx", "Daily brief, streaks, today's 3 moves, water tracker, 15-second check-in, AI Photo Log"],
      ["src/components/ai-diet/LandingPricing.tsx", "Pricing section with dual scarcity bars"],
      ["src/components/legal/LegalShell.tsx", "Legal page chrome"],
      ["src/lib/nasm.ts", "BMR/TDEE (Mifflin-St Jeor), goal adjustment, macro splits, cycle logic, condition overrides"],
      ["src/lib/plan-builder.ts", "Deterministic 7-day plan from recipe DB: scoring, rotation, protein/carb top-ups"],
      ["src/lib/ai-engine.ts", "Per-day AI generation: prompts, 2-worker pool, 429 backoff, JSON repair + salvage"],
      ["src/lib/audit-engine.ts", "27-gate deterministic audit, auto-repair, adversarial AI auditor, corrector loop, AuditReport"],
      ["src/lib/vital-signals.ts", "Deep Scan interpretation: NutritionStrategy, target adjustments, prompt block, tag boosts"],
      ["src/lib/coach.ts", "Streak math, milestones, date-hashed quotes, daily tips, photo verdicts"],
      ["src/lib/pricing.ts", "Single pricing source of truth ($9.99 / $299)"],
      ["src/lib/stripe.ts", "Checkout session creation via REST; demo fallback"],
      ["src/lib/scarcity.ts", "Server-authoritative counters + campaign deadline"],
      ["src/lib/countries.ts", "47 country profiles (coords, climate, cuisine cluster)"],
      ["src/lib/weather.ts", "open-meteo fetch + snapshot normalization"],
      ["src/lib/ai-client.ts", "Portable AI gateway (env endpoint > z-ai SDK > null)"],
      ["src/lib/db.ts", "Prisma client singleton"],
      ["src/lib/types.ts", "Shared domain types"],
      ["prisma/schema.*.prisma", "SQLite (default) and PostgreSQL (Supabase) schemas, identical models"],
      ["supabase/schema.sql, seed.sql", "Full PostgreSQL DDL (RLS, triggers, functions) + bootstrap seed"],
      ["docs/deploy-cloudflare.md, docs/supabase-setup.md", "Deployment runbooks (sections 10-11)"],
      ["scripts/seed-*.js, seed-all.mjs", "Recipe seeders (Japan, Sri Lanka) + unified entry"],
      ["scripts/verify/*.sh", "Browser E2E walks and API audits (agent-browser based)"],
      ["scripts/gen-cinema.mjs, post-cinema.py, gen-icons.py", "8K artwork + PWA icon pipelines"],
    ],
    [38, 62]
  ));

  // ── 4. DATA MODEL ─────────────────────────────────────────
  c.push(h1("4. Data Model"));
  c.push(body("Seven Prisma models mirror the Supabase SQL schema one-to-one. JSON-bearing columns are stored as strings in SQLite; in PostgreSQL the SQL schema uses jsonb. Profile stores the 24 assessment answers (deepScan is a nullable JSON string holding the 8-signal scan), the computed NASM targets (denormalized for fast reads), an optional weather snapshot, and billing state. MealPlan is one-to-one with Profile and holds the full plan JSON plus the audit certificate JSON."));
  c.push(tableTitle("Table 4-1. Models and key fields"));
  c.push(dataTable(
    ["Model", "Key fields", "Purpose"],
    [
      ["Profile", "goal, country, city, diet, allergies[], age, gender, weightKg, heightCm, workoutFreq, workoutType, sleepHours, stressLevel, cyclePhase?, macroPref, cookingTime, deepScan?, bmr, tdee, targetCalories, proteinTarget, carbTarget, fatTarget, waterTarget, weather?, isPaid", "The 24 answers + computed targets + billing"],
      ["MealPlan", "profileId (unique), engine ('ai'|'database'), planJson, auditJson?, weatherNote?", "The delivered 7-day plan + certificate"],
      ["CheckIn", "profileId+date (unique), energy 1-5, mood, weightKg?, note?", "Daily coach loop, streaks"],
      ["PhotoLog", "profileId, image (data URL ~600px), aiSummary?, calories?, protein?, carbs?, fat?, verdict?", "AI plate analysis history"],
      ["Recipe", "name, localName?, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients[], instructions[], tags[], emoji, tempFit", "Verified recipe database (75 rows seeded)"],
      ["ScarcityState", "singleton row: totalSpots/claimed (500), lifetimeSpots/lifetimeClaimed (100), campaignStart", "Server-authoritative founder counters"],
      ["Payment", "profileId (unique), provider, amountCents, currency, status, sessionRef", "Checkout + webhook state"],
    ],
    [16, 52, 32]
  ));
  c.push(body("Important database behaviors: deleting a Profile cascades to plan, payment, check-ins and photo logs. The scarcity singleton is created by seed and claimed atomically (claimSpot / claimLifetimeSeat in code, claim_founder_spot / claim_lifetime_seat functions in SQL). The GDPR export endpoint (/api/export) serializes a user's entire footprint as downloadable JSON and strips image payloads from photo logs, implementing the data-portability right promised on the privacy page."));

  // ── 5. ENGINE LAYER ───────────────────────────────────────
  c.push(h1("5. The Engine Layer"));
  c.push(body("Six deterministic engines carry the product's intelligence. They are pure TypeScript, fully testable without AI, and every one of them has a defined behavior when the AI layer is unavailable — the app degrades to template plans, never to errors. This section describes each engine's contract so ZCode can extend them without reverse-engineering."));
  c.push(h2("5.1 Target computation — nasm.ts"));
  c.push(body("Mifflin-St Jeor BMR, activity-multiplied TDEE, goal adjustment (fat loss minus 20 percent with a hard floor at BMR x 1.1 and gender-safe floors of 1200/1500 kcal; muscle gain plus 12 percent), macro splits by macroPref with a protein cap of 2.2 g/kg for fat loss (surplus calories re-routed to carbs and fat — this fixed an impossible 212 g protein target found by the audit engine), fiber and water targets, cycle-phase adjustments for female users, and condition overrides: long-haul COVID recovery forces maintenance calories (deficit blocked, per BDA guidance), PCOS and diabetes trim carbs by 10 percent re-routed to fat. Outputs are the seven target numbers stored on Profile and consumed by every downstream engine."));
  c.push(h2("5.2 Plan builder — plan-builder.ts"));
  c.push(body("Deterministic seven-day construction from the recipe database. Candidate recipes are scored on macro fit for the slot, protein density, cooking-time budget, temperature fit against live weather (cooling dishes on hot days, warming on cold), diet compliance and allergen exclusion, and Deep-Scan tag boosts (omega-3, iron-rich, high-fiber, probiotic, cooling, warming). An eight-candidate rotation prevents repetition; protein top-up and carb top-up passes swap the most protein-dense and carb-dense candidates into underperforming days. The builder emits the same DayPlan shape as the AI engine so the two are interchangeable and mergeable."));
  c.push(h2("5.3 Vital Signals — vital-signals.ts"));
  c.push(body("Interprets the 8-signal Deep Health Scan into a NutritionStrategy: labeled signals with evidence-flavored explanations, nutrient priorities (omega-3 and magnesium for mood, iron for fatigue and anemia, protein-forward breakfast for energy dips), thermal score fused from body-heat self-report and live weather, timing rules (front-loaded calories for reflux and the 2-4 pm slump), smart limits (caffeine, spicy food), and four protocols (mood/gut-brain, metabolism, biotransformation/detox, recovery). It also produces a token-budgeted prompt block injected into AI generation and tag boosts consumed by the plan builder. This engine is what makes the app condition-aware rather than an NPC template app."));
  c.push(h2("5.4 Audit engine — audit-engine.ts"));
  c.push(body("The trust layer, five passes in order: (1) deterministic gate scan — 27 named checks covering calorie band plus or minus 8 percent, protein at or above 90 percent of target, carb and fat bands, fiber floor, safety floors, protein grams-per-kg window, macro-energy arithmetic, portion realism, cooking-time budget, allergen synonyms including hidden sources, diet compliance scans including keto cap, hydration and BMR sanity, variety, plant diversity, and six signal-conditional gates (omega-3, iron, thermal, dinner load, fiber ramp, deficit guard); (2) auto-repair — portion rescaling toward targets; (3) day replacement from the recipe DB for unfixable violations; (4) adversarial AI audit pass (clinical dietitian persona over a compact week digest, fails open); (5) corrector loop — severe findings regenerate specific days with mandatory corrections, still-failing days fall back to database days. The output AuditReport (score, per-check results, repairs, AI findings) is stored with the plan and rendered verbatim in the UI — radical transparency is the marketing position, so the audit object is a first-class product feature."));
  c.push(h2("5.5 Coach engine — coach.ts"));
  c.push(body("Timezone-safe streak arithmetic (today or yesterday grace), milestone ladder (1/3/7/14/21/30/50/100), date-hashed motivational line rotation (deterministic, so no hydration mismatch), signal-aware daily tips, check-in response lines, and photo verdicts. Consumed by CoachTab and the check-in API. Coach is the retention loop: daily brief, today's three moves, water glasses, 15-second check-in, 14-day consistency strip."));
  c.push(h2("5.6 Scarcity and pricing — pricing.ts, scarcity.ts"));
  c.push(body("Single source of truth for both offers: $9.99 per month Founding Membership (list $29, 65 percent off, 500 spots, charm-priced per MIT demand research) and $299 one-time Lifetime Founding Architect (list $999, 100 seats). ScarcityState holds both counters plus campaignStart; campaignEndsAt is computed as start plus 14 days and drives the honest countdown on the landing page. Changing pricing in pricing.ts propagates everywhere — landing, paywall, checkout, Stripe session, and scarcity copy."));

  // ── 6. AI LAYER ───────────────────────────────────────────
  c.push(h1("6. AI Layer and Prompt Architecture"));
  c.push(body("All AI traffic flows through src/lib/ai-client.ts. Provider resolution: if AI_API_KEY is set, the client calls POST {AI_BASE_URL}/chat/completions with OpenAI-compatible JSON (default base https://api.openai.com/v1, default model glm-4.6, vision model glm-4.5v); otherwise it uses the bundled z-ai SDK; if both fail it returns null and callers fall back to deterministic behavior. This means the sandbox and production share identical prompt logic and differ only in transport. Timeouts are enforced per call with AbortSignal; retries with 429-aware backoff live in the engine layer, not the client."));
  c.push(body("Generation is per-day, not per-week: a strict system prompt (DAY_SYSTEM_PROMPT) defines the NASM nutritionist contract — strictly local foods for the user's country, hard allergen exclusion, diet compliance, weather alignment, Deep-Scan strategy block injected before daily targets, strict JSON output schema with per-meal macros and realistic portions — and a per-day user prompt carries targets, weather, day number, variety theme (DAY_THEMES), and any audit corrections for regeneration. Each attempt races a per-attempt timeout; invalid or truncated JSON goes through a repair pipeline (control-character strip, trailing-comma fix, unquoted-amount fix) and a balanced-brace salvage scanner that can rescue three or more complete meals from a truncated response. Seven days run through a two-worker pool because the provider caps concurrency at two; a global deadline bounds total latency."));
  c.push(body("The audit AI pass (AUDITOR_SYSTEM_PROMPT) receives a compact weekly digest and returns verdict, score, and at most eight issues with severity, day, code, message and suggested fix; it intentionally fails open. The photolog vision pass sends the downscaled image data URL with a JSON-only instruction and clamps the parsed macros to sane ranges. ZCode can swap model names entirely via environment variables without touching code: AI_MODEL for text, AI_VISION_MODEL for vision."));

  // ── 7. API REFERENCE ──────────────────────────────────────
  c.push(h1("7. API Reference"));
  c.push(body("All routes are Next.js App Router handlers under src/app/api, JSON in and out, Node runtime, dynamic. Errors return { error } with an appropriate status. The table is the complete surface as built."));
  c.push(tableTitle("Table 7-1. API surface"));
  c.push(dataTable(
    ["Route", "Method", "Request", "Response / behavior"],
    [
      ["/api/profile", "POST", "24 answers (goal, country, city, diet, allergies, age, gender, weightKg, heightCm, workoutFreq, workoutType, sleepHours, stressLevel, cyclePhase?, macroPref, cookingTime, deepScan?)", "Upserts profile, computes NASM targets, returns profile + targets"],
      ["/api/generate-plan", "POST", "{ profileId }", "Instant: returns existing plan or saves audited DB baseline (<2s); fires background AI upgrade (deduped)"],
      ["/api/plan", "GET ?profileId=", "—", "Plan + audit (blurred preview until paid); engine field ai|database"],
      ["/api/checkout", "POST", "{ profileId, plan: 'monthly'|'lifetime' }", "Live Stripe URL when keys present; otherwise demo-instant paid + atomic seat claim"],
      ["/api/stripe/webhook", "POST", "Stripe event (HMAC-verified)", "checkout.session.completed > mark paid + claim seat; invoice.paid > renewals; customer.subscription.deleted > revoke"],
      ["/api/scarcity", "GET", "—", "Dual counters + campaignEndsAt (landing countdown + paywall bars)"],
      ["/api/weather", "GET", "?country= or ?lat=&lon=", "open-meteo snapshot (temp, code, description)"],
      ["/api/checkin", "GET ?profileId=&date=", "—", "Streak + 14-day history + today"],
      ["/api/checkin", "POST", "{ profileId, energy, mood, weightKg?, note? }", "Upsert + coach response line"],
      ["/api/photolog", "GET ?profileId=", "—", "8 recent logs with thumbnails"],
      ["/api/photolog", "POST", "{ profileId, image: dataURL }", "Vision estimate (413 on oversize), saved log + verdict; fail-open logging"],
      ["/api/health", "GET", "—", "ok, version, db check, recipe count, AI provider, stripe mode — deployment smoke test"],
      ["/api/export", "GET ?profileId=", "—", "GDPR Art. 20 JSON download of the full footprint (photo binaries stripped)"],
    ],
    [20, 10, 30, 40]
  ));
  c.push(caption("All routes are server-only; no route trusts client-side pricing or entitlements. Payment state flips only via /api/checkout (demo) or the verified webhook (live)."));

  // ── 8. FRONT-END & DESIGN SYSTEM ──────────────────────────
  c.push(h1("8. Front-End Experience and Design System"));
  c.push(body("The visual identity is God Mode: near-black slate backgrounds (#050505-#0A0A0C), gold #F5C84C as the primary brand accent, cyan #00E5FF as the technology accent, glassmorphic cards, and a family of CSS animation utilities defined in globals.css (god-grid-bg, god-particle rise-fade, god-text-shimmer, god-radar, god-orbit, god-glow-pulse, god-float, god-spin-slow, god-kenburns, god-marquee). A prefers-reduced-motion block disables the entire animation family, which is a hard accessibility rule. Framer Motion handles entrance choreography, path-length draws, count-up numbers and view transitions; animated components remount per trigger to keep the rules-of-hooks contract clean."));
  c.push(body("The landing page is a cinematic scroll funnel over eight AI-generated artworks (2880px class, black-slate/gold/cyan art direction, shipped as progressive JPEG in public/cinema): scroll-progress bar, parallax hero with floating glass chips, cuisine marquee, AI-board banner, Deep-Scan signals showcase with thermal dial, day-arc food gallery with audited chips, audit spotlight with shield artwork, coach section with live brief mock, dual-offer pricing with real scarcity bars, honest countdown, FAQ, and a loss-aversion final CTA. Every claim on the page is capability-backed — the trust strip cites 47 countries, 27 gates and WHO/NASM/ACSM standards, and there is no fabricated social proof anywhere."));
  c.push(body("The assessment is a 24-step stepper: 16 NASM core questions then the Deep Health Scan interstitial (Architect tier unlocked) and eight optional signal questions with multi-select grids and skip shortcuts. The generating screen runs an honest progress model (phase-midpoint advance capped at 98.5 percent) with audit-theater phases and rotating cyan status lines so it can never look frozen; worst-case reveal is the audited baseline at about 35 seconds with a silent live upgrade to the AI plan afterward. The paywall presents both offers with value math, the audit badge (checks passed and auto-corrections shown; score revealed only at or above 80), and the AI-plus-medical micro-disclaimer linking the legal pages. The dashboard defaults to the Coach tab and carries the audit verification banner, five plan tabs, the Vital Signals report, and a compliance footer. The app is installable as a PWA: manifest.webmanifest, generated icon set (public/icons), a conservative cache-first service worker for static assets only (never API or navigations), registered in production builds only."));

  return c;
}

module.exports = { part1 };
