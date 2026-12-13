'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING PRICING — Founder Year-End Special (the ONLY offer)
// Launch: 30 Nov 2026 · Ends: 31 Dec 2026, 23:59 Colombo time.
//  1. Founder Annual (hero plan): Rs 14,900/yr · 71% OFF Rs 51,800
//  2. Lifetime (secondary): Rs 68,705 once, no renewals
//  3. Monthly: Rs 3,280/mo
// Zero seat counters, zero popups. LKR only — display === charge.
// Each button preserves its plan (?plan= + pa_selected_plan) into
// the assessment and paywall.
// ═══════════════════════════════════════════════════════════════
import { Button } from '@/components/ui/button';
import { Check, Crown, Landmark, MessageCircle, ShieldCheck, Star, Zap } from 'lucide-react';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';
import { BUSINESS_LEGAL, YEAR_END_OFFER } from '@/lib/year-end-offer';
import type { PublicPlan } from '@/lib/pricing';

interface Props {
  onStart: () => void;
}

export default function LandingPricing({ onStart }: Props) {
  const { annual, lifetime, monthly } = YEAR_END_OFFER;

  // Preserve the chosen plan into the funnel: query + localStorage,
  // then start the assessment in-app (href keeps middle-click honest).
  const choose = (plan: PublicPlan) => (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      window.localStorage.setItem('pa_selected_plan', plan);
      window.history.replaceState(null, '', `/?plan=${plan}#pricing`);
    } catch { /* private mode — paywall defaults to Founder Annual */ }
    onStart();
  };

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-t border-white/5">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/35 bg-[#C8F169]/10 px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] text-[#C8F169] font-bold mb-3">
          {YEAR_END_OFFER.campaignName} · Ends {YEAR_END_OFFER.deadlineLabelEn}
        </div>
        <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight">
          Lock in the <span className="god-text-gold">Founder Year-End Special</span>
        </h2>
        <p className="mt-3 text-white/55 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          Starts {YEAR_END_OFFER.launchDateLabelEn}. Ends {YEAR_END_OFFER.deadlineLabelEn}. One clear offer in Sri Lankan rupees — the price shown is the price charged. 30-day money-back guarantee from activation.
        </p>
      </div>

      {/* 3-tier grid: Founder Annual hero card + Lifetime secondary + small Monthly anchor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 max-w-5xl mx-auto items-stretch">
        {/* ── 1. FOUNDER ANNUAL (HERO PLAN) ── */}
        <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-7 flex flex-col min-w-0 relative overflow-hidden border-[#C8F169]/60 lg:order-2">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-[0.15em] text-[#C8F169] uppercase">
            <span className="inline-flex items-center gap-1.5"><Star className="h-4 w-4" /> Founder Annual</span>
            <span className="rounded-full bg-[#C8F169] text-[#0A2415] px-2.5 py-0.5 text-[10px] tracking-wide font-black">
              {annual.discountPct}% OFF
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-black god-text-gold tabular-nums">
              Rs {annual.lkr.toLocaleString('en-US')}
            </span>
            <span className="text-white/50 text-sm">/year</span>
            <span className="ml-auto text-white/35 line-through text-base tabular-nums">
              Rs {annual.standardLkr.toLocaleString('en-US')}
            </span>
          </div>

          <div className="mt-2 text-xs text-[#C8F169] font-semibold">
            Save Rs {annual.saveLkr.toLocaleString('en-US')} · About Rs {annual.perMonthLkr.toLocaleString('en-US')}/month · About Rs {annual.perDayLkr}/day
          </div>

          <ul className="mt-6 space-y-2.5 text-sm flex-1">
            {[
              'Full 7-day meal plans from the food you eat',
              `${AUDIT_GATE_COUNT}-point safety check on every plan`,
              '810 dishes · 229 Sri Lankan dishes · 47 markets · 90+ cuisines',
              'Heat-aware daily water targets + one-pot Family Multiplier',
              '30-day full money-back guarantee',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-white/80">
                <Check className="h-4 w-4 text-[#C8F169] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <Button asChild className="god-btn-gold mt-6 w-full rounded-2xl font-bold h-12 text-base">
            <a href="/?plan=annual#pricing" onClick={choose('annual')}>Get Founder Annual — Rs 14,900/yr</a>
          </Button>
          <p className="mt-3 text-[11px] text-white/45 leading-relaxed">{annual.renewalCopy}</p>
          <div className="mt-3 text-center text-[11px] text-white/45">
            Ends {YEAR_END_OFFER.deadlineLabelEn}
          </div>
        </div>

        {/* ── 2. LIFETIME (SECONDARY) ── */}
        <div className="god-panel rounded-3xl p-6 sm:p-7 flex flex-col min-w-0 border-white/15 lg:order-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-[0.15em] text-[#8FE8B0] uppercase">
            <span className="inline-flex items-center gap-1.5"><Crown className="h-4 w-4" /> Lifetime</span>
            <span className="rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/10 px-2.5 py-0.5 text-[10px] tracking-wide font-bold text-[#C9F5DB]">
              NO RENEWALS
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-3xl sm:text-4xl font-black text-white tabular-nums">
              Rs {lifetime.lkr.toLocaleString('en-US')}
            </span>
            <span className="text-white/50 text-sm">once</span>
          </div>

          <div className="mt-2 text-xs text-[#C9F5DB] font-semibold">
            Pay once · own it forever
          </div>

          <ul className="mt-6 space-y-2.5 text-sm flex-1 text-white/70">
            {[
              'Everything in Founder Annual — forever',
              'No yearly renewal bills',
              'All future recipe & nutrition updates included',
              '30-day full money-back guarantee',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#8FE8B0] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <Button
            asChild
            variant="ghost"
            className="mt-6 w-full rounded-2xl font-bold h-12 border border-[#C8F169]/40 bg-[#0F2C1B] text-[#C8F169] hover:bg-[#153B25] hover:text-white"
          >
            <a href="/?plan=lifetime#pricing" onClick={choose('lifetime')}>Get Lifetime — Rs 68,705 once</a>
          </Button>
          <p className="mt-3 text-[11px] text-white/45 leading-relaxed">{lifetime.renewalCopy}</p>
          <div className="mt-3 text-center text-[11px] text-white/40">
            Ends {YEAR_END_OFFER.deadlineLabelEn}
          </div>
        </div>

        {/* ── 3. MONTHLY (ANCHOR ONLY · SMALLEST EMPHASIS) ── */}
        <div className="god-panel rounded-3xl p-5 sm:p-6 flex flex-col min-w-0 border-white/10 opacity-90 lg:order-1">
          <div className="flex items-center gap-1.5 text-xs font-bold tracking-[0.15em] text-white/55 uppercase">
            <Zap className="h-4 w-4 text-white/50" /> Monthly
          </div>

          <div className="mt-5 flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-3xl font-black text-white/85 tabular-nums">
              Rs {monthly.lkr.toLocaleString('en-US')}
            </span>
            <span className="text-white/45 text-sm">/month</span>
          </div>

          <p className="mt-2 text-xs text-white/45 leading-relaxed flex-1">
            Month-to-month access at Rs 3,280/month. Founder Annual brings that down to about Rs 1,242/month, locked at Rs 14,900/year while continuously active.
          </p>

          <Button
            asChild
            variant="ghost"
            className="mt-6 w-full rounded-2xl font-semibold h-11 border border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/10 hover:text-white text-sm"
          >
            <a href="/?plan=monthly#pricing" onClick={choose('monthly')}>Get Monthly — Rs 3,280/mo</a>
          </Button>
          <p className="mt-3 text-[11px] text-white/45 leading-relaxed">{monthly.renewalCopy}</p>
          <div className="mt-3 text-center text-[11px] text-white/35">
            Ends {YEAR_END_OFFER.deadlineLabelEn}
          </div>
        </div>
      </div>

      {/* ── Payment rails: Card + Sampath Bank transfer + WhatsApp ── */}
      <div className="god-panel rounded-3xl p-5 sm:p-6 max-w-4xl mx-auto mt-8 border-white/12">
        <div className="grid md:grid-cols-2 gap-6 items-center text-sm">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8F169] mb-2">
              <Landmark className="h-4 w-4" /> Sri Lanka: Bank Transfer · International: Card via Stripe
            </div>
            <p className="text-white/70 text-xs sm:text-sm leading-relaxed">
              Transfer to <b className="text-white">{BUSINESS_LEGAL.bankName}, {BUSINESS_LEGAL.bankBranchEn}</b> · Account{' '}
              <b className="text-white tabular-nums">{BUSINESS_LEGAL.bankAccountCompact}</b> · Beneficiary{' '}
              <b className="text-white">{BUSINESS_LEGAL.bankBeneficiary}</b>. In Sri Lanka, transfer in Rs and send your slip + email via WhatsApp — acknowledgement within 15 minutes, activation within 4 business hours; card is also available. Outside Sri Lanka, pay by card via Stripe at checkout (charged in LKR; your bank converts).
            </p>
          </div>
          <div className="flex flex-col sm:flex-row md:justify-end gap-3">
            <a
              href={`${BUSINESS_LEGAL.whatsappHref}?text=${encodeURIComponent('Hi! I want to order PlateArchitect Founder Year-End Special (Annual Rs 14,900).')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-bold text-black hover:opacity-95 transition-opacity"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp {BUSINESS_LEGAL.whatsappDisplay}
            </a>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/45">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#8FE8B0]" /> 30-day money-back guarantee</span>
          <span>24 questions · about 4 minutes</span>
          <span>Offer ends {YEAR_END_OFFER.deadlineLabelEn}</span>
        </div>
      </div>
    </section>
  );
}
