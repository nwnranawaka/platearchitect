'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING PRICING — the two-tier founder offer
//  · $9.99/mo Founder Membership (locked for life, 500 spots)
//  · $299 one-time Lifetime Founding Architect (100 seats)
// Value math, scarcity bars, risk reversal, compliance microcopy.
// ═══════════════════════════════════════════════════════════════
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Check, Crown, Infinity as InfinityIcon, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import type { ScarcityInfo } from '@/lib/types';
import { LIFETIME, MONTHLY, formatUsd, monthlyCostOverYears } from '@/lib/pricing';
import { CINEMA } from '@/lib/cinema-images';

interface Props {
  scarcity: ScarcityInfo | null;
  onStart: () => void;
}

function ScarcityBar({ claimed, total, label }: { claimed: number; total: number; label: string }) {
  const pct = Math.min(96, Math.round((claimed / total) * 100));
  return (
    <div className="mt-4">
      <div className="flex justify-between text-[11px] text-white/45 mb-1.5">
        <span>{label}</span>
        <span className="text-[#C8F169] font-bold tabular-nums">{claimed} / {total}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-[#7CB23D] via-[#C8F169] to-[#8FE8B0]"
          style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function LandingPricing({ scarcity, onStart }: Props) {
  const y5 = monthlyCostOverYears(5);

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-3 sm:px-6 py-16 sm:py-24">
      <div className="text-center mb-12">
        <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">Founding member pricing</div>
        <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight">
          Two ways in. <span className="god-text-gold">Both are once-in-a-product lifetime.</span>
        </h2>
        <p className="mt-4 text-white/50 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          A registered dietitian charges <b className="text-white/80">$90–150 per hour</b>. We architected a system that
          out-audits one for less than your daily bus fare — and the founding prices below never exist again once the seats fill.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 max-w-5xl mx-auto items-stretch">
        {/* ── MONTHLY FOUNDER ── */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}
          className="god-panel rounded-3xl p-5 sm:p-7 sm:p-8 flex flex-col min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#C9F5DB] uppercase">
            <Zap className="h-4 w-4" /> Founder Membership
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-display text-5xl sm:text-6xl font-black god-text-cyan">{formatUsd(MONTHLY.founder)}</span>
            <span className="text-white/40">/month</span>
            <span className="ml-auto text-white/30 line-through text-xl">{formatUsd(MONTHLY.list)}</span>
          </div>
          <div className="mt-2 text-xs text-[#C9F5DB] font-semibold tracking-wide">
            {MONTHLY.discountPct}% OFF LOCKED FOR LIFE · CANCEL ANYTIME
          </div>

          <ul className="mt-6 space-y-2.5 text-sm flex-1">
            {[
              'Full 7-day AI-architected meal plan',
              '29-point accuracy & signal audit before you see it',
              'Live weather-synced daily food picks',
              'NASM/WHO-standard macro engine',
              'Full local recipes in your units',
            ].map((x) => (
              <li key={x} className="flex items-start gap-2.5 text-white/65">
                <Check className="h-4 w-4 text-[#8FE8B0] mt-0.5 shrink-0" /> {x}
              </li>
            ))}
          </ul>

          {scarcity && (
            <ScarcityBar claimed={scarcity.claimed} total={scarcity.totalSpots} label="Founding spots claimed" />
          )}

          <Button onClick={onStart} variant="outline"
            className="mt-6 w-full h-13 rounded-2xl font-bold h-12 border-[#8FE8B0]/40 text-[#C9F5DB] hover:bg-[#8FE8B0]/10 hover:text-white">
            Start With The Assessment
          </Button>
          <div className="mt-3 text-center text-[11px] text-white/35">
            {MONTHLY.perDay}/day — less than a bus fare, for a plan that used to cost $90/hour
          </div>
        </motion.div>

        {/* ── LIFETIME FOUNDER — hero offer ── */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay: 0.12 }}
          className="god-panel god-panel-gold rounded-3xl p-5 sm:p-7 sm:p-8 relative overflow-hidden flex flex-col min-w-0">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          {/* black-gold founding card art rising from the base */}
          <img src={CINEMA.founding} alt="" aria-hidden loading="lazy"
            className="absolute inset-x-0 bottom-0 h-44 w-full object-cover opacity-[0.18] pointer-events-none [mask-image:linear-gradient(to_top,black,transparent)]" />
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#C8F169]/10 blur-3xl pointer-events-none" />

          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#C8F169] uppercase">
            <Crown className="h-4 w-4" /> Lifetime Founding Architect
            <span className="ml-auto rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-2.5 py-0.5 text-[10px] normal-case tracking-wide">One-time offer</span>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-display text-5xl sm:text-6xl font-black god-text-gold">{formatUsd(LIFETIME.price)}</span>
            <span className="text-white/45 text-sm">once</span>
            <span className="ml-auto text-white/30 line-through text-xl">{formatUsd(LIFETIME.list)}</span>
          </div>
          <div className="mt-2 text-xs text-[#C8F169] font-semibold tracking-wide flex items-center gap-1.5">
            <InfinityIcon className="h-3.5 w-3.5" /> PAY ONCE · NEVER PAY AGAIN · EVERY FUTURE MODULE INCLUDED
          </div>

          <ul className="mt-6 space-y-2.5 text-sm flex-1">
            {[
              'Everything in Founder Membership — forever',
              'ALL future modules free: adaptive re-architecture, sport protocols, illness-aware plans',
              'Founding Architect badge on your profile',
              'Priority AI generation queue',
              'Zero renewals, zero price hikes, zero fine print',
            ].map((x) => (
              <li key={x} className="flex items-start gap-2.5 text-white/75">
                <Check className="h-4 w-4 text-[#C8F169] mt-0.5 shrink-0" /> {x}
              </li>
            ))}
          </ul>

          {scarcity && (
            <ScarcityBar claimed={scarcity.lifetimeClaimed} total={scarcity.lifetimeSpots} label="Lifetime seats claimed" />
          )}

          <Button onClick={onStart} className="god-btn-gold mt-6 w-full h-13 rounded-2xl font-bold h-13 text-base">
            Claim My Lifetime Seat
          </Button>
          <div className="mt-3 text-center text-[11px] text-white/40">
            The math: monthly costs <b className="text-white/70">${y5} over 5 years</b> — the lifetime seat is
            {' '}<b className="text-[#C8F169]">{formatUsd(LIFETIME.price)} once</b>, then free forever.
          </div>
        </motion.div>
      </div>

      {/* risk reversal + trust */}
      <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-6 text-xs text-white/40">
        <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#8FE8B0]" /> 7-day money-back guarantee</span>
        <span className="flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-[#8FE8B0]" /> Secure Stripe checkout · Apple Pay & Google Pay</span>
        <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#8FE8B0]" /> Cancel in one tap</span>
      </div>
    </section>
  );
}
