'use client';

// ═══════════════════════════════════════════════════════════════
// STRIPE PAYWALL — the conversion engine
// "Your 28-Day AI Diet Plan is Ready!" + dynamic scarcity counter
// + Stripe Checkout ($5/mo founder, Apple Pay / Google Pay ready).
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Lock, ShieldCheck, Zap, Flame, Clock, CloudSun, Star, Check, Sparkles, Loader2,
} from 'lucide-react';
import type { ScarcityInfo } from '@/lib/types';
import type { PlanResult } from '@/lib/types';
import { foodImage } from '@/lib/food-images';
import type { MealType } from '@/lib/types';

interface Props {
  preview: {
    engine: string | null;
    insight: string | null;
    weatherNote: string | null;
    targets?: { calories: number; protein: number; carbs: number; fat: number };
    sampleMeals: { slot: string; name: string; emoji: string; calories: number; protein: number }[];
    lockedDays: number;
  } | null;
  scarcity: ScarcityInfo | null;
  onPaid: () => void;
  onExit: () => void;
}

type CheckoutState = 'idle' | 'redirecting' | 'processing' | 'success';

export default function StripePaywall({ preview, scarcity, onPaid, onExit }: Props) {
  const [sc, setSc] = useState<ScarcityInfo>(scarcity ?? {
    totalSpots: 500, claimed: 376, spotsLeft: 124, discountPct: 80, founderPrice: 5, listPrice: 25,
  });
  const [checkout, setCheckout] = useState<CheckoutState>('idle');
  const [showDemoDialog, setShowDemoDialog] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // live scarcity polling — the counter ticks down server-side
  useEffect(() => {
    const t = setInterval(() => {
      fetch('/api/scarcity').then((r) => r.json()).then((j: ScarcityInfo) => setSc(j)).catch(() => {});
    }, 20000);
    fetch('/api/scarcity').then((r) => r.json()).then(setSc).catch(() => {});
    return () => clearInterval(t);
  }, []);

  const spotsPct = Math.min(96, Math.round((sc.claimed / sc.totalSpots) * 100));

  const handleCheckout = async () => {
    setErr(null);
    const profileId = window.localStorage.getItem('ai-diet-architect-profile');
    if (!profileId) { setErr('Session lost — please redo the assessment.'); return; }
    setCheckout('redirecting');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId }),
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

  return (
    <div className="god-root min-h-screen flex flex-col">
      {/* ── REVEAL HERO ── */}
      <section className="relative pt-14 pb-10 px-4 sm:px-6 text-center overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#f5c84c]/12 to-transparent pointer-events-none" />
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#00e5ff]/40 bg-[#00e5ff]/8 px-4 py-1.5 text-xs text-[#7df3ff] font-semibold tracking-wide mb-5">
            <Sparkles className="h-3.5 w-3.5" /> {preview?.engine === 'ai' ? 'AI ENGINE · PLAN GENERATED' : 'ENGINE · PLAN GENERATED'}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Your 28-Day AI Diet Plan<br /><span className="god-text-gold">is Ready.</span>
          </h1>
          <p className="mt-4 text-white/50 text-sm sm:text-base max-w-xl mx-auto">
            {preview?.insight ?? 'Your personalized plan has been architected from your 15 answers.'}
          </p>
          {preview?.weatherNote && (
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#7df3ff]">
              <CloudSun className="h-3.5 w-3.5" /> {preview.weatherNote}
            </div>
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
                  + {preview.lockedDays} more days · 28 meals total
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

      {/* ── SCARCITY PRICING ── */}
      <section className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="god-panel god-panel-gold rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />

          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#f5c84c] uppercase">
              <Flame className="h-4 w-4" /> Founder&apos;s Discount — 80% Off
            </div>
            <div className="mt-4 flex items-baseline justify-center gap-3">
              <span className="font-display text-6xl font-black god-text-gold">${sc.founderPrice}</span>
              <span className="text-white/40">/month</span>
              <span className="ml-2 text-white/30 line-through text-2xl">${sc.listPrice}</span>
            </div>
            <div className="text-xs text-white/40 mt-2">
              Price increases to <b className="text-white/70">${sc.listPrice}/month</b> after {sc.totalSpots} users.
            </div>
          </div>

          {/* dynamic counter */}
          <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
            <div className="flex justify-between items-baseline text-xs mb-2">
              <span className="text-white/50 uppercase tracking-widest font-semibold">Spots remaining</span>
              <motion.span key={sc.spotsLeft} initial={{ scale: 1.3, color: '#f5c84c' }} animate={{ scale: 1, color: '#ffffff' }}
                className="font-display text-2xl font-black tabular-nums">
                {sc.spotsLeft}
              </motion.span>
            </div>
            <div className="h-2 rounded-full bg-white/8 overflow-hidden">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#a8842a] via-[#f5c84c] to-[#00e5ff]"
                animate={{ width: `${spotsPct}%` }} transition={{ type: 'spring', stiffness: 60 }} />
            </div>
            <div className="flex justify-between text-[11px] text-white/35 mt-2">
              <span>{sc.claimed} of {sc.totalSpots} claimed</span>
              <span className="text-[#7df3ff]">discount locked for life once claimed</span>
            </div>
          </div>

          <Button onClick={handleCheckout} disabled={checkout !== 'idle'}
            className="god-btn-gold w-full h-14 rounded-2xl font-bold text-base mt-6 disabled:opacity-60">
            {checkout === 'idle' && <>Claim My $5/Month Plan</>}
            {checkout === 'redirecting' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening secure checkout…</>}
            {checkout === 'processing' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing payment…</>}
            {checkout === 'success' && <><Check className="mr-2 h-5 w-5" /> Payment confirmed!</>}
          </Button>
          {err && <div className="text-red-400 text-xs text-center mt-2">{err}</div>}

          <div className="flex items-center justify-center gap-4 mt-4 text-[11px] text-white/40">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-[#00e5ff]" /> Stripe secured</span>
            <span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-[#00e5ff]" /> Apple Pay · Google Pay</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#00e5ff]" /> Cancel anytime</span>
          </div>
        </motion.div>

        {/* value stack */}
        <div className="grid sm:grid-cols-3 gap-3 mt-6">
          {[
            { icon: Star, t: 'Full 7-day unlock', d: '28 chef-written recipes, swap any meal' },
            { icon: CloudSun, t: 'Daily weather picks', d: 'Cooling vs warming, auto-updated' },
            { icon: Flame, t: 'Macro tracker', d: 'NASM target bands with live progress' },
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
          <p className="sr-only">Confirm your $5 per month founder subscription payment</p>
          <div className="space-y-4 pt-1">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex justify-between text-sm mb-1"><span className="text-white/60">AI Diet Architect · Founder</span><span className="font-bold">$5.00</span></div>
              <div className="flex justify-between text-xs text-white/35"><span>Billed monthly · cancel anytime</span><span>80% off applied</span></div>
            </div>
            <div className="rounded-xl god-stripe-badge h-11 flex items-center justify-center gap-2 text-white text-sm font-semibold">
              <Zap className="h-4 w-4" /> Pay with Apple Pay / Google Pay
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-[11px] text-white/40">
              <div className="rounded-lg border border-white/10 py-2">💳 Card</div>
              <div className="rounded-lg border border-white/10 py-2">🔗 Link</div>
            </div>
            <div className="text-center text-xs text-[#7df3ff] flex items-center justify-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Confirming subscription…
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
