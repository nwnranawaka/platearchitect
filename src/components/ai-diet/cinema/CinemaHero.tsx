'use client';

// ═══════════════════════════════════════════════════════════════
// HERO (Global /) — Real-food table hero, plain copy, zero tech
// jargon above the fold, Founder Year-End Special CTA.
// ═══════════════════════════════════════════════════════════════
import { motion, useScroll } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { LANDING_ASSETS, YEAR_END_OFFER } from '@/lib/year-end-offer';
import { AUDIT_GATE_COUNT, COUNTRY_COUNT, RECIPE_COUNT, SL_RECIPE_COUNT } from '@/lib/audit-meta';
import { ArrowRight, Globe2, ShieldCheck, UtensilsCrossed } from 'lucide-react';

interface Props {
  onStart: () => void;
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      style={{ scaleX: scrollYProgress }}
      className="fixed top-0 left-0 right-0 h-[3px] origin-left z-[60] bg-gradient-to-r from-[#C8F169] via-[#E8F8BD] to-[#8FE8B0] shadow-[0_0_12px_rgba(169,217,74,0.6)]"
      aria-hidden
    />
  );
}

export function CinemaHero({ onStart }: Props) {
  return (
    <section className="relative overflow-hidden">
      {/* ── real-food backdrop (A5 hero-global-diverse-table) ── */}
      <div className="absolute inset-0">
        <img
          src={LANDING_ASSETS.heroGlobal}
          alt="A warm wooden table shared with real Sri Lankan rice and curry, Mediterranean salmon, and Latin black-bean tacos"
          className="w-full h-full object-cover"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07180F]/85 via-[#07180F]/72 to-[#07180F]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_40%,rgba(7,24,15,0.78),rgba(7,24,15,0.35))]" />
      </div>

      {/* ── copy layer (zero tech jargon above the fold) ── */}
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/35 bg-black/55 backdrop-blur-sm px-4 py-1.5 text-xs text-[#C8F169] font-semibold tracking-wide">
          {YEAR_END_OFFER.campaignName} · Ends {YEAR_END_OFFER.deadlineLabelEn}
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight leading-[1.06] mt-6 [text-shadow:0_2px_36px_rgba(0,0,0,0.75)]">
          Don&apos;t change your food.<br />
          <span className="god-text-gold">Change your plate.</span>
        </h1>

        <p className="mt-5 text-white/80 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          A personal 7-day plan built around the food you already eat, with a {AUDIT_GATE_COUNT}-point safety check.
        </p>

        <div id="assessment-cta" className="mt-8 flex flex-col items-center justify-center gap-3">
          <Button
            onClick={onStart}
            className="god-btn-gold h-14 max-w-full px-8 sm:px-10 rounded-2xl text-base font-bold text-center whitespace-normal leading-snug"
          >
            Start free — 4 minutes <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          <div className="text-xs sm:text-sm text-white/60">
            Take the free quiz (24 questions, about 4 minutes) · Founder Annual Rs 14,900/yr (71% OFF)
          </div>
        </div>

        {/* ── A7 factual trust strip ── */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-center">
          {[
            { v: String(RECIPE_COUNT), l: 'dishes across cuisines' },
            { v: String(SL_RECIPE_COUNT), l: 'Sri Lankan dishes' },
            { v: `${COUNTRY_COUNT} markets`, l: '90+ cuisines' },
            { v: `${AUDIT_GATE_COUNT}-point`, l: 'safety check' },
          ].map((stat) => (
            <div key={stat.l} className="rounded-2xl border border-white/12 bg-black/50 backdrop-blur-sm px-3 py-3">
              <div className="font-display text-lg sm:text-xl font-black god-text-gold tabular-nums">{stat.v}</div>
              <div className="text-[11px] text-white/55 mt-0.5">{stat.l}</div>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/55">
          <span className="flex items-center gap-1.5"><UtensilsCrossed className="h-3.5 w-3.5 text-[#C8F169]" /> 1 serving spoon ≈ 90 g cooked rice</span>
          <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#C8F169]" /> WHO / NASM / ACSM standards</span>
          <span className="flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5 text-[#C8F169]" /> 8 vital signals scanned</span>
        </div>
      </div>
    </section>
  );
}
