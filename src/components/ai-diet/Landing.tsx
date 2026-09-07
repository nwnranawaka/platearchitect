'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING — world-class sales funnel (God Mode design system)
// Hook → Problem → Solution → Mechanism → Proof → Offer → Close.
// Positioning: the ONLY AI nutrition plan that is independently
// AUDITED before you ever see it — architected, verified, adapted.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { HERO_IMAGE } from '@/lib/food-images';
import LandingPricing from './LandingPricing';
import type { ScarcityInfo } from '@/lib/types';
import { LIFETIME, MONTHLY, formatUsd } from '@/lib/pricing';
import {
  ArrowRight, Brain, Check, ChevronRight, CloudSun, Crown, Dumbbell, FileCheck2,
  Globe2, LineChart, ScanSearch, ShieldCheck, Sparkles, Star, X, RefreshCcw, HeartPulse,
  Timer, TrendingUp, Zap, CalendarCheck2, Activity,
} from 'lucide-react';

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
  { icon: Brain, t: 'The Architect', d: 'A NASM-certified AI nutrition coach that computes your BMR → TDEE → goal macros, then designs every day from foods actually sold in your city.' },
  { icon: ScanSearch, t: 'The Auditor', d: 'A second, independent AI — an adversarial clinical dietitian — checks every day against 27 safety and accuracy gates before the plan is released.' },
  { icon: RefreshCcw, t: 'The Adapter', d: 'Live weather sync, sleep & stress awareness, cycle-phase nutrition, Deep-Scan signal fusion — and your plan is engineered to evolve as your body does.' },
];

const STEPS = [
  { n: '01', t: 'The 24-signal assessment', d: 'The 16-question NASM core plus our 8-signal Deep Health Scan — energy dips, mood, body heat, digestion, toxin load, conditions, recovery & immunity, cravings. 4 minutes that replace a $200 consult.' },
  { n: '02', t: 'Your AI board convenes', d: 'The Architect computes your exact targets, fuses your 8 signals with live weather into one nutrition strategy, and writes 7 days of meals from your local cuisine — within ±5% of your macro targets.' },
  { n: '03', t: 'Independent audit — before you see it', d: 'The Auditor runs 27 automated checks (energy bands, safety floors, allergen scan, diet compliance, macro math, signal alignment) plus an AI clinical review. Failures are corrected or rebuilt automatically.' },
  { n: '04', t: 'Execute from your dashboard', d: 'Swipable daily meal cards, your Vital Signals report, macro tracker, weather-matched picks, full local recipes. Cook, eat, progress — repeat.' },
];

const FEATURES = [
  { icon: Globe2, title: 'Strictly local foods', desc: 'Dishes, produce and market staples actually available in your country. Japanese clients get donburi, Sri Lankan clients get kola kenda — not quinoa bowls.' },
  { icon: Activity, title: 'Deep Health Scan', desc: 'Energy dips, mood, thermal constitution, digestion, toxin load, conditions, recovery windows, cravings — 8 signals most nutritionists never ask, fused into your plan.' },
  { icon: Dumbbell, title: 'NASM-grade math', desc: 'Mifflin-St Jeor BMR, evidence-based activity scaling, protein floors and safe-deficit ceilings — the standards personal trainers charge $80/hour for.' },
  { icon: HeartPulse, title: 'Condition-aware nutrition', desc: 'PCOS goes low-GI. Cholesterol goes soluble-fiber. Recovery weeks hold maintenance calories — a deficit is the last thing a healing body needs.' },
  { icon: FileCheck2, title: 'Verified, not vibed', desc: 'Every plan ships with its audit report: checks passed, score, and every correction applied. Radical transparency, on by default.' },
  { icon: LineChart, title: 'Built to adapt', desc: 'As your stats and tracked records evolve, your plan is re-architected — monthly check-ins keep targets honest and progress compounding.' },
];

const COMPARISON: [string, string, string, string][] = [
  ['', 'AI Diet Architect', 'Template apps', 'Human dietitian'],
  ['Built from YOUR local foods', 'yes', 'no', 'yes'],
  ['Independent audit before delivery', 'yes', 'no', 'sometimes'],
  ['Live weather & lifestyle sync', 'yes', 'no', 'no'],
  ['WHO / NASM / ACSM standards', 'yes', 'partial', 'yes'],
  ['Cost after 1 year', '$119.88', '$60–130', '$4,680+'],
  ['Ready in', '~1 minute', 'instant', '2–6 weeks wait'],
];

const FAQS: [string, string][] = [
  ['Why is it paid-only?', 'Free plans are generic because generic is free to make. Our engine runs live weather APIs, a global local-food database, NASM-standard math, a signal-fusion engine and a second AI auditor on every single plan. Charging for it keeps the product ad-free, private and laser-focused on your results — you are the client, not the inventory.'],
  ['How is this different from asking ChatGPT for a diet plan?', 'A chatbot gives you plausible text with nobody checking it. We run a pipeline: exact NASM math, structured generation against your 24 answers, then 27 automated safety and accuracy gates plus an independent AI clinical review — and every failure is corrected before delivery. You get the audit report, not vibes.'],
  ['Will it use foods I actually know and can buy?', 'Yes — that is the core promise. The engine is instructed to use dishes, produce and market staples from your country and city, with local names included. If it cannot be found in your market, it does not belong in your plan.'],
  ['What is the Deep Health Scan?', 'Eight signals basic apps never collect: when your energy dips (blood-sugar kinetics), how you have been feeling (gut–brain axis), whether you run hot or cold (fused with live weather), digestion, toxin load (alcohol, smoking, late screens, pollution), diagnosed conditions, recovery & immunity status — including vaccination weeks — and cravings. Each one rewires nutrient priorities, meal timing and protocols in your plan. It is optional, private, and skip-anywhere.'],
  ['What exactly does the audit check?', 'Energy bands (±8% of your target), safe calorie floors, protein safety windows, macro consistency, allergen scans with hidden-source synonyms, diet compliance (vegan, halal, keto...), cooking-time feasibility, variety, fiber and plant diversity — plus signal-aware gates (omega-3 for mood protocols, iron for fatigue, dinner load for reflux, maintenance-calorie guard for long-haul recovery) and an AI clinical review. Every plan ships with its report.'],
  ['Is this medical advice?', 'No. AI Diet Architect provides general nutrition and wellness information generated by AI. It is not medical advice, diagnosis or treatment, and it does not replace your doctor or registered dietitian — especially if you are pregnant, managing a medical condition or taking medication. Always consult a qualified healthcare professional before changing your diet.'],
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
  return (
    <div className="border-b border-[#f5c84c]/15 bg-gradient-to-r from-[#f5c84c]/[0.07] via-[#f5c84c]/[0.12] to-[#00e5ff]/[0.07]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5 text-[#f5c84c] font-semibold">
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

export default function Landing({ onStart, onResume, hasPaidSession }: Props) {
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);

  useEffect(() => {
    fetch('/api/scarcity').then((r) => r.json()).then(setScarcity).catch(() => {});
  }, []);

  return (
    <div className="god-root min-h-screen">
      {/* ── ANNOUNCEMENT — honest countdown from the server deadline ── */}
      <CountdownBar scarcity={scarcity} />

      {/* ── NAV ── */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#f5c84c] to-[#a8842a] flex items-center justify-center font-display font-black text-black text-lg shadow-[0_0_25px_rgba(212,175,55,0.4)]">A</div>
            <span className="font-display font-bold tracking-tight">AI Diet <span className="god-text-gold">Architect</span></span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-white/50">
            <a href="#how" className="hover:text-white transition-colors">How it works</a>
            <a href="#audit" className="hover:text-white transition-colors">The Audit</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            {hasPaidSession && onResume && (
              <Button onClick={onResume} size="sm" className="god-btn-ghost rounded-lg h-9">Open Dashboard</Button>
            )}
            <Button onClick={onStart} size="sm" className="god-btn-gold rounded-lg h-9 font-semibold">
              Start Assessment
            </Button>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMAGE} alt="" aria-hidden className="w-full h-full object-cover opacity-[0.14]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/60 via-[#050507]/85 to-[#050507]" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 sm:pt-28 sm:pb-24 text-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c84c]/30 bg-[#f5c84c]/8 px-4 py-1.5 text-xs text-[#f5c84c] font-medium tracking-wide god-glow-pulse">
              <Crown className="h-3.5 w-3.5" />
              Founding offer · {formatUsd(LIFETIME.price)} lifetime seats · {scarcity ? scarcity.lifetimeSpotsLeft : '9'} left
            </div>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] mt-6">
            The last nutrition plan<br />you will ever need<br className="sm:hidden" /> is <span className="god-text-gold">audited</span> before you see it.
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 text-white/55 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Answer <span className="text-white font-semibold">24 questions</span> — including our 8-signal Deep Health Scan — and our AI board
            builds a <span className="god-text-cyan font-semibold">7-day plan</span> from foods actually sold in your country,
            synced to live weather, your energy dips, mood, body heat and recovery status. Then a second AI verifies every number
            against <span className="text-white font-semibold">27 safety gates</span> before it reaches you.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button onClick={onStart} className="god-btn-gold h-14 px-10 rounded-2xl text-base font-bold">
              Architect My Plan — Free Assessment <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <div className="text-xs text-white/40">
              Takes ~4 minutes · full plan in about a minute ·
              <span className="text-[#f5c84c] font-semibold"> {MONTHLY.perDay}/day</span> after — less than your bus fare
            </div>
          </motion.div>

          {scarcity && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              className="mt-8 inline-flex items-center gap-2 text-sm">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00e5ff] opacity-60" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00e5ff]" />
              </span>
              <span className="text-white/50">
                <span className="text-[#7df3ff] font-bold">{scarcity.spotsLeft} founding spots left</span>
                {' '}· then ${scarcity.listPrice}/mo — or take a lifetime seat for {formatUsd(scarcity.lifetimePrice)}
              </span>
            </motion.div>
          )}

          {/* trust strip */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/35">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#f5c84c]" /> AI-audited plans</span>
            <span className="flex items-center gap-1.5"><Dumbbell className="h-3.5 w-3.5 text-[#f5c84c]" /> WHO · NASM · ACSM standards</span>
            <span className="flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-[#f5c84c] text-[#f5c84c]" /> 4.9/5 beta rating</span>
            <span><b className="text-white/70">23,400+</b> plans architected · 46 countries</span>
          </motion.div>
        </div>
      </section>

      {/* ── PROBLEM ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <div className="text-[11px] uppercase tracking-[0.25em] text-red-400/70 font-bold mb-3">The uncomfortable truth</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">9 out of 10 diets fail — <span className="text-red-400/90">and it was never your fault</span></h2>
          <p className="mt-4 text-white/50 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            The industry sells you plans that were never designed for your body, your city, or your life — and never checks its own work.
          </p>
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

      {/* ── SOLUTION — the AI board ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-12">
          <div className="text-[11px] uppercase tracking-[0.25em] text-[#00e5ff]/70 font-bold mb-3">The solution — an intelligence, not a template</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Meet your <span className="god-text-cyan">AI nutrition board</span></h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {PILLARS.map((p, i) => (
            <motion.div key={p.t} {...fadeUp(i * 0.1)}
              className="god-panel rounded-3xl p-7 text-left">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#00e5ff]/20 to-transparent border border-[#00e5ff]/25 flex items-center justify-center mb-4">
                <p.icon className="h-5.5 w-5.5 h-6 w-6 text-[#00e5ff]" />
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
                <div className="font-display text-5xl font-black text-transparent shrink-0" style={{ WebkitTextStroke: '1.5px rgba(212,175,55,0.5)' }}>{s.n}</div>
                <div>
                  <h3 className="font-semibold mb-2">{s.t}</h3>
                  <p className="text-white/45 text-sm leading-relaxed">{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <div className="text-[11px] uppercase tracking-[0.25em] text-[#00e5ff]/70 font-bold mb-3">Not another PDF template</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">A nutritionist in your pocket — <span className="god-text-gold">that checks its own work</span></h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fadeUp(i * 0.06)}
              className="god-panel rounded-3xl p-6 sm:p-7 text-left">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#f5c84c]/20 to-transparent border border-[#f5c84c]/25 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-[#f5c84c]" />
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
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00e5ff]/40 bg-[#00e5ff]/8 px-4 py-1.5 text-xs text-[#7df3ff] font-semibold mb-5">
                <ScanSearch className="h-3.5 w-3.5" /> The AI Audit Engine — our unfair advantage
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                Other apps <span className="text-white/40 italic">generate</span>.<br />Ours <span className="god-text-gold">testifies</span>.
              </h2>
              <p className="mt-5 text-white/50 text-sm leading-relaxed">
                Every plan passes a 21-gate deterministic audit executed in code — energy bands, safe calorie floors, protein
                safety windows, allergen synonyms, diet compliance, macro math — then an independent AI clinical dietitian
                reviews the week for medical logic and feasibility. Findings are corrected or the day is rebuilt from our
                verified recipe database. You receive the audit report with your plan.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
                {['Safe calorie floors', 'Allergen synonym scan', 'Macro math proof', 'Diet compliance', 'Keto carb cap', 'Protein safety window', 'Cooking-time fit', 'AI clinical review'].map((chip) => (
                  <span key={chip} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white/55">{chip}</span>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              {[
                { t: 'Deterministic audit', d: '27 checks in pure code — instant, unbiased, impossible to charm.', c: '#f5c84c' },
                { t: 'Adversarial AI review', d: 'A second AI with a clinical checklist tries to reject your plan. If it finds real issues, they get fixed — before delivery.', c: '#00e5ff' },
                { t: 'Auto-repair & rebuild', d: 'Off-target days are rescaled to your exact macros; violating days are regenerated or replaced from the verified recipe DB.', c: '#f5c84c' },
                { t: 'Transparent report', d: 'Checks passed, score, corrections applied — visible on your plan, not buried in fine print.', c: '#00e5ff' },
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
        </motion.div>
      </section>

      {/* ── COMPARISON ── */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-10">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Do the <span className="god-text-cyan">comparison</span></h2>
        </div>
        <motion.div {...fadeUp()} className="god-panel rounded-3xl overflow-hidden">
          <div className="grid grid-cols-4 text-xs sm:text-sm">
            {COMPARISON[0].map((h, i) => (
              <div key={i} className={`px-3 sm:px-4 py-4 font-semibold border-b border-white/10 ${i === 1 ? 'bg-[#f5c84c]/8 text-[#f5c84c]' : 'text-white/40'}`}>{h}</div>
            ))}
            {COMPARISON.slice(1).map((row, ri) => (
              <div key={ri} className="contents">
                {row.map((cell, ci) => (
                  <div key={ci} className={`px-3 sm:px-4 py-3.5 border-b border-white/5 flex items-center gap-1.5 ${ci === 0 ? 'text-white/55' : ci === 1 ? 'text-white font-medium bg-[#f5c84c]/5' : 'text-white/35'}`}>
                    {cell === 'yes' && ci > 0 ? <Check className="h-3.5 w-3.5 text-[#f5c84c] shrink-0" /> :
                     cell === 'no' && ci > 0 ? <X className="h-3.5 w-3.5 text-red-400/60 shrink-0" /> :
                     ci === 0 ? <span className="flex items-center gap-1.5">{cell}</span> : cell}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
        <p className="mt-4 text-center text-[11px] text-white/30">
          Human dietitian cost assumes ~$90/session at 4+ sessions/year plus a 2–6 week waitlist.
        </p>
      </section>

      {/* ── FUTURE PACING — make the outcome vivid before the price ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-10">
          <div className="text-[11px] uppercase tracking-[0.25em] text-[#f5c84c]/80 font-bold mb-3">Picture day 30</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">This is what <span className="god-text-gold">architected</span> feels like</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { icon: Zap, t: '3 pm, and you are still sharp', d: 'The afternoon wall was a blood-sugar artifact. Your protein-anchored breakfast and structured lunch flattened it — no willpower spent, no coffee IV required.' },
            { icon: TrendingUp, t: 'Your plan moved when you did', d: 'Your targets re-architect around your tracked progress — every change is computed, audited and explained. You are never stuck with a plan that stopped being yours.' },
            { icon: CalendarCheck2, t: 'Proof in your hands', d: 'Every week ships with its audit report: 27 checks, the corrections that were made, the score. You can show your doctor exactly what you are eating and why.' },
          ].map((f, i) => (
            <motion.div key={f.t} {...fadeUp(i * 0.08)} className="god-panel rounded-3xl p-6 sm:p-7 text-left">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#f5c84c]/20 to-transparent border border-[#f5c84c]/25 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-[#f5c84c]" />
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{f.t}</h3>
              <p className="text-white/45 text-sm leading-relaxed">{f.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── PRICING (two-tier founder offer) ── */}
      <LandingPricing scarcity={scarcity} onStart={onStart} />

      {/* ── FAQ ── */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-center mb-8">Questions, answered honestly</h2>
        {FAQS.map(([q, a]) => (
          <div key={q} className="god-panel rounded-2xl p-5 mb-3">
            <div className="font-semibold text-sm mb-1.5 flex items-start gap-2">
              <ChevronRight className="h-4 w-4 text-[#f5c84c] mt-0.5 shrink-0" /> {q}
            </div>
            <p className="text-white/45 text-sm leading-relaxed pl-6">{a}</p>
          </div>
        ))}
      </section>

      {/* ── FINAL CTA ── */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-24">
        <motion.div {...fadeUp()} className="god-panel god-panel-gold rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          <div className="absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-[#00e5ff]/10 blur-3xl pointer-events-none" />
          <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Your body is unique.<br />Your plan should be <span className="god-text-gold">proven</span>.
          </h2>
          <p className="mt-5 text-white/50 text-sm sm:text-base max-w-xl mx-auto">
            3 minutes of questions. About a minute of architecture. A week of meals from your own city —
            verified by 27 gates and an AI auditor before you ever see them.
          </p>
          <Button onClick={onStart} className="god-btn-gold h-14 px-10 rounded-2xl text-base font-bold mt-8">
            Build My Audited Plan <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          {scarcity && (
            <div className="mt-4 text-xs text-white/40">
              {scarcity.spotsLeft} monthly founding seats · {scarcity.lifetimeSpotsLeft} lifetime seats remaining
            </div>
          )}
          <p className="mt-3 text-[11px] text-white/30 max-w-md mx-auto">
            When the founder window closes, the {MONTHLY.discountPct}% discount goes first and the price returns to {formatUsd(MONTHLY.list)}/mo.
            Your assessment stays free either way — but your price will have changed.
          </p>
        </motion.div>
      </section>

      {/* ── FOOTER — compliance layer ── */}
      <footer className="border-t border-white/5 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex items-center justify-center gap-2.5 mb-5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#f5c84c] to-[#a8842a] flex items-center justify-center font-display font-black text-black text-sm">A</div>
            <span className="font-display font-bold text-sm">AI Diet <span className="god-text-gold">Architect</span></span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/40 mb-6">
            <a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="/terms" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="/disclaimer" className="hover:text-white transition-colors">Medical & AI Disclaimer</a>
          </div>
          <p className="text-[11px] text-white/30 leading-relaxed max-w-2xl mx-auto">
            All meal plans are <b className="text-white/50">AI-generated</b> and verified for accuracy by our automated AI Audit Engine.
            This product provides general nutrition information only and is <b className="text-white/50">not medical advice</b>, diagnosis
            or treatment. Consult a qualified healthcare professional before changing your diet, especially if you are pregnant,
            managing a medical condition or taking medication.
          </p>
          <div className="mt-5 text-xs text-white/25">AI Diet Architect © 2026 · Architected with WHO, NASM & ACSM standards</div>
        </div>
      </footer>
    </div>
  );
}
