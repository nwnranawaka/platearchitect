'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING — 12-BLOCK CONVERSION SEQUENCE (2026-11 launch upgrade).
//  1  ATF command center (CinemaHero — new H1/CTA/proof image)
//  2  Live authority ticker (real counters only)
//  3  Agitation & contrast matrix (western apps vs local plates)
//  4  4-step mechanism (scan → audit → adversarial AI → climate)
//  5  Smart Plate builder & bilingual NLU demo (interactive)
//  6  "Never-stuck" swap & undo engine
//  7  Climate sync & heat-day protocol
//  8  Clinical honesty — pace bands
//  9  Value stack + pricing matrix (LandingPricing)
//  10 30-day 100% Metabolic Clarity guarantee
//  11 Neuro-FAQ (5 expandable cards)
//  12 Sticky mobile conversion bar (StickyMobileCta)
// Every claim maps to a built capability — no fabricated counters.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import LandingPricing from './LandingPricing';
import LaunchPopup from './LaunchPopup';
import StickyMobileCta from './StickyMobileCta';
import { ScrollProgress, CinemaHero } from './cinema/CinemaHero';
import { SignalsShowcase, FoodGallery, CoachSection, FinalCta } from './cinema/CinemaSections';
import { CINEMA } from '@/lib/cinema-images';
import type { ScarcityInfo } from '@/lib/types';
import { MONTHLY, formatUsd } from '@/lib/pricing';
import { AUDIT_GATE_COUNT, RECIPE_COUNT, SL_RECIPE_COUNT, COUNTRY_COUNT } from '@/lib/audit-meta';
import {
  Brain, Check, ChevronDown, Dumbbell, FileCheck2,
  Globe2, LineChart, ScanSearch, ShieldCheck, X, RefreshCcw, HeartPulse,
  Timer, TrendingUp, Zap, CalendarCheck2, Activity, CloudSun, UtensilsCrossed,
  Repeat, Scale, Lock, Infinity as InfinityIcon,
} from 'lucide-react';
import FounderBrand from './FounderBrand';
import HowItWorksVideo from './HowItWorksVideo';
import LandingPlateDemo from './LandingPlateDemo';

interface Props {
  onStart: () => void;
  onResume?: () => void;
  hasPaidSession: boolean;
}

const PAINS = [
  { icon: X, t: 'Blind to your plate', d: 'Western apps have never heard of kenda, pol roti or ambul thiyal. You either stop eating your culture — or stop using the app.' },
  { icon: X, t: 'All carbs treated as sugar', d: 'A bowl of red rice and a can of soda land as the same number. Glycemic reality says otherwise — your results say otherwise too.' },
  { icon: X, t: 'Ignores heat & humidity', d: 'A 33°C Colombo day changes your water, electrolytes and meal format. Template plans never notice the weather at all.' },
  { icon: X, t: 'Nobody checks the math', d: 'App-generated plans ship with wrong totals, unsafe deficits and hidden allergens. No one verifies anything before you eat it.' },
];

const PILLARS = [
  { icon: Brain, t: 'The Architect', d: 'A NASM-standard AI nutrition coach that computes your BMR → TDEE → goal macros, then designs every day from foods actually sold in your city.' },
  { icon: ScanSearch, t: 'The Auditor', d: `A second, independent AI — an adversarial nutrition auditor — checks every day against ${AUDIT_GATE_COUNT} safety and accuracy gates before the plan is released.` },
  { icon: RefreshCcw, t: 'The Adapter', d: 'Live weather sync, sleep & stress awareness, cycle-phase nutrition, Deep-Scan signal fusion — and your plan is engineered to evolve as your body does.' },
];

const STEPS = [
  { n: '01', t: 'Tell us how you actually eat', d: 'A free 2-minute quiz — your goal, your city, the dishes you love and the ones you hate. No calorie counting, no food scales, no gym schedule required. In Sinhala or English.' },
  { n: '02', t: 'We fix your plate, not your willpower', d: 'The engine resizes your usual rice, curries and snacks to your body\u2019s exact numbers — same food, right portions. You never count a single calorie yourself.' },
  { n: '03', t: 'A strict AI auditor double-checks everything', d: `Every plan must survive ${AUDIT_GATE_COUNT} safety gates — calorie floors, protein minimums, allergen scans, diet rules — then a second adversarial AI tries to REJECT it. PCOS, reflux, recovery weeks: the plan bends around your body. Nothing unsafe reaches you.` },
  { n: '04', t: 'It adapts to your real life', d: 'Live weather, your energy dips, your stressful weeks — the plan adjusts automatically, so one bad Tuesday never becomes a failed diet. Hot day? Your water target rises before you feel thirsty.' },
];

const FEATURES = [
  { icon: Globe2, title: 'Strictly local foods', desc: `Dishes, produce and market staples actually sold in your country — ${SL_RECIPE_COUNT} Sri Lankan classics and heirloom dishes, ${RECIPE_COUNT} dishes across ${COUNTRY_COUNT} markets.` },
  { icon: Activity, title: 'Deep Health Scan', desc: 'Energy dips, mood, thermal constitution, digestion, exposure load, conditions, recovery windows, cravings — 8 signals most nutritionists never ask, fused into your plan.' },
  { icon: Dumbbell, title: 'NASM-grade math', desc: 'Mifflin-St Jeor BMR, evidence-based activity scaling, protein floors and safe-deficit ceilings — the standards certified nutrition professionals build on.' },
  { icon: HeartPulse, title: 'Condition-aware nutrition', desc: 'PCOS goes low-GI. Cholesterol goes soluble-fiber. Recovery weeks hold maintenance calories — a deficit is the last thing a healing body needs.' },
  { icon: FileCheck2, title: 'Verified, not vibed', desc: 'Every plan ships with its audit report: checks passed, score, and every correction applied. Radical transparency, on by default.' },
  { icon: LineChart, title: 'Built to adapt', desc: 'As your stats and tracked records evolve, your plan is re-architected — monthly check-ins keep targets honest and progress compounding.' },
];

const COMPARISON: [string, string, string, string][] = [
  ['', 'Plate Architect', 'Generic western apps', 'Human dietitian'],
  ['Knows your rice & curry — not just salads', 'yes', 'no', 'partially'],
  ['No starving — your normal meals, right portions', 'yes', 'no', 'yes'],
  ['Works without a gym or meal-prep Sundays', 'yes', 'no', 'no'],
  ['Independent audit before delivery', 'yes', 'no', 'sometimes'],
  ['WHO / NASM / ACSM standards', 'yes', 'partial', 'yes'],
  ['Cost after 1 year', '$119.88', '$60–130', 'Varies — billed per visit'],
  ['Ready in', '~2 minutes', 'instant', '2–6 weeks wait'],
];

/** ── BLOCK 2 · live authority ticker — REAL counters only ── */
function AuthorityTicker() {
  const items = [
    { v: String(RECIPE_COUNT), l: 'clinical recipes in the engine' },
    { v: String(SL_RECIPE_COUNT), l: 'authentic Sri Lankan dishes' },
    { v: String(AUDIT_GATE_COUNT), l: 'deterministic safety gates' },
    { v: '8', l: 'vital signals scanned' },
    { v: String(COUNTRY_COUNT), l: 'markets · 90+ cuisines' },
    { v: '±8%', l: 'calorie-band accuracy, enforced' },
  ];
  return (
    <div className="border-y border-[#C8F169]/10 bg-black/40 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
        {items.map((it) => (
          <div key={it.l} className="min-w-0">
            <div className="font-display text-xl sm:text-2xl font-black god-text-gold tabular-nums">{it.v}</div>
            <div className="text-[10px] uppercase tracking-widest text-white/40 mt-0.5 leading-tight">{it.l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** ── BLOCK 5 · Smart Plate builder & bilingual NLU ── */
function SmartPlateShowcase() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}
          className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
          <img src="/cinema/smart-plate-nlu.jpg" alt="A Sri Lankan plate — kurakkan string hoppers, pol sambol, tempered kadala and boiled eggs — scanned with nutrition overlays"
            className="w-full aspect-[4/3] object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/85 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-5 right-5">
            <div className="text-[10px] uppercase tracking-[0.25em] text-[#8FE8B0] font-bold mb-1">Build Plate · bilingual</div>
            <div className="text-sm text-white/75 leading-snug">34 calibrated Sri Lankan components — macros per 100 g, provenance-tiered.</div>
          </div>
        </motion.div>
        <div>
          <motion.div
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">Your kitchen, quantified</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Type your home-cooked plate — <span className="god-text-gold">in Sinhala or English</span>
            </h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base leading-relaxed">
              The Smart Plate builder speaks both languages. Search 34 core Sri Lankan components in Sinhala or English,
              portion them with household units — a serving spoon (හැඳිය) ≈ 90 g of cooked rice — and the server computes
              the plate against your exact targets. Lock what you love, adjust the rest.
            </p>
          </motion.div>
          <div className="grid sm:grid-cols-2 gap-3 mt-7">
            {[
              { icon: UtensilsCrossed, t: '“What’s Cooking at Home?”', d: 'Type last night’s dinner in Sinhala or English — the deterministic parser maps it to calibrated components. No photo needed.' },
              { icon: Scale, t: 'Household units, not lab scales', d: 'Spoon, ladle, piece, cup — each calibrated to grams. Weighing food is optional, not a lifestyle.' },
              { icon: Repeat, t: 'Swap it into your plan', d: 'Built plates replace any planned meal and pass the same full-week audit before they land.' },
              { icon: CloudSun, t: 'Provenance-tiered data', d: 'SL Food Composition Database and USDA-sourced values, honestly tiered — estimates are never labeled “verified”.' },
            ].map((f, i) => (
              <motion.div key={f.t}
                initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay: i * 0.06 }}
                className="god-panel rounded-2xl p-4 flex gap-3 items-start hover:border-[#C8F169]/30 transition-colors">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#C8F169]/20 to-transparent border border-[#C8F169]/25 flex items-center justify-center shrink-0">
                  <f.icon className="h-4 w-4 text-[#C8F169]" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{f.t}</div>
                  <div className="text-xs text-white/40 leading-relaxed mt-0.5">{f.d}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** ── BLOCK 6 · the never-stuck swap & undo engine ── */
function SwapEngineSection() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
      <div className="god-panel rounded-3xl p-6 sm:p-10">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}>
              <div className="text-[11px] uppercase tracking-[0.25em] text-[#8FE8B0]/70 font-bold mb-3">Never stuck with a meal you hate</div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                One-tap swap. <span className="god-text-cyan">Fail-closed re-audit.</span> Instant undo.
              </h2>
              <p className="mt-4 text-white/50 text-sm sm:text-base leading-relaxed">
                Don’t like tonight’s dinner? Swap it — but the engine refuses to hand you a random recipe. Every swap is
                checked against the hard slot rules (a sambol can’t become dinner), your allergens and your diet, then the
                <b className="text-white/70"> entire week is re-audited</b> through all {AUDIT_GATE_COUNT} gates before the change lands.
                If anything breaks, the swap is rejected — and one tap of <b className="text-white/70">Undo</b> restores the previous plan from revision history.
              </p>
            </motion.div>
            <div className="space-y-3 mt-6">
              {[
                { t: 'Role-locked candidates', d: 'Swap options are drawn only from the same meal slot and role — breakfast swaps for breakfast.' },
                { t: 'Favorites rank first', d: 'Dishes you loved in the assessment are flagged LOVED and surface at the top of every swap sheet.' },
                { t: 'Full-week re-audit', d: 'Portions rescale, then the whole week re-runs the gate set. A violating swap fails closed with a human-readable reason.' },
              ].map((row) => (
                <motion.div key={row.t}
                  initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5 }}
                  className="rounded-2xl border border-white/10 bg-black/30 p-4 flex gap-3">
                  <Check className="h-5 w-5 shrink-0 mt-0.5 text-[#C8F169]" />
                  <div>
                    <div className="font-semibold text-sm">{row.t}</div>
                    <div className="text-white/45 text-xs mt-0.5 leading-relaxed">{row.d}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay: 0.1 }}
            className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
            <img src="/cinema/meal-swap-ui.jpg" alt="The one-tap meal swap dialog showing audited Sri Lankan alternatives" className="w-full aspect-[16/10] object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/80 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between">
              <span className="text-[11px] text-white/70 font-semibold">Swap sheet — audited alternatives only</span>
              <span className="rounded-full border border-[#8FE8B0]/40 bg-black/55 backdrop-blur-sm px-3 py-1 text-[10px] font-bold text-[#C9F5DB] uppercase tracking-wider">fail-closed</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/** ── BLOCK 7 · climate sync & heat-day protocol ── */
function HeatProtocolSection() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}
          className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)] order-2 lg:order-1">
          <img src="/cinema/heat-protocol-thambili.jpg" alt="A king coconut with lime and sea salt — the natural electrolyte protocol for 31°C+ days" className="w-full aspect-[16/10] object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/85 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between">
            <span className="text-[11px] text-white/70 font-semibold">Heat-day protocol — king coconut, lime & salt</span>
            <span className="rounded-full border border-[#C8F169]/40 bg-black/55 backdrop-blur-sm px-3 py-1 text-[10px] font-bold text-[#C8F169]">≥ 31°C</span>
          </div>
        </motion.div>
        <div className="order-1 lg:order-2">
          <motion.div
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">Built for the tropics, not for Instagram</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              When Colombo hits 33°C,<br /><span className="god-text-gold">your plan drinks first.</span>
            </h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base leading-relaxed">
              Your water target starts at the NASM 35 ml/kg baseline — then climbs with the live forecast. At 29°C the engine adds
              <b className="text-white/70"> +0.4 L</b>; 31°C → +0.7 L; 33°C → <b className="text-white/70">+1.0 L</b>; 35°C+ → <b className="text-white/70">+1.5 L</b>.
              Meals tilt cooling (kurakkan, mallums, curd, king coconut), the midday plate goes light, and the coach card shows a
              heat-day protocol with natural electrolytes — the way this island has always done it.
            </p>
          </motion.div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-6 text-center">
            {[
              { t: '29°C', v: '+0.4 L' }, { t: '31°C', v: '+0.7 L' }, { t: '33°C', v: '+1.0 L' }, { t: '35°C+', v: '+1.5 L' },
            ].map((s, i) => (
              <motion.div key={s.t}
                initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.06 }}
                className="rounded-2xl border border-white/10 bg-black/30 py-3">
                <div className="text-[10px] uppercase tracking-widest text-white/40">{s.t}</div>
                <div className="font-display font-black text-[#C8F169] text-lg">{s.v}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** ── BLOCK 8 · clinical honesty — pace bands ── */
function HonestySection() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
      <div className="god-panel rounded-3xl p-8 sm:p-12">
        <div className="text-center mb-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#8FE8B0]/70 font-bold mb-3">The honesty module</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              We would rather keep you <span className="god-text-cyan">slow and honest</span> than fast and lying
            </h2>
          </motion.div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {[
            { icon: TrendingUp, t: 'NASM-safe pace band', d: 'Progress is tracked against 0.25–1.0% of body weight per week — the evidence-based fat-loss band. Below it: steady. Inside: on track.' },
            { icon: Activity, t: 'Faster is flagged, not celebrated', d: 'Losing faster than 1%/wk earns a “FASTER THAN RECOMMENDED” warning — rapid loss strips muscle, not fat. The app protects your lean mass.' },
            { icon: CalendarCheck2, t: '7,700 kcal ≈ 1 kg — stated plainly', d: 'Trends back-compute pace from real check-ins. With fewer than two weigh-ins, the math says so instead of inventing a trend line.' },
          ].map((f, i) => (
            <motion.div key={f.t}
              initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay: i * 0.08 }}
              className="rounded-3xl border border-white/10 bg-black/30 p-6 text-left">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#8FE8B0]/20 to-transparent border border-[#8FE8B0]/25 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-[#8FE8B0]" />
              </div>
              <h3 className="font-semibold text-base mb-1.5">{f.t}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{f.d}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** ── BLOCK 10 · 30-day 100% Metabolic Clarity guarantee ── */
function GuaranteeSection() {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
      <motion.div
        initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}
        className="god-panel god-panel-gold rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
        <div className="mx-auto h-16 w-16 rounded-full bg-[#C8F169]/12 border border-[#C8F169]/40 flex items-center justify-center mb-5">
          <ShieldCheck className="h-8 w-8 text-[#C8F169]" />
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight">
          The 30-day <span className="god-text-gold">100% Metabolic Clarity</span> guarantee
        </h2>
        <p className="mt-4 text-white/55 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          Run the engine for a full month. If your plan doesn’t give you the clearest picture of your own metabolism
          you’ve ever had — tell us within 30 days of your first payment and we refund every cent. One email, one tap,
          no retention maze, no “please reconsider” flow. You keep your audit reports either way.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/40">
          <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-[#8FE8B0]" /> Stripe-secured payments</span>
          <span className="flex items-center gap-1.5"><InfinityIcon className="h-3.5 w-3.5 text-[#8FE8B0]" /> Cancel subscriptions in one tap</span>
          <span className="flex items-center gap-1.5"><Timer className="h-3.5 w-3.5 text-[#8FE8B0]" /> 30 days, full refund</span>
        </div>
      </motion.div>
    </section>
  );
}

const FAQS: [string, string][] = [
  ['Will it actually know my local foods?', `Yes — that is the core promise. The engine carries ${SL_RECIPE_COUNT} Sri Lankan dishes (kenda, kiribath, kottu, Jaffna kool, mallums, sambols, heirloom rice plates) and ${RECIPE_COUNT} dishes total across ${COUNTRY_COUNT} markets. If it cannot be found in your market, it does not belong in your plan — that rule is written into the generator itself.`],
  ['Do I have to weigh every gram of food?', 'No. Portioning uses household units calibrated to grams — a serving spoon (හැඳිය) ≈ 90 g of cooked rice, a curry ladle ≈ 90 g including gravy. If you own a kitchen scale, gram steppers are there for you; if you don’t, your hands already know the units.'],
  ['Who sees my health data?', 'Your assessment answers and Deep Scan signals live in your own account, encrypted in transit and at rest by Cloudflare’s infrastructure. We never sell data, never run ads, and you can export or delete everything yourself — the export is a real, self-serve download, not an email request. Vulnerable-profile answers (pregnancy, minors, kidney conditions) even force the engine into safer maintenance-only math.'],
  ['Can I cancel or get a refund?', 'Cancel any subscription in one tap — no retention flows, access continues to the end of the paid period. And every plan carries the 30-day 100% Metabolic Clarity guarantee: not clear on your own metabolism after a month, email us within 30 days of your first payment for a full refund. Refunds revoke access — we don’t do “keep the account” half-measures.'],
  ['Is this medical advice?', 'No. Plate Architect provides general nutrition and wellness information generated by AI and checked by a deterministic audit engine. It is not medical advice, diagnosis or treatment, and it does not replace your doctor or registered dietitian — especially if you are pregnant, managing a medical condition or taking medication. Profiles flagged as vulnerable are routed to conservative maintenance-only targets automatically.'],
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay },
});

/** Honest urgency: a real deadline from the server (campaign window). */
function useCountdown(endsAt?: string): { d: string; h: string; m: string; s: string; live: boolean } {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const t0 = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, [endsAt]);
  if (!endsAt || now === null) return { d: '–', h: '––', m: '––', s: '––', live: false };
  const diff = Math.max(0, new Date(endsAt).getTime() - now);
  const dd = Math.floor(diff / 86_400_000);
  const hh = Math.floor((diff % 86_400_000) / 3_600_000);
  const mm = Math.floor((diff % 3_600_000) / 60_000);
  const ss = Math.floor((diff % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { d: String(dd), h: pad(hh), m: pad(mm), s: pad(ss), live: diff > 0 };
}

function CountdownBar({ scarcity }: { scarcity: ScarcityInfo | null }) {
  const c = useCountdown(scarcity?.campaignEndsAt);
  if (!scarcity?.campaignEndsAt) return null;
    // 2026-09-22: hide the bar entirely once the founder window has
    // passed - a zeroed timer over live CTAs reads as broken/dishonest.
    if (!c.live) return null;
  return (
    <div className="border-b border-[#C8F169]/15 bg-gradient-to-r from-[#C8F169]/[0.07] via-[#C8F169]/[0.12] to-[#8FE8B0]/[0.07]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5 text-[#C8F169] font-semibold">
          <Timer className="h-3.5 w-3.5" /> Founder window closes in
        </span>
        <span className="flex items-center gap-1 font-display font-bold tabular-nums text-white" suppressHydrationWarning>
          <TimeCell v={c.d} l="d" /><TimeCell v={c.h} l="h" /><TimeCell v={c.m} l="m" /><TimeCell v={c.s} l="s" />
        </span>
        <span className="text-white/45">
          {scarcity.claimed}/{scarcity.totalSpots} monthly seats taken · {scarcity.lifetimeSpotsLeft} lifetime left
        </span>
      </div>
    </div>
  );
}

function TimeCell({ v, l }: { v: string; l: string }) {
  return (
    <span className="inline-flex items-baseline gap-0.5">
      <span className="rounded-md bg-black/50 border border-white/10 px-1.5 py-0.5 min-w-[26px] text-center text-[13px]">{v}</span>
      <span className="text-[9px] text-white/40">{l}</span>
    </span>
  );
}

/** "Continue with" — social sign-in row; renders only configured providers. */
function SocialRow({ className }: { className?: string }) {
  const [providers, setProviders] = useState<{ id: string; label: string }[]>([]);
  useEffect(() => {
    fetch('/api/auth/providers').then((r) => r.json()).then((j) => { if (Array.isArray(j?.providers)) setProviders(j.providers); }).catch(() => {});
  }, []);
  if (!providers.length) return null;
  return (
    <div className={`items-center gap-1.5 ${className ?? ''}`} aria-label="Continue with a social account">
      <span className="text-[10px] uppercase tracking-widest text-white/30 mr-0.5 hidden lg:inline">Continue with</span>
      {providers.map((p) => (
        <a key={p.id} href={`/api/auth/start?provider=${p.id}`}
          aria-label={`Continue with ${p.label}`}
          title={`Continue with ${p.label}`}
          className="h-9 w-9 rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/10 hover:border-white/25 transition-colors flex items-center justify-center text-sm font-bold">
          {p.id === 'google' ? 'G' : 'f'}
        </a>
      ))}
    </div>
  );
}

export default function Landing({ onStart, onResume, hasPaidSession }: Props) {
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);

  useEffect(() => {
    fetch('/api/scarcity').then((r) => r.json()).then(setScarcity).catch(() => {});
  }, []);

  return (
    <div className="god-root min-h-[100dvh]">
      <ScrollProgress />
      {/* ── ANNOUNCEMENT — honest countdown from the server deadline ── */}
      <CountdownBar scarcity={scarcity} />

      {/* ── NAV ── */}
      <header className="god-safe-top sticky top-0 z-30 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FounderBrand variant="dark" />
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-white/50">
            <a href="#how" className="inline-flex min-h-[28px] items-center hover:text-white transition-colors">How it works</a>
            <a href="#audit" className="inline-flex min-h-[28px] items-center hover:text-white transition-colors">The Audit</a>
            <a href="#pricing" className="inline-flex min-h-[28px] items-center hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="inline-flex min-h-[28px] items-center hover:text-white transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            {hasPaidSession && onResume && (
              <Button onClick={onResume} size="sm" className="god-btn-ghost rounded-lg h-11 sm:h-9">Open Dashboard</Button>
            )}
            <a href="/?login=1" className="sm:hidden inline-flex items-center min-h-[36px] px-2 text-xs font-semibold text-white/70 hover:text-white transition-colors">Log in</a>
            <SocialRow className="hidden sm:flex" />
            <Button onClick={onStart} size="sm" className="god-btn-gold rounded-lg h-11 sm:h-9 font-semibold">
              <span className="sm:hidden">Start</span><span className="hidden sm:inline">Start Assessment</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ══ BLOCK 1 · ATF COMMAND CENTER ══ */}
      <CinemaHero onStart={onStart} scarcity={scarcity} />

      {/* ══ BLOCK 2 · LIVE AUTHORITY TICKER (real counters) ══ */}
      <AuthorityTicker />

      {/* ══ BLOCK 3 · AGITATION & CONTRAST ══ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-red-400/70 font-bold mb-3">The uncomfortable truth</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Your diet didn’t fail you — <span className="text-red-400/90">the app was blind</span></h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Generic plans were never designed for your body, your city, your cuisine or your climate — and never check their own work.
            </p>
          </motion.div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 mb-14">
          {PAINS.map((p, i) => (
            <motion.div key={p.t} {...fadeUp(i * 0.08)}
              className="god-panel rounded-3xl p-6 sm:p-7 text-left border-red-500/10">
              <div className="h-11 w-11 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
                <p.icon className="h-5 w-5 text-red-400" />
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{p.t}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{p.d}</p>
            </motion.div>
          ))}
        </div>
        <motion.div {...fadeUp()} className="god-panel rounded-3xl overflow-hidden max-w-4xl mx-auto">
          <div className="grid grid-cols-4 text-xs sm:text-sm">
            {COMPARISON[0].map((h, i) => (
              <div key={i} className={`px-3 sm:px-4 py-4 font-semibold border-b border-white/10 ${i === 1 ? 'bg-[#C8F169]/8 text-[#C8F169]' : 'text-white/40'}`}>{h}</div>
            ))}
            {COMPARISON.slice(1).map((row, ri) => (
              <div key={ri} className="contents">
                {row.map((cell, ci) => (
                  <div key={ci} className={`px-3 sm:px-4 py-3.5 border-b border-white/5 flex items-center gap-1.5 ${ci === 0 ? 'text-white/55' : ci === 1 ? 'text-white font-medium bg-[#C8F169]/5' : 'text-white/35'}`}>
                    {cell === 'yes' && ci > 0 ? <Check className="h-3.5 w-3.5 text-[#C8F169] shrink-0" /> :
                     cell === 'no' && ci > 0 ? <X className="h-3.5 w-3.5 text-red-400/60 shrink-0" /> :
                     cell === 'partially' && ci > 0 ? <span className="text-white/50 text-[11px]">partial</span> :
                     ci === 0 ? <span className="flex items-center gap-1.5">{cell}</span> : cell}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
        <p className="mt-4 text-center text-[11px] text-white/30">
          A registered dietitian remains the gold standard for medical nutrition therapy. Dietitian pricing and availability vary by provider; multi-week waitlists are common.
        </p>
      </section>

      {/* ══ BLOCK 4 · 4-STEP MECHANISM ══ */}
      <section id="how" className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12">
        <div className="god-panel rounded-3xl p-8 sm:p-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-center mb-10">
            Engineered in <span className="god-text-cyan">4 steps</span>
          </h2>
          <div className="grid sm:grid-cols-2 gap-8">
            {STEPS.map((s) => (
              <div key={s.n} className="text-left flex gap-4">
                <div className="font-display text-5xl font-black text-transparent shrink-0" style={{ WebkitTextStroke: '1.5px rgba(169,217,74,0.5)' }}>{s.n}</div>
                <div>
                  <h3 className="font-semibold mb-2">{s.t}</h3>
                  <p className="text-white/45 text-sm leading-relaxed">{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── THE 8 SIGNALS — cinematic showcase ── */}
      <SignalsShowcase />

      {/* ── FEATURES ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="text-center mb-12">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#8FE8B0]/70 font-bold mb-3">Not another PDF template</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">A nutritionist in your pocket — <span className="god-text-gold">that checks its own work</span></h2>
          </motion.div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fadeUp(i * 0.06)}
              className="god-panel rounded-3xl p-6 sm:p-7 text-left">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#C8F169]/20 to-transparent border border-[#C8F169]/25 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-[#C8F169]" />
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{f.title}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── AUDIT SPOTLIGHT — the trust anchor ── */}
      <section id="audit" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <motion.div {...fadeUp()} className="god-panel god-panel-gold rounded-3xl p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/8 px-4 py-1.5 text-xs text-[#C9F5DB] font-semibold mb-5">
                <ScanSearch className="h-3.5 w-3.5" /> The AI Audit Engine — our unfair advantage
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                Other apps <span className="text-white/40 italic">generate</span>.<br />Ours <span className="god-text-gold">testifies</span>.
              </h2>
              <p className="mt-5 text-white/50 text-sm leading-relaxed">
                Every plan passes a {AUDIT_GATE_COUNT}-gate deterministic audit executed in code — energy bands, safe calorie floors, protein
                safety windows, allergen synonyms, diet compliance, macro math — then an independent adversarial AI reviewer
                checks the week for nutritional logic and feasibility. Findings are corrected or the day is rebuilt from our
                verified recipe database. You receive the audit report with your plan.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
                {['Safe calorie floors', 'Allergen synonym scan', 'Macro math proof', 'Diet compliance', 'Keto carb cap', 'Protein safety window', 'Cooking-time fit', 'Adversarial AI review'].map((chip) => (
                  <span key={chip} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white/55">{chip}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="relative rounded-3xl overflow-hidden border border-white/10 mb-4">
                <img src={CINEMA.audit} alt="The AI Audit Engine — every plan verified before delivery" className="w-full aspect-[16/7] object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#C8F169]" />
                  <span className="text-xs font-semibold text-white/80">Verified before it ever reaches your screen</span>
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { t: 'Deterministic audit', d: `${AUDIT_GATE_COUNT} checks in pure code — instant, unbiased, impossible to charm.`, c: '#C8F169' },
                  { t: 'Adversarial AI review', d: 'A second AI with a dietitian-style checklist tries to reject your plan. If it finds real issues, they get fixed — before delivery.', c: '#8FE8B0' },
                  { t: 'Auto-repair & rebuild', d: 'Off-target days are rescaled to your exact macros; violating days are regenerated or replaced from the verified recipe DB.', c: '#C8F169' },
                  { t: 'Transparent report', d: 'Checks passed, score, corrections applied — visible on your plan, not buried in fine print.', c: '#8FE8B0' },
                ].map((row) => (
                  <div key={row.t} className="rounded-2xl border border-white/10 bg-black/30 p-4 flex gap-3">
                    <Check className="h-5 w-5 shrink-0 mt-0.5" style={{ color: row.c }} />
                    <div>
                      <div className="font-semibold text-sm">{row.t}</div>
                      <div className="text-white/45 text-xs mt-0.5 leading-relaxed">{row.d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── FOOD GALLERY — one day, engineered ── */}
      <FoodGallery />

      {/* ══ BLOCK 5 · SMART PLATE BUILDER & BILINGUAL NLU + INTERACTIVE DEMO ══ */}
      <SmartPlateShowcase />
      <LandingPlateDemo />

      {/* ══ BLOCK 6 · NEVER-STUCK SWAP & UNDO ══ */}
      <SwapEngineSection />

      {/* ══ BLOCK 7 · CLIMATE SYNC & HEAT-DAY PROTOCOL ══ */}
      <HeatProtocolSection />

      {/* ══ BLOCK 8 · CLINICAL HONESTY — PACE BANDS ══ */}
      <HonestySection />

      {/* ── THE DAILY COACH ── */}
      <CoachSection />

      {/* ── FUTURE PACING ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-10">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">Picture day 30</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">This is what <span className="god-text-gold">architected</span> feels like</h2>
          </motion.div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {[
            { icon: Zap, t: '3 pm, and you are still sharp', d: 'The afternoon wall was a blood-sugar artifact. Your protein-anchored breakfast and structured lunch flattened it — no willpower spent, no coffee IV required.' },
            { icon: TrendingUp, t: 'Your plan moved when you did', d: 'Your targets re-architect around your tracked progress — every change is computed, audited and explained. You are never stuck with a plan that stopped being yours.' },
            { icon: CalendarCheck2, t: 'Proof in your hands', d: `Every week ships with its audit report: ${AUDIT_GATE_COUNT} checks, the corrections that were made, the score. You can show your doctor exactly what you are eating and why.` },
          ].map((f, i) => (
            <motion.div key={f.t} {...fadeUp(i * 0.08)} className="god-panel rounded-3xl p-6 sm:p-7 text-left">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#C8F169]/20 to-transparent border border-[#C8F169]/25 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-[#C8F169]" />
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{f.t}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{f.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── product video ── */}
      <HowItWorksVideo />

      {/* ══ BLOCK 9 · VALUE STACK + PRICING MATRIX ══ */}
      <LandingPricing scarcity={scarcity} onStart={onStart} />

      {/* ══ BLOCK 10 · 30-DAY GUARANTEE ══ */}
      <GuaranteeSection />

      {/* ══ BLOCK 11 · NEURO-FAQ (5 expandable cards) ══ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-center mb-8">Questions, answered honestly</h2>
        {FAQS.map(([q, a], i) => (
          <motion.details key={q} {...fadeUp(i * 0.04)}
            className="god-panel rounded-2xl mb-3 group transition-colors">
            <summary className="font-semibold text-sm cursor-pointer list-none p-5 flex items-start gap-2 [&::-webkit-details-marker]:hidden">
              <ChevronDown className="h-4 w-4 text-[#C8F169] mt-0.5 shrink-0 transition-transform group-open:rotate-180" />
              <span className="flex-1">{q}</span>
            </summary>
            <p className="text-white/45 text-sm leading-relaxed px-5 pb-5 pl-11">{a}</p>
          </motion.details>
        ))}
      </section>

      {/* ── FINAL CTA — cinematic close ── */}
      <FinalCta
        onStart={onStart}
        footer={
          <>
            {scarcity && (
              <div className="mt-5 text-xs text-white/40">
                {scarcity.spotsLeft} monthly founding seats · {scarcity.lifetimeSpotsLeft} lifetime seats remaining
              </div>
            )}
            <p className="mt-3 text-[11px] text-white/30 max-w-md mx-auto">
              When the founder window closes, the {MONTHLY.discountPct}% discount goes first and the price returns to {formatUsd(MONTHLY.list)}/mo.
              Your assessment stays free either way — but your price will have changed.
            </p>
          </>
        }
      />

      {/* ── FOOTER — compliance layer (extra bottom padding clears the mobile sticky bar) ── */}
      <footer className="border-t border-white/5 py-12 pb-28 sm:pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex items-center justify-center gap-2.5 mb-5">
            <FounderBrand variant="dark" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/40 mb-6">
            <a href="/privacy" className="hover:text-white transition-colors inline-block py-3.5">Privacy Policy</a>
            <a href="/terms" className="hover:text-white transition-colors inline-block py-3.5">Terms of Service</a>
            <a href="/disclaimer" className="hover:text-white transition-colors inline-block py-3.5">Medical & AI Disclaimer</a>
          </div>
          <p className="text-[11px] text-white/30 leading-relaxed max-w-2xl mx-auto">
            All meal plans are <b className="text-white/50">AI-generated</b> and verified for accuracy by our automated AI Audit Engine.
            This product provides general nutrition information only and is <b className="text-white/50">not medical advice</b>, diagnosis
            or treatment. Consult a qualified healthcare professional before changing your diet, especially if you are pregnant,
            managing a medical condition or taking medication.
          </p>
          <div className="mt-5 text-xs text-white/25">Plate Architect · Architected with WHO, NASM & ACSM standards</div>
          <div className="mt-2 text-xs text-white/40">© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
          <div className="mt-1 text-xs text-white/35">Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
        </div>
      </footer>

      {/* ══ BLOCK 12 · STICKY MOBILE CONVERSION BAR ══ */}
      <StickyMobileCta onStart={onStart} />

      <LaunchPopup region="global" ctaHref="/?login=1" />
    </div>
  );
}
