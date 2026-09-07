'use client';

// ═══════════════════════════════════════════════════════════════
// STRIPE PAYWALL — the conversion engine (dual offer)
// "Your 7-Day AI-Audited Plan is Ready" + two founding offers:
//   · $9.99/mo Founder Membership (locked for life)
//   · $299 one-time Lifetime Founding Architect (100 seats)
// + Stripe Checkout (Apple Pay / Google Pay ready) + compliance
// microcopy (AI-generated · not medical advice).
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  BadgeCheck, Check, Clock, CloudSun, Crown, Flame, Infinity as InfinityIcon, Loader2,
  Lock, ShieldCheck, Sparkles, Star, Zap,
} from 'lucide-react';
import type { AuditReport, MealType, ScarcityInfo } from '@/lib/types';
import { foodImage } from '@/lib/food-images';
import { LIFETIME, MONTHLY, OFFERS, formatUsd, monthlyCostOverYears, type CheckoutPlan } from '@/lib/pricing';

interface Preview {
  engine: string | null;
  insight: string | null;
  weatherNote: string | null;
  targets?: { calories: number; protein: number; carbs: number; fat: number };
  audit?: AuditReport | null;
  sampleMeals: { slot: string; name: string; emoji: string; calories: number; protein: number }[];
  lockedDays: number;
}

interface Props {
  preview: Preview | null;
  scarcity: ScarcityInfo | null;
  onPaid: () => void;
  onExit: () => void;
}

type CheckoutState = 'idle' | 'redirecting' | 'processing' | 'success';

export default function StripePaywall({ preview, scarcity, onPaid, onExit }: Props) {
  const [sc, setSc] = useState<ScarcityInfo>(scarcity ?? {
    totalSpots: MONTHLY.founderSpots, claimed: 376, spotsLeft: 124,
    discountPct: MONTHLY.discountPct, founderPrice: MONTHLY.founder, listPrice: MONTHLY.list,
    lifetimeSpots: LIFETIME.seats, lifetimeClaimed: LIFETIME.initialClaimed,
    lifetimeSpotsLeft: LIFETIME.seats - LIFETIME.initialClaimed, lifetimePrice: LIFETIME.price,
  });
  const [offer, setOffer] = useState<CheckoutPlan>('lifetime');
  const [checkout, setCheckout] = useState<CheckoutState>('idle');
  const [showDemoDialog, setShowDemoDialog] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // live scarcity polling — the counters tick down server-side
  useEffect(() => {
    const t = setInterval(() => {
      fetch('/api/scarcity').then((r) => r.json()).then((j: ScarcityInfo) => setSc(j)).catch(() => {});
    }, 20000);
    fetch('/api/scarcity').then((r) => r.json()).then(setSc).catch(() => {});
    return () => clearInterval(t);
  }, []);

  const spotsPct = Math.min(96, Math.round((sc.claimed / sc.totalSpots) * 100));
  const lifetimePct = Math.min(96, Math.round((sc.lifetimeClaimed / sc.lifetimeSpots) * 100));
  const o = OFFERS[offer];

  const handleCheckout = async () => {
    setErr(null);
    const profileId = window.localStorage.getItem('ai-diet-architect-profile');
    if (!profileId) { setErr('Session lost — please redo the assessment.'); return; }
    setCheckout('redirecting');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, plan: offer }),
      });
      const j = await res.json();
      if (j.error) throw new Error(j.error);
      if (j.mode === 'live' && j.checkoutUrl) {
        window.location.href = j.checkoutUrl; // hosted Stripe → Apple/Google Pay enabled
        return;
      }
      // DEMO mode: show the simulated payment sheet briefly, then unlock
      setShowDemoDialog(true);
      setCheckout('processing');
      await new Promise((r) => setTimeout(r, 2200));
      setShowDemoDialog(false);
      setCheckout('success');
      setTimeout(onPaid, 900);
    } catch (e) {
      setCheckout('idle');
      setErr(e instanceof Error ? e.message : 'Checkout failed');
    }
  };

  const audit = preview?.audit ?? null;
  const priceLabel = offer === 'lifetime' ? formatUsd(LIFETIME.price) : formatUsd(MONTHLY.founder);

  return (
    <div className="god-root min-h-screen flex flex-col">
      {/* ── REVEAL HERO ── */}
      <section className="relative pt-14 pb-10 px-4 sm:px-6 text-center overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#f5c84c]/12 to-transparent pointer-events-none" />
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#00e5ff]/40 bg-[#00e5ff]/8 px-4 py-1.5 text-xs text-[#7df3ff] font-semibold tracking-wide mb-5">
            <Sparkles className="h-3.5 w-3.5" /> {preview?.engine === 'ai' ? 'AI ENGINE · PLAN GENERATED & AUDITED' : 'ENGINE · PLAN GENERATED & AUDITED'}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Your 7-Day AI Diet Plan<br /><span className="god-text-gold">is Ready.</span>
          </h1>
          <p className="mt-4 text-white/50 text-sm sm:text-base max-w-xl mx-auto">
            {preview?.insight ?? 'Your personalized plan has been architected from your answers and Deep Scan signals.'}
          </p>
          {preview?.weatherNote && (
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#7df3ff]">
              <CloudSun className="h-3.5 w-3.5" /> {preview.weatherNote}
            </div>
          )}
          {audit && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#f5c84c]/40 bg-[#f5c84c]/8 px-4 py-1.5 text-xs text-[#f5c84c] font-semibold">
              <BadgeCheck className="h-4 w-4" />
              Verified by the AI Audit Engine — {audit.checksPassed}/{audit.checksTotal} checks passed
              {audit.score >= 80 ? ` · score ${audit.score}/100` : ''}
              {audit.repairs.length > 0 ? ` · ${audit.repairs.length} auto-correction${audit.repairs.length > 1 ? 's' : ''}` : ''}
            </motion.div>
          )}
        </motion.div>
      </section>

      {/* ── LOCKED PREVIEW ── */}
      <section className="max-w-3xl w-full mx-auto px-4 sm:px-6">
        <div className="relative">
          <div className={`god-panel rounded-3xl p-5 sm:p-6 ${preview ? 'god-blur-lock' : ''}`} aria-hidden={!!preview}>
            <div className="flex items-center justify-between mb-4 text-xs text-white/40">
              <span className="font-semibold tracking-wide uppercase">Day 1 · Sneak peek</span>
              <span>{preview?.targets?.calories ?? '—'} kcal target</span>
            </div>
            <div className="space-y-3">
              {(preview?.sampleMeals ?? []).map((m, i) => {
                const img = foodImage(m.name, m.slot as MealType);
                return (
                  <div key={i} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                    <img src={img.url} alt="" className="h-14 w-14 rounded-xl object-cover" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-widest text-[#00e5ff]/80 font-bold">{m.slot}</div>
                      <div className="font-semibold text-sm truncate">{m.name}</div>
                    </div>
                    <div className="ml-auto text-right text-xs text-white/45 shrink-0">
                      <div className="text-[#f5c84c] font-bold">{m.calories} kcal</div>
                      <div>{m.protein}g protein</div>
                    </div>
                  </div>
                );
              })}
              {preview && preview.lockedDays > 0 && (
                <div className="text-center text-xs text-white/35 py-2">
                  + {preview.lockedDays} more days · full recipes & macro tracker inside
                </div>
              )}
            </div>
          </div>

          {/* lock overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-2xl bg-black/60 border border-[#f5c84c]/40 backdrop-blur-sm px-6 py-4 flex flex-col items-center gap-2 god-glow-pulse">
              <Lock className="h-6 w-6 text-[#f5c84c]" />
              <span className="text-sm font-semibold">Plan locked — one step left</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── DUAL OFFER ── */}
      <section className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#f5c84c] uppercase">
            <Flame className="h-4 w-4" /> Founding offers — pick your side of history
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {/* monthly card */}
          <button type="button" onClick={() => setOffer('monthly')}
            className={`text-left rounded-3xl p-5 border transition-all ${offer === 'monthly' ? 'border-[#00e5ff]/60 bg-[#00e5ff]/8 shadow-[0_0_30px_rgba(0,229,255,0.12)]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'}`}>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#7df3ff] uppercase">
              <Zap className="h-3.5 w-3.5" /> Founder Membership
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-4xl font-black">{formatUsd(MONTHLY.founder)}</span>
              <span className="text-white/35 text-sm">/month</span>
              <span className="ml-auto text-white/25 line-through text-sm">{formatUsd(MONTHLY.list)}</span>
            </div>
            <div className="mt-1 text-[11px] text-white/40">{MONTHLY.discountPct}% off · locked for life · cancel anytime</div>
            <div className="mt-3 h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#00b0c4] to-[#00e5ff]" style={{ width: `${spotsPct}%` }} />
            </div>
            <div className="mt-1.5 text-[10px] text-white/35">{sc.spotsLeft} of {sc.totalSpots} founding spots left</div>
          </button>

          {/* lifetime card */}
          <button type="button" onClick={() => setOffer('lifetime')}
            className={`text-left rounded-3xl p-5 border transition-all relative overflow-hidden ${offer === 'lifetime' ? 'border-[#f5c84c]/70 bg-[#f5c84c]/8 shadow-[0_0_35px_rgba(245,200,76,0.15)]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'}`}>
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#f5c84c] uppercase">
              <Crown className="h-3.5 w-3.5" /> Lifetime Founder
              <span className="ml-auto normal-case tracking-normal text-[10px] font-semibold text-white/50">BEST VALUE</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-4xl font-black god-text-gold">{formatUsd(LIFETIME.price)}</span>
              <span className="text-white/35 text-sm">once</span>
              <span className="ml-auto text-white/25 line-through text-sm">{formatUsd(LIFETIME.list)}</span>
            </div>
            <div className="mt-1 text-[11px] text-white/40 flex items-center gap-1">
              <InfinityIcon className="h-3 w-3" /> pay once · never again · all future modules included
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#a8842a] to-[#f5c84c]" style={{ width: `${lifetimePct}%` }} />
            </div>
            <div className="mt-1.5 text-[10px] text-white/35">{sc.lifetimeSpotsLeft} of {sc.lifetimeSpots} lifetime seats left</div>
          </button>
        </div>

        {/* selected-offer summary + CTA */}
        <motion.div key={offer} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}
          className="god-panel god-panel-gold rounded-3xl p-6 mt-4 relative overflow-hidden">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-full bg-[#f5c84c]/15 border border-[#f5c84c]/40 h-10 w-10 flex items-center justify-center shrink-0">
              {offer === 'lifetime' ? <Crown className="h-5 w-5 text-[#f5c84c]" /> : <Zap className="h-5 w-5 text-[#f5c84c]" />}
            </div>
            <div>
              <div className="font-bold text-sm">{o.name} — {o.priceLabel} {o.cadence}</div>
              <div className="text-xs text-white/45 mt-0.5">{o.subline}</div>
            </div>
            {offer === 'lifetime' && (
              <div className="ml-auto text-right text-[11px] text-white/45 shrink-0 hidden sm:block">
                monthly would cost<br /><b className="text-white/75">${monthlyCostOverYears(5)} over 5 years</b>
              </div>
            )}
          </div>

          <Button onClick={handleCheckout} disabled={checkout !== 'idle'}
            className="god-btn-gold w-full h-14 rounded-2xl font-bold text-base disabled:opacity-60">
            {checkout === 'idle' && <>Unlock My Plan — {offer === 'lifetime' ? `${formatUsd(LIFETIME.price)} once, forever` : `${formatUsd(MONTHLY.founder)}/month locked`}</>}
            {checkout === 'redirecting' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening secure checkout…</>}
            {checkout === 'processing' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing payment…</>}
            {checkout === 'success' && <><Check className="mr-2 h-5 w-5" /> Payment confirmed!</>}
          </Button>
          {err && <div className="text-red-400 text-xs text-center mt-2">{err}</div>}

          <p className="mt-3 text-center text-[10px] text-white/30 leading-relaxed">
            Plans are AI-generated and verified by our AI Audit Engine. This is general nutrition information,
            not medical advice. See our{' '}
            <a href="/disclaimer" className="underline underline-offset-2 hover:text-white/50">disclaimer</a>,
            {' '}<a href="/terms" className="underline underline-offset-2 hover:text-white/50">terms</a> and{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-white/50">privacy policy</a>.
          </p>

          <div className="flex items-center justify-center gap-4 mt-3 text-[11px] text-white/40">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-[#00e5ff]" /> Stripe secured</span>
            <span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-[#00e5ff]" /> Apple Pay · Google Pay</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#00e5ff]" /> 7-day money-back</span>
          </div>
        </motion.div>

        {/* value stack */}
        <div className="grid sm:grid-cols-3 gap-3 mt-6">
          {[
            { icon: BadgeCheck, t: 'Audited before delivery', d: '27 checks + AI clinical review' },
            { icon: CloudSun, t: 'Daily weather picks', d: 'Cooling vs warming, auto-updated' },
            { icon: Star, t: 'Full recipe unlock', d: 'Local dishes, ingredients in your units' },
          ].map((v) => (
            <div key={v.t} className="god-panel rounded-2xl p-4 text-center">
              <v.icon className="h-5 w-5 text-[#f5c84c] mx-auto mb-2" />
              <div className="text-sm font-semibold">{v.t}</div>
              <div className="text-xs text-white/40 mt-1">{v.d}</div>
            </div>
          ))}
        </div>

        <button onClick={onExit} className="block mx-auto mt-6 text-xs text-white/25 hover:text-white/50 transition-colors underline underline-offset-4">
          No thanks — I&apos;ll keep my generic $0 template (my plan expires in 24h)
        </button>
      </section>

      {/* DEMO payment sheet (when Stripe keys are absent) */}
      <Dialog open={showDemoDialog} onOpenChange={() => {}}>
        <DialogContent className="god-panel bg-[#0c0d10] border-white/10 max-w-sm rounded-3xl" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-center font-display">Secure Checkout</DialogTitle>
          </DialogHeader>
          <p className="sr-only">Confirm your AI Diet Architect {offer === 'lifetime' ? 'lifetime founder' : 'founder subscription'} payment</p>
          <div className="space-y-4 pt-1">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-white/60">AI Diet Architect · {offer === 'lifetime' ? 'Lifetime Founder' : 'Founder Membership'}</span>
                <span className="font-bold">{priceLabel}</span>
              </div>
              <div className="flex justify-between text-xs text-white/35">
                <span>{offer === 'lifetime' ? 'One-time payment · lifetime access' : 'Billed monthly · cancel anytime'}</span>
                <span>{offer === 'lifetime' ? `${formatUsd(LIFETIME.list)} value` : `${MONTHLY.discountPct}% off applied`}</span>
              </div>
            </div>
            <div className="rounded-xl god-stripe-badge h-11 flex items-center justify-center gap-2 text-white text-sm font-semibold">
              <Zap className="h-4 w-4" /> Pay with Apple Pay / Google Pay
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-[11px] text-white/40">
              <div className="rounded-lg border border-white/10 py-2">💳 Card</div>
              <div className="rounded-lg border border-white/10 py-2">🔗 Link</div>
            </div>
            <div className="text-center text-xs text-[#7df3ff] flex items-center justify-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Confirming {offer === 'lifetime' ? 'payment' : 'subscription'}…
            </div>
            <div className="text-center text-[10px] text-white/25">
              Demo checkout — set STRIPE_SECRET_KEY for live payments
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
