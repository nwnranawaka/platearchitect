'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING — God Mode hero · pricing anchor · scarcity teaser
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { HERO_IMAGE } from '@/lib/food-images';
import type { ScarcityInfo } from '@/lib/types';
import {
  Sparkles, Globe2, CloudSun, Dumbbell, Flame, Brain, ArrowRight, Star, Check, ShieldCheck, Zap,
} from 'lucide-react';

interface Props {
  onStart: () => void;
  onResume?: () => void;
  hasPaidSession: boolean;
}

const FEATURES = [
  { icon: Globe2, title: 'Strictly Local Foods', desc: 'Your plan is built from dishes, produce and market staples actually available in your country — Japanese clients get donburi, not quinoa bowls.' },
  { icon: CloudSun, title: 'Live Weather Sync', desc: 'We fetch the real forecast for your city. 34°C days deliver ceviche and smoothies; 4°C days deliver tagines and stews.' },
  { icon: Dumbbell, title: 'NASM-Certified Math', desc: 'Mifflin-St Jeor BMR, activity scaling and protein floors — the same standards personal trainers charge $80/hour for.' },
  { icon: Brain, title: 'Hormone & Sleep Aware', desc: 'Cycle-phase syncing, sleep-debt protein protection and stress-aware meal timing. No generic template can do this.' },
];

export default function Landing({ onStart, onResume, hasPaidSession }: Props) {
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);

  useEffect(() => {
    fetch('/api/scarcity').then((r) => r.json()).then(setScarcity).catch(() => {});
  }, []);

  return (
    <div className="god-root min-h-screen">
      {/* ── NAV ── */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#f5c84c] to-[#a8842a] flex items-center justify-center font-display font-black text-black text-lg shadow-[0_0_25px_rgba(212,175,55,0.4)]">A</div>
            <span className="font-display font-bold tracking-tight">AI Diet <span className="god-text-gold">Architect</span></span>
          </div>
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
          <img src={HERO_IMAGE} alt="" aria-hidden className="w-full h-full object-cover opacity-[0.16]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/60 via-[#050507]/85 to-[#050507]" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 sm:pt-28 sm:pb-24 text-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c84c]/30 bg-[#f5c84c]/8 px-4 py-1.5 text-xs text-[#f5c84c] font-medium tracking-wide god-glow-pulse">
              <Sparkles className="h-3.5 w-3.5" />
              Founding members only · 80% off for life
            </div>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] mt-6">
            Your body is unique.<br />
            Your diet plan<br className="sm:hidden" /> should be <span className="god-text-gold">too.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 text-white/55 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Answer <span className="text-white font-semibold">15 questions</span> and our AI — built on
            NASM nutrition standards — architects a <span className="god-text-cyan font-semibold">7-day meal plan</span> from
            foods actually sold in your country, synced to your live local weather, training load, sleep and cycle.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button onClick={onStart} className="god-btn-gold h-14 px-10 rounded-2xl text-base font-bold">
              Build My Plan — Take the 15-Question Assessment <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <div className="text-xs text-white/40">Takes ~3 minutes · 28-day plan ready instantly</div>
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
                {' '}of {scarcity.totalSpots} · then ${scarcity.listPrice}/mo
              </span>
            </motion.div>
          )}

          {/* social proof */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
            className="mt-10 flex items-center justify-center gap-6 text-xs text-white/35">
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-[#f5c84c] text-[#f5c84c]" /> 4.9/5 from beta</span>
            <span className="hidden sm:inline">·</span>
            <span><b className="text-white/70">23,400+</b> plans generated</span>
            <span className="hidden sm:inline">·</span>
            <span>46 countries</span>
          </motion.div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center mb-12">
          <div className="text-[11px] uppercase tracking-[0.25em] text-[#00e5ff]/70 font-bold mb-3">Not another PDF template</div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">A nutritionist in your pocket — <span className="god-text-gold">for the price of a coffee</span></h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, delay: i * 0.08 }}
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

      {/* ── HOW IT WORKS ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="god-panel rounded-3xl p-8 sm:p-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-center mb-10">
            Engineered in <span className="god-text-cyan">3 steps</span>
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { n: '01', t: 'The 15-Question Assessment', d: 'Goal, country, weather, diet, allergies, training, sleep, stress, cycle, macros, cooking time. Every answer sharpens the output.' },
              { n: '02', t: 'AI Architects Your Plan', d: 'Our engine computes your BMR → TDEE → goal calories, then writes 7 days of meals from your local cuisine within ±5% of targets.' },
              { n: '03', t: 'Unlock Your Dashboard', d: 'Swipeable daily meal cards, macro tracker, weather picks, full recipes. Your plan, your kitchen, your results.' },
            ].map((s) => (
              <div key={s.n} className="text-center sm:text-left">
                <div className="font-display text-5xl font-black text-transparent" style={{ WebkitTextStroke: '1.5px rgba(212,175,55,0.5)' }}>{s.n}</div>
                <h3 className="font-semibold mt-3 mb-2">{s.t}</h3>
                <p className="text-white/45 text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 items-center">
          <div>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#f5c84c]/80 font-bold mb-3">Founder pricing</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              No free tier. No fluff.<br /><span className="god-text-gold">Results have a price.</span>
            </h2>
            <p className="text-white/50 text-sm leading-relaxed mb-6 max-w-md">
              We deliberately have no free plan — every founding member gets the full AI engine,
              weather sync and global recipe database. First 500 members lock in 80% off for life.
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                'Personalized 7-day meal plan, regenerated monthly',
                'Live weather-based food suggestions, daily',
                'Macro tracker with NASM target bands',
                'Full recipes for local dishes — ingredients in your units',
                'Hormone-phase & sleep-aware adjustments',
              ].map((x) => (
                <li key={x} className="flex items-start gap-2.5 text-white/65">
                  <Check className="h-4 w-4 text-[#f5c84c] mt-0.5 shrink-0" /> {x}
                </li>
              ))}
            </ul>
          </div>

          <div className="god-panel god-panel-gold rounded-3xl p-8 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
            <div className="flex items-baseline gap-3">
              <span className="font-display text-6xl font-black god-text-gold">$5</span>
              <span className="text-white/40">/month</span>
              <span className="ml-auto text-white/30 line-through text-xl">$25</span>
            </div>
            <div className="mt-2 text-xs text-[#7df3ff] font-semibold tracking-wide">
              80% FOUNDER DISCOUNT · LOCKED FOR LIFE
            </div>
            {scarcity && (
              <div className="mt-5">
                <div className="flex justify-between text-[11px] text-white/45 mb-1.5">
                  <span>Founding spots claimed</span>
                  <span className="text-[#f5c84c] font-bold">{scarcity.claimed} / {scarcity.totalSpots}</span>
                </div>
                <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#a8842a] via-[#f5c84c] to-[#00e5ff]"
                    style={{ width: `${(scarcity.claimed / scarcity.totalSpots) * 100}%` }} />
                </div>
                <div className="mt-3 text-xs text-white/45">
                  Only <b className="text-white">{scarcity.spotsLeft} spots left</b> at ${scarcity.founderPrice}/mo — price increases to ${scarcity.listPrice}/mo after 500 users.
                </div>
              </div>
            )}
            <Button onClick={onStart} className="god-btn-gold w-full h-13 rounded-2xl font-bold mt-6 h-12">
              Claim My Spot — Start Assessment
            </Button>
            <div className="mt-4 flex items-center justify-center gap-3 text-[11px] text-white/35">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00e5ff]" /> Secure Stripe Checkout
              <Zap className="h-3.5 w-3.5 text-[#00e5ff] ml-2" /> Apple Pay / Google Pay
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-24">
        <h2 className="font-display text-2xl font-bold text-center mb-8">Questions, answered</h2>
        {[
          ['Why is it paid-only?', 'Free plans are generic. Our engine runs live weather APIs, a global recipe database and NASM-standard math for every user. Charging $5 keeps the product ad-free and laser-focused on your results.'],
          ['Will it use foods I actually know?', 'Yes — that is the core promise. The AI is instructed to use dishes, produce and market staples from your country and city, with local names included.'],
          ['How does weather syncing work?', 'When your plan generates (and every day after), we fetch your city forecast. Hot → cooling, hydrating meals. Cold → warming, hearty dishes within the same macros.'],
          ['Can I cancel anytime?', 'Absolutely. Cancel in one tap, keep access until the end of your billing period.'],
        ].map(([q, a]) => (
          <div key={q} className="god-panel rounded-2xl p-5 mb-3">
            <div className="font-semibold text-sm mb-1.5">{q}</div>
            <p className="text-white/45 text-sm leading-relaxed">{a}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-white/5 py-10 text-center text-xs text-white/25">
        AI Diet Architect © 2026 · NASM-standard nutrition engine · Not medical advice
      </footer>
    </div>
  );
}
