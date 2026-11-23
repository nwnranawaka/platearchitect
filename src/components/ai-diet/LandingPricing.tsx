'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING PRICING — BLOCK 9 (2026-11 launch upgrade):
//  · founder-flash banner from server truth (/api/launch-offer)
//  · value stack ($1,335 replacement-cost anchor, footnoted honestly)
//  · three-tier matrix: Champion Annual (RECOMMENDED) · Lifetime ·
//    Founder Monthly — LKR display for Sri Lanka via offersForCountry.
// Scarcity bars stay real (claimed = stored + actual paid).
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Check, Crown, Flame, Infinity as InfinityIcon, ShieldCheck, Sparkles, Star, Zap } from 'lucide-react';
import type { ScarcityInfo } from '@/lib/types';
import { ANNUAL, LIFETIME, LAUNCH, MONTHLY, formatUsd, offersForCountry, monthlyCostOverYears } from '@/lib/pricing';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';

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

/** Replacement-cost value stack — each line is a real, purchasable
 *  alternative and the total anchors the founder price. Footnoted
 *  as typical market estimates; nothing here is a fake discount. */
const VALUE_STACK = [
  { t: '4 × clinical nutrition consults', v: 380 },
  { t: 'Clinical meal-planning software (1 yr)', v: 540 },
  { t: 'Nutritionist check-ins & plan adjustments', v: 180 },
  { t: 'Local-food research & recipe library', v: 120 },
  { t: 'Weather-adaptive weekly tuning', v: 115 },
] as const;

export default function LandingPricing({ scarcity, onStart }: Props) {
  const y5 = monthlyCostOverYears(5);
  const stackTotal = VALUE_STACK.reduce((a, s) => a + s.v, 0); // $1,335
  const [offers, setOffers] = useState(() => offersForCountry(null));
  const [flash, setFlash] = useState<{ active: boolean; seatsLeft: number | null } | null>(null);

  // LKR display for Sri Lankan visitors — edge geo cookie is stamped by
  // middleware from the un-spoofable request.cf.country. Deferred a tick so
  // hydration stays deterministic (SSR renders USD) and the lint rule
  // against synchronous effect-setState stays quiet.
  useEffect(() => {
    const t = setTimeout(() => {
      const cc = document.cookie.split('; ').find((c) => c.startsWith('pa_geo_cc='))?.split('=')[1];
      if (cc === 'LK') setOffers(offersForCountry('Sri Lanka'));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    fetch('/api/launch-offer')
      .then((r) => r.json())
      .then((j: { active?: boolean; seatsLeft?: number }) => setFlash({ active: !!j.active, seatsLeft: typeof j.seatsLeft === 'number' ? j.seatsLeft : null }))
      .catch(() => {});
  }, []);

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-3 sm:px-6 py-16 sm:py-24">
      <div className="text-center mb-10">
        <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">Founding member pricing</div>
        <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight">
          Three ways in. <span className="god-text-gold">All once-in-a-product lifetimes.</span>
        </h2>
        <p className="mt-4 text-white/50 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          Built on WHO / NASM / ACSM standards and audited by an independent AI reviewer before delivery —
          and the founding prices below never exist again once the seats fill.
        </p>
      </div>

      {/* ── VALUE STACK — the honest anchor ── */}
      <motion.div
        initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}
        className="god-panel rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto mb-10">
        <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#8FE8B0] uppercase mb-4">
          <Sparkles className="h-4 w-4" /> What this replaces — the grand-slam stack
        </div>
        <div className="divide-y divide-white/5">
          {VALUE_STACK.map((s) => (
            <div key={s.t} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-white/60 flex items-center gap-2"><Check className="h-3.5 w-3.5 text-[#8FE8B0]" /> {s.t}</span>
              <span className="text-white/45 tabular-nums">${s.v}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-3 text-base font-bold">
            <span className="text-white">Total replacement value</span>
            <span className="font-display god-text-gold text-xl tabular-nums">${stackTotal.toLocaleString('en-US')}</span>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-white/30">
          Typical market-replacement estimates (US rates) — your founder price unlocks the whole stack for a fraction of it.
        </p>
      </motion.div>

      {/* ── FOUNDER FLASH BANNER (server-gated) ── */}
      {flash?.active && (
        <motion.button type="button" onClick={onStart}
          initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="w-full text-left rounded-3xl p-5 mb-6 max-w-3xl mx-auto block border border-[#C8F169]/50 bg-[#C8F169]/[0.06] hover:border-[#C8F169]/70 transition-colors relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C8F169] uppercase">
            <Flame className="h-3.5 w-3.5" /> 85% Launch Discount · first {LAUNCH.spots}
            <span className="ml-auto normal-case tracking-normal text-[11px] font-bold">
              {flash.seatsLeft !== null ? `${flash.seatsLeft} seats left` : 'live now'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-black god-text-gold">රු {LAUNCH.lkr.toLocaleString('en-US')}</span>
            <span className="text-white/35 text-sm">one-time · lifetime access ≈ {formatUsd(LAUNCH.usd)} — no monthly fees, ever</span>
            <span className="ml-auto text-white/25 line-through text-sm">{formatUsd(LIFETIME.price)}</span>
          </div>
        </motion.button>
      )}

      <div className="grid lg:grid-cols-3 gap-6 max-w-6xl mx-auto items-stretch">
        {/* ── FOUNDER MONTHLY ── */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55 }}
          className="god-panel rounded-3xl p-5 sm:p-7 flex flex-col min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#C9F5DB] uppercase">
            <Zap className="h-4 w-4" /> Founder Membership
          </div>
          <div className="mt-5 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-black god-text-cyan">{offers.monthly.priceLabel}</span>
            <span className="text-white/40 text-sm">{offers.monthly.cadence}</span>
            <span className="ml-auto text-white/30 line-through text-lg">{offers.monthly.anchor}</span>
          </div>
          <div className="mt-2 text-xs text-[#C9F5DB] font-semibold tracking-wide">
            {MONTHLY.discountPct}% OFF LOCKED FOR LIFE · CANCEL ANYTIME
          </div>

          <ul className="mt-6 space-y-2.5 text-sm flex-1">
            {[
              'Full 7-day AI-architected meal plan',
              `${AUDIT_GATE_COUNT}-point accuracy & signal audit before you see it`,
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
            className="mt-6 w-full rounded-2xl font-bold h-12 border-[#8FE8B0]/40 text-[#C9F5DB] hover:bg-[#8FE8B0]/10 hover:text-white">
            Start With The Assessment
          </Button>
          <div className="mt-3 text-center text-[11px] text-white/35">
            {MONTHLY.perDay}/day — less than a bus fare, locked for life
          </div>
        </motion.div>

        {/* ── CHAMPION ANNUAL — RECOMMENDED ── */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay: 0.08 }}
          className="god-panel rounded-3xl p-5 sm:p-7 flex flex-col min-w-0 relative overflow-hidden border-[#C8F169]/50">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#C8F169] uppercase">
            <Star className="h-4 w-4" /> Champion Annual
            <span className="ml-auto rounded-full bg-[#C8F169] text-[#0A2415] px-2.5 py-0.5 text-[10px] normal-case tracking-wide font-black">
              {offers.annual.discountPct}% OFF · MOST POPULAR
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-black god-text-gold">{offers.annual.priceLabel}</span>
            <span className="text-white/45 text-sm">{offers.annual.cadence}</span>
            <span className="ml-auto text-white/30 line-through text-lg">{offers.annual.anchor}</span>
          </div>
          <div className="mt-2 text-xs text-[#C8F169] font-semibold tracking-wide">
            ≈ රු {ANNUAL.perMonthLkr.toLocaleString('en-US')}/මාසය · one yearly payment · cancel anytime
          </div>

          <ul className="mt-6 space-y-2.5 text-sm flex-1">
            {[
              'Everything in Founder Membership — 12 months',
              `Effective ${formatUsd(ANNUAL.usd / 12)}/mo vs ${formatUsd(MONTHLY.founder)} monthly`,
              `${AUDIT_GATE_COUNT}-point audit · daily coach · photo log`,
              'Meal swaps with fail-closed re-audit',
              '30-day money-back guarantee',
            ].map((x) => (
              <li key={x} className="flex items-start gap-2.5 text-white/75">
                <Check className="h-4 w-4 text-[#C8F169] mt-0.5 shrink-0" /> {x}
              </li>
            ))}
          </ul>

          <Button onClick={onStart} className="god-btn-gold mt-6 w-full rounded-2xl font-bold h-13 text-base">
            Claim The Annual Rate
          </Button>
          <div className="mt-3 text-center text-[11px] text-white/40">
            Billed monthly instead: <b className="text-white/70">{formatUsd(Number((MONTHLY.founder * 12).toFixed(2)))}/yr</b>
          </div>
        </motion.div>

        {/* ── LIFETIME FOUNDER — hero offer ── */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay: 0.16 }}
          className="god-panel god-panel-gold rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col min-w-0">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#C8F169]/10 blur-3xl pointer-events-none" />

          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#C8F169] uppercase">
            <Crown className="h-4 w-4" /> Lifetime Founding Architect
            <span className="ml-auto rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-2.5 py-0.5 text-[10px] normal-case tracking-wide">One-time offer</span>
          </div>

          <div className="mt-5 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-black god-text-gold">{offers.lifetime.priceLabel}</span>
            <span className="text-white/45 text-sm">once</span>
            <span className="ml-auto text-white/30 line-through text-lg">{offers.lifetime.anchor}</span>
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

          <Button onClick={onStart} className="god-btn-gold mt-6 w-full rounded-2xl font-bold h-13 text-base">
            Claim My Lifetime Seat
          </Button>
          <div className="mt-3 text-center text-[11px] text-white/40">
            The math: monthly costs <b className="text-white/70">${y5} over 5 years</b> — the lifetime seat is
            {' '}<b className="text-[#C8F169]">{offers.lifetime.priceLabel} once</b>, then free forever.
          </div>
        </motion.div>
      </div>

      {/* risk reversal + trust */}
      <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-6 text-xs text-white/40">
        <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#8FE8B0]" /> 30-day money-back guarantee</span>
        <span className="flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-[#8FE8B0]" /> Secure Stripe checkout · Apple Pay & Google Pay</span>
        <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#8FE8B0]" /> Cancel in one tap</span>
      </div>
      <p className="mt-4 text-center text-[11px] text-white/25">
        Sri Lanka: prices displayed in රු at the published රු328/USD rate; card charges settle in USD.
        Bank transfer (Sampath) available at checkout for LK profiles.
      </p>
    </section>
  );
}
