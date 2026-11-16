'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING — world-class cinematic sales funnel (God Mode design).
// Hook → Problem → Solution → Mechanism → Proof → Offer → Close.
// Positioning: the ONLY AI nutrition plan that is independently
// AUDITED before you ever see it — architected, verified, adapted,
// and coached daily. AI cinematography in every act of the story.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import LandingPricing from './LandingPricing';
import LaunchPopup from './LaunchPopup';
import { ScrollProgress, CinemaHero } from './cinema/CinemaHero';
import { SignalsShowcase, FoodGallery, CoachSection, FinalCta } from './cinema/CinemaSections';
import { CINEMA } from '@/lib/cinema-images';
import type { ScarcityInfo } from '@/lib/types';
import { MONTHLY, formatUsd } from '@/lib/pricing';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';
import {
  Brain, Check, ChevronRight, Dumbbell, FileCheck2,
  Globe2, LineChart, ScanSearch, ShieldCheck, X, RefreshCcw, HeartPulse,
  Timer, TrendingUp, Zap, CalendarCheck2, Activity,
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
  { icon: X, t: 'Generic templates', d: 'Copy-paste 1,800-calorie PDFs written for nobody, sold to everybody. Your metabolism, city, culture and schedule are invisible to them.' },
  { icon: X, t: 'Foods you can\'t buy', d: 'Plans full of quinoa, spirulina and imported "superfoods" your local market has never stocked — setting you up to quit by Thursday.' },
  { icon: X, t: 'Nobody checks the math', d: 'App-generated plans ship with wrong totals, unsafe deficits and hidden allergens. No one verifies anything before you eat it.' },
  { icon: X, t: 'Static plans, changing life', d: 'Your weight, weather, sleep and stress change weekly. Your plan was built once, in 2019, and never adapted again.' },
];

const PILLARS = [
  { icon: Brain, t: 'The Architect', d: 'A NASM-standard AI nutrition coach that computes your BMR → TDEE → goal macros, then designs every day from foods actually sold in your city.' },
  { icon: ScanSearch, t: 'The Auditor', d: 'A second, independent AI — an adversarial nutrition auditor — checks every day against the full safety and accuracy gate set before the plan is released.' },
  { icon: RefreshCcw, t: 'The Adapter', d: 'Live weather sync, sleep & stress awareness, cycle-phase nutrition, Deep-Scan signal fusion — and your plan is engineered to evolve as your body does.' },
];

const STEPS = [
  { n: '01', t: 'The 24-question assessment', d: 'The 16-question NASM core plus our 8-signal Deep Health Scan — energy dips, mood, body heat, digestion, exposure load, conditions, recovery & immunity, cravings. About 4 minutes, in Sinhala or English.' },
  { n: '02', t: 'Your AI board convenes', d: 'The Architect computes your exact targets, fuses your 8 signals with live weather into one nutrition strategy, and writes 7 days of meals from your local cuisine — within ±5% of your macro targets.' },
  { n: '03', t: 'Independent audit — before you see it', d: `The Auditor runs ${AUDIT_GATE_COUNT} automated checks (energy bands, safety floors, allergen scan, diet compliance, macro math, signal alignment) plus an adversarial AI review. Failures are corrected or rebuilt automatically.` },
  { n: '04', t: 'Execute with your coach', d: 'Swipable daily meal cards, your Vital Signals report, macro tracker, photo log, streaks and a daily coach brief. Cook, eat, check in, progress — repeat.' },
];

const FEATURES = [
  { icon: Globe2, title: 'Strictly local foods', desc: 'Dishes, produce and market staples actually available in your country. Japanese clients get donburi, Sri Lankan clients get kola kenda — not quinoa bowls.' },
  { icon: Activity, title: 'Deep Health Scan', desc: 'Energy dips, mood, thermal constitution, digestion, exposure load, conditions, recovery windows, cravings — 8 signals most nutritionists never ask, fused into your plan.' },
  { icon: Dumbbell, title: 'NASM-grade math', desc: 'Mifflin-St Jeor BMR, evidence-based activity scaling, protein floors and safe-deficit ceilings — the standards certified nutrition professionals build on.' },
  { icon: HeartPulse, title: 'Condition-aware nutrition', desc: 'PCOS goes low-GI. Cholesterol goes soluble-fiber. Recovery weeks hold maintenance calories — a deficit is the last thing a healing body needs.' },
  { icon: FileCheck2, title: 'Verified, not vibed', desc: 'Every plan ships with its audit report: checks passed, score, and every correction applied. Radical transparency, on by default.' },
  { icon: LineChart, title: 'Built to adapt', desc: 'As your stats and tracked records evolve, your plan is re-architected — monthly check-ins keep targets honest and progress compounding.' },
];

const COMPARISON: [string, string, string, string][] = [
  ['', 'Plate Architect', 'Template apps', 'Human dietitian'],
  ['Built from YOUR local foods', 'yes', 'no', 'yes'],
  ['Independent audit before delivery', 'yes', 'no', 'sometimes'],
  ['Live weather & lifestyle sync', 'yes', 'no', 'no'],
  ['Daily coaching & streaks', 'yes', 'partial', 'no'],
  ['WHO / NASM / ACSM standards', 'yes', 'partial', 'yes'],
  ['Cost after 1 year', '$119.88', '$60–130', 'Varies — billed per visit'],
  ['Ready in', '~1 minute', 'instant', '2–6 weeks wait'],
];

const FAQS: [string, string][] = [
  ['Why is it paid-only?', 'Free plans are generic because generic is free to make. Our engine runs live weather APIs, a global local-food database, NASM-standard math, a signal-fusion engine and a second AI auditor on every single plan. Charging for it keeps the product ad-free, private and laser-focused on your results — you are the client, not the inventory.'],
  ['How is this different from asking ChatGPT for a diet plan?', `A chatbot gives you plausible text with nobody checking it. We run a pipeline: exact NASM math, structured generation against your 24 answers, then ${AUDIT_GATE_COUNT} automated safety and accuracy gates plus an independent adversarial AI review — and every failure is corrected before delivery. You get the audit report, not vibes.`],
  ['Will it use foods I actually know and can buy?', 'Yes — that is the core promise. The engine is instructed to use dishes, produce and market staples from your country and city, with local names included. If it cannot be found in your market, it does not belong in your plan.'],
  ['What is the Deep Health Scan?', 'Eight signals basic apps never collect: when your energy dips (blood-sugar kinetics), how you have been feeling (gut–brain axis), whether you run hot or cold (fused with live weather), digestion, exposure load (alcohol, smoking, late screens, pollution), diagnosed conditions, recovery & immunity status — including vaccination weeks — and cravings. Each one rewires nutrient priorities, meal timing and protocols in your plan. It is optional, private, and skip-anywhere.'],
  ['What does the daily coach actually do?', 'Every day it gives you a three-line brief (streak, weather, signals), three concrete moves, a hydration tracker, and a 15-second check-in that keeps your streak alive. You can also snap your plate — the AI vision layer estimates the meal and the coach tells you how it fits your day. At your monthly review, your check-in history re-architects the plan.'],
  ['What exactly does the audit check?', `Energy bands (±8% of your target), safe calorie floors, protein safety windows, macro consistency, allergen scans with hidden-source synonyms, diet compliance (vegan, halal, keto...), cooking-time feasibility, variety, fiber and plant diversity — plus signal-aware gates (omega-3 for mood protocols, iron for fatigue, dinner load for reflux, maintenance-calorie guard for long-haul recovery) and an adversarial AI review. Every plan ships with its report.`],
  ['Is this medical advice?', 'No. Plate Architect provides general nutrition and wellness information generated by AI. It is not medical advice, diagnosis or treatment, and it does not replace your doctor or registered dietitian — especially if you are pregnant, managing a medical condition or taking medication. Always consult a qualified healthcare professional before changing your diet.'],
  ['Can I cancel anytime?', 'Absolutely — one tap, no retention flows. Monthly founders keep access until the end of the billing period, and both offers carry a 7-day money-back guarantee.'],
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay },
});

/** Honest urgency: a real deadline from the server (campaign start + 14 days). */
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
    // 2026-09-22: hide the bar entirely once the 14-day founder window has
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
            <SocialRow className="hidden sm:flex" />
            <Button onClick={onStart} size="sm" className="god-btn-gold rounded-lg h-11 sm:h-9 font-semibold">
              Start Assessment
            </Button>
          </div>
        </div>
      </header>

      {/* ── HERO — 2880px cinematic art, parallax, marquee ── */}
      <CinemaHero onStart={onStart} scarcity={scarcity} />

      {/* ── PROBLEM ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-red-400/70 font-bold mb-3">The uncomfortable truth</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Most diets fail — <span className="text-red-400/90">because they were never built for your life</span></h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              The industry sells you plans that were never designed for your body, your city, or your life — and never checks its own work.
            </p>
          </motion.div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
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
      </section>

      {/* ── SOLUTION — the AI board, with its cinematic portrait ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-12">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#8FE8B0]/70 font-bold mb-3">The solution — an intelligence, not a template</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Meet your <span className="god-text-cyan">AI nutrition board</span></h2>
          </motion.div>
        </div>
        <motion.div {...fadeUp()} className="relative rounded-[2rem] overflow-hidden border border-white/10 mb-6 shadow-[0_30px_90px_-25px_rgba(0,0,0,0.85)]">
          <img src={CINEMA.board} alt="Your AI nutrition board — architect, auditor, adapter" className="w-full aspect-[21/9] object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/92 via-[#07180F]/30 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6">
            <div className="text-[10px] uppercase tracking-[0.25em] text-[#8FE8B0] font-bold mb-1">Three intelligences, one plan</div>
            <div className="font-display font-bold text-xl sm:text-2xl">It doesn&apos;t write your plan. <span className="god-text-gold">It defends it.</span></div>
          </div>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-4">
          {PILLARS.map((p, i) => (
            <motion.div key={p.t} {...fadeUp(i * 0.1)}
              className="god-panel rounded-3xl p-7 text-left">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#8FE8B0]/20 to-transparent border border-[#8FE8B0]/25 flex items-center justify-center mb-4">
                <p.icon className="h-6 w-6 text-[#8FE8B0]" />
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{p.t}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{p.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

      {/* ── AUDIT SPOTLIGHT — the trust anchor, with the golden shield ── */}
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

      {/* ── COMPARISON ── */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-10">
          <motion.h2 {...fadeUp()} className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Do the <span className="god-text-cyan">comparison</span></motion.h2>
        </div>
        <motion.div {...fadeUp()} className="god-panel rounded-3xl overflow-hidden">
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

      {/* ── THE DAILY COACH — guidance & motivation showcase ── */}
      <CoachSection />

      {/* ── FUTURE PACING — make the outcome vivid before the price ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-10">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">Picture day 30</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">This is what <span className="god-text-gold">architected</span> feels like</h2>
          </motion.div>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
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

      {/* ── PRICING (two-tier founder offer) ── */}
      {/* ── V3: real recorded product video + visitor plate demo ── */}
      <HowItWorksVideo />
      <LandingPlateDemo />

      <LandingPricing scarcity={scarcity} onStart={onStart} />

      {/* ── FAQ ── */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-center mb-8">Questions, answered honestly</h2>
        {FAQS.map(([q, a]) => (
          <div key={q} className="god-panel rounded-2xl p-5 mb-3">
            <div className="font-semibold text-sm mb-1.5 flex items-start gap-2">
              <ChevronRight className="h-4 w-4 text-[#C8F169] mt-0.5 shrink-0" /> {q}
            </div>
            <p className="text-white/45 text-sm leading-relaxed pl-6">{a}</p>
          </div>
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

      {/* ── FOOTER — compliance layer ── */}
      <footer className="border-t border-white/5 py-12">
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
          <div className="mt-5 text-xs text-white/25">Plate Architect © 2026 · Architected with WHO, NASM & ACSM standards</div>
        </div>
      </footer>
      <LaunchPopup region="global" ctaHref="/?login=1" />
    </div>
  );
}
