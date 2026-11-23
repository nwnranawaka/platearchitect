'use client';

// ═══════════════════════════════════════════════════════════════
// STRIPE PAYWALL — the conversion engine (dual offer)
// "Your 7-Day AI-Audited Plan is Ready" + two founding offers:
//   · $9.99/mo Founder Membership (locked for life)
//   · $299 one-time Lifetime Founding Architect (100 seats)
// + Stripe Checkout (Apple Pay / Google Pay ready) + compliance
// microcopy (AI-generated · not medical advice).
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  BadgeCheck, Check, Clock, CloudSun, Crown, Flame, Infinity as InfinityIcon, Loader2,
  Lock, ShieldCheck, Sparkles, Star, Zap, Landmark,
} from 'lucide-react';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';
import type { AuditReport, MealType, ScarcityInfo } from '@/lib/types';
import { foodImage } from '@/lib/food-images';
import { LIFETIME, MONTHLY, OFFERS, RUNNER, LAUNCH, formatUsd, monthlyCostOverYears, offersForCountry, type CheckoutPlan } from '@/lib/pricing';
import { JOG_COOKIE, parseJogValue } from '@/lib/jog-offer';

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
  profileId?: string | null;
  firstName?: string | null;
  country?: string | null;
  email?: string | null;
}

type CheckoutState = 'idle' | 'redirecting' | 'processing' | 'success';

export default function StripePaywall({ preview, scarcity, onPaid, onExit, profileId: propsProfileId, firstName, country, email }: Props) {
  const [sc, setSc] = useState<ScarcityInfo>(scarcity ?? {
    totalSpots: MONTHLY.founderSpots, claimed: 0, spotsLeft: MONTHLY.founderSpots,
    discountPct: MONTHLY.discountPct, founderPrice: MONTHLY.founder, listPrice: MONTHLY.list,
    lifetimeSpots: LIFETIME.seats, lifetimeClaimed: 0,
    lifetimeSpotsLeft: LIFETIME.seats, lifetimePrice: LIFETIME.price,
  });
  // 48-hour launch flash — server truth only (/api/launch-offer); checkout
  // re-verifies deadline + seat cap before minting a session.
  const [launch, setLaunch] = useState<{ active: boolean; endsAt: number; seatsLeft: number } | null>(null);
  // runner launch: the signed pa_jog cookie read as an external-store
  // snapshot (display-only — the checkout API re-verifies signature +
  // 24h window server-side). Server snapshot is null so hydration
  // always starts from the standard offers.
  const subscribeNoop = () => () => {};
  const jogRaw = useSyncExternalStore(
    subscribeNoop,
    () => document.cookie.split('; ').find((c) => c.startsWith(`${JOG_COOKIE}=`))?.split('=').slice(1).join('=') ?? null,
    () => null,
  );
  const jog = parseJogValue(jogRaw);
  const [now, setNow] = useState(() => Date.now());
  const runnerLive = !!jog && jog.exp > now;
  const [picked, setPicked] = useState<CheckoutPlan | null>(null);
  const offer: CheckoutPlan = picked ?? (launch?.active ? 'launch' : runnerLive ? 'runner' : 'lifetime');
  const [checkout, setCheckout] = useState<CheckoutState>('idle');
  const [showDemoDialog, setShowDemoDialog] = useState(false);
  const [showBank, setShowBank] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!jog) return;
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [jog?.exp]);

  // launch countdown ticks every second while the flash is live
  useEffect(() => {
    if (!launch?.active || !launch.endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [launch?.active, launch?.endsAt]);

  const launchLeftMs = launch ? Math.max(0, launch.endsAt - now) : 0;
  const launchLeftHh = String(Math.floor(launchLeftMs / 3_600_000)).padStart(2, '0');
  const launchLeftMm = String(Math.floor((launchLeftMs % 3_600_000) / 60_000)).padStart(2, '0');
  const launchLeftSs = String(Math.floor((launchLeftMs % 60_000) / 1000)).padStart(2, '0');

  const runnerLeftMs = jog ? Math.max(0, jog.exp - now) : 0;
  const runnerLeftHh = String(Math.floor(runnerLeftMs / 3_600_000)).padStart(2, '0');
  const runnerLeftMm = String(Math.floor((runnerLeftMs % 3_600_000) / 60_000)).padStart(2, '0');

  // live scarcity polling — the counters tick down server-side
  useEffect(() => {
    const t = setInterval(() => {
      fetch('/api/scarcity').then((r) => r.json()).then((j: ScarcityInfo) => setSc(j)).catch(() => {});
    }, 20000);
    fetch('/api/scarcity').then((r) => r.json()).then(setSc).catch(() => {});
    fetch('/api/launch-offer')
      .then((r) => r.json())
      .then((j: { active?: boolean; endsAt?: number | null; seatsLeft?: number }) =>
        setLaunch({ active: !!j.active, endsAt: Number(j.endsAt) || 0, seatsLeft: Number(j.seatsLeft ?? LAUNCH.spots) }))
      .catch(() => {});
    // free-user conversion email (server dedupes; paid/opted-out skipped)
    if (propsProfileId) {
      fetch('/api/email/event', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: propsProfileId, event: 'paywall' }),
      }).catch(() => {});
    }
    return () => clearInterval(t);
  }, []);

  const spotsPct = Math.min(96, Math.round((sc.claimed / sc.totalSpots) * 100));
  const lifetimePct = Math.min(96, Math.round((sc.lifetimeClaimed / sc.lifetimeSpots) * 100));
  const R = offersForCountry(country); // region-aware prices (LKR for Sri Lanka)
  const o = R[offer];

  // Poll for the entitlement while the user pays in the OTHER tab — the
  // app unlocks here automatically (webhook or the return-tab's verify).
  const pollPaid = (pid: string) => {
    const t0 = Date.now();
    const tick = async () => {
      try {
        const j = await fetch(`/api/plan?profileId=${pid}`).then((r) => r.json());
        if (j?.profile?.isPaid) { onPaid(); return; }
      } catch { /* keep watching */ }
      if (Date.now() - t0 < 15 * 60_000) setTimeout(tick, 4000);
    };
    setTimeout(tick, 6000);
  };

  const handleCheckout = async () => {
    setErr(null);
    // Session resolution — never bounce a real user back to the assessment:
    // 1) the profile this view was rendered with, 2) localStorage,
    // 3) the SERVER session (30d pa_user cookie survives tab abandonment,
    //    browser restarts and cleared storage in private mode).
    let profileId: string | null = propsProfileId ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!profileId) {
      try {
        const me = await fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json());
        if (me?.session?.kind === 'bound' && me.session.profile?.id) profileId = me.session.profile.id;
      } catch { /* offline — fall through */ }
    }
    if (!profileId) { setErr('Session lost — please sign in again.'); return; }
    window.localStorage.setItem('ai-diet-architect-profile', profileId); // re-persist
    setCheckout('redirecting');
    void import('@/lib/campaign').then((c) => c.track('stripe_checkout_start', { plan: offer }));
    // open synchronously (inside the click) so popup blockers allow it
    const win = window.open('', '_blank');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId, plan: offer }),
      });
      const j = await res.json();
      if (j.error) throw new Error(j.error);
      if (j.mode === 'live' && j.checkoutUrl) {
        if (win) {
          win.location.href = j.checkoutUrl; // hosted Stripe → Apple/Google Pay enabled
          setCheckout('processing'); // this tab stays open and auto-unlocks
          pollPaid(profileId);
        } else {
          window.location.href = j.checkoutUrl; // popup blocked → same window
        }
        return;
      }
      win?.close();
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
  const priceLabel = R[offer].priceLabel;

  return (
    <div className="god-root min-h-[100dvh] flex flex-col">
      {/* ── REVEAL HERO ── */}
      <section className="relative pt-14 pb-10 px-4 sm:px-6 text-center overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#C8F169]/12 to-transparent pointer-events-none" />
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/8 px-4 py-1.5 text-xs text-[#C9F5DB] font-semibold tracking-wide mb-5">
            <Sparkles className="h-3.5 w-3.5" /> {preview?.engine === 'ai' ? 'AI ENGINE · PLAN GENERATED & AUDITED' : 'ENGINE · PLAN GENERATED & AUDITED'}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {firstName ? `${firstName}, your` : 'Your'} 7-Day Plate Architect Plan<br /><span className="god-text-gold">is Ready.</span>
          </h1>
          <p className="mt-4 text-white/50 text-sm sm:text-base max-w-xl mx-auto">
            {preview?.insight ?? 'Your personalized plan has been architected from your answers and Deep Scan signals.'}
          </p>
          {preview?.weatherNote && (
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#C9F5DB]">
              <CloudSun className="h-3.5 w-3.5" /> {preview.weatherNote}
            </div>
          )}
          {audit && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#C8F169]/40 bg-[#C8F169]/8 px-4 py-1.5 text-xs text-[#C8F169] font-semibold">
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
                      <div className="text-[10px] uppercase tracking-widest text-[#8FE8B0]/80 font-bold">{m.slot}</div>
                      <div className="font-semibold text-sm truncate">{m.name}</div>
                    </div>
                    <div className="ml-auto text-right text-xs text-white/45 shrink-0">
                      <div className="text-[#C8F169] font-bold">{m.calories} kcal</div>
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
            <div className="rounded-2xl bg-black/60 border border-[#C8F169]/40 backdrop-blur-sm px-6 py-4 flex flex-col items-center gap-2 god-glow-pulse">
              <Lock className="h-6 w-6 text-[#C8F169]" />
              <span className="text-sm font-semibold">Plan locked — one step left</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── DUAL OFFER ── */}
      <section className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#C8F169] uppercase">
            <Flame className="h-4 w-4" /> Founding offers — pick your side of history
          </div>
        </div>

        {/* ── 48-HOUR LAUNCH CARD (server-gated; disappears when expired/sold out) ── */}
        {launch?.active && (
          <button type="button" onClick={() => setPicked('launch')}
            className={`w-full text-left rounded-3xl p-5 border transition-all relative overflow-hidden mb-3 ${offer === 'launch' ? 'border-[#C8F169]/80 bg-[#C8F169]/10 shadow-[0_0_40px_rgba(200,241,105,0.2)]' : 'border-[#C8F169]/40 bg-[#C8F169]/[0.04] hover:border-[#C8F169]/60'}`}>
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C8F169] uppercase">
              <Flame className="h-3.5 w-3.5" /> {R.launch.badge}
              <span className="ml-auto normal-case tracking-normal text-[11px] font-bold tabular-nums">
                ⏳ {launchLeftHh}:{launchLeftMm}:{launchLeftSs}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-4xl font-black god-text-gold">{R.launch.priceLabel}</span>
              <span className="text-white/35 text-sm">once · forever</span>
              <span className="ml-auto text-white/25 line-through text-sm">{R.lifetime.priceLabel}</span>
            </div>
            <div className="mt-1 text-[11px] text-white/40">{R.launch.subline}</div>
            <div className="mt-3 h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7CB23D] to-[#C8F169]"
                style={{ width: `${Math.min(96, Math.round(((LAUNCH.spots - launch.seatsLeft) / LAUNCH.spots) * 100))}%` }} />
            </div>
            <div className="mt-1.5 text-[10px] text-white/35">
              {launch.seatsLeft} of {LAUNCH.spots} launch seats left · price returns to {R.lifetime.priceLabel} after the window
            </div>
          </button>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* monthly / runner card */}
          <button type="button" onClick={() => setPicked(runnerLive ? 'runner' : 'monthly')}
            className={`text-left rounded-3xl p-5 border transition-all ${offer === (runnerLive ? 'runner' : 'monthly') ? 'border-[#8FE8B0]/60 bg-[#8FE8B0]/8 shadow-[0_0_30px_rgba(143,232,176,0.12)]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'}`}>
            {runnerLive ? (
              <>
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                  <Zap className="h-3.5 w-3.5 text-[#C9F5DB]" /> {R.runner.name}
                  <span className="ml-auto normal-case tracking-normal text-[10px] font-bold text-[#C8F169] tabular-nums">
                    ⏳ {runnerLeftHh}:{runnerLeftMm}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-black">{R.runner.priceLabel}</span>
                  <span className="text-white/35 text-sm">{R.runner.cadence}</span>
                  <span className="ml-auto text-white/25 line-through text-sm">{R.runner.anchor}</span>
                </div>
                <div className="mt-1 text-[11px] text-white/40">{R.runner.subline}</div>
                <div className="mt-3 h-1.5 rounded-full bg-white/8 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#00b0c4] to-[#8FE8B0]"
                    style={{ width: `${Math.min(96, Math.round(((sc.runnerClaimed ?? 0) / RUNNER.spots) * 100))}%` }} />
                </div>
                <div className="mt-1.5 text-[10px] text-white/35">
                  {Math.max(0, RUNNER.spots - (sc.runnerClaimed ?? 0))} of {RUNNER.spots} runner spots left · track offer
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C9F5DB] uppercase">
                  <Zap className="h-3.5 w-3.5" /> Founder Membership
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-black">{R.monthly.priceLabel}</span>
                  <span className="text-white/35 text-sm">{R.monthly.cadence}</span>
                  <span className="ml-auto text-white/25 line-through text-sm">{R.monthly.anchor}</span>
                </div>
                <div className="mt-1 text-[11px] text-white/40">{R.monthly.discountPct}% off · locked for life · cancel anytime</div>
                <div className="mt-3 h-1.5 rounded-full bg-white/8 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#00b0c4] to-[#8FE8B0]" style={{ width: `${spotsPct}%` }} />
                </div>
                <div className="mt-1.5 text-[10px] text-white/35">{sc.spotsLeft} of {sc.totalSpots} founding spots left</div>
              </>
            )}
          </button>

          {/* ── CHAMPION ANNUAL (2026-11) — one yearly charge, honest savings math ── */}
          <button type="button" onClick={() => setPicked('annual')}
            className={`text-left rounded-3xl p-5 border transition-all relative overflow-hidden ${offer === 'annual' ? 'border-[#C8F169]/70 bg-[#C8F169]/8 shadow-[0_0_35px_rgba(200,241,105,0.15)]' : 'border-[#C8F169]/30 bg-[#C8F169]/[0.03] hover:border-[#C8F169]/60'}`}>
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C8F169] uppercase">
              <Star className="h-3.5 w-3.5" /> {R.annual.name}
              <span className="ml-auto normal-case tracking-normal text-[9px] font-bold text-[#0A2415] bg-[#C8F169] rounded-full px-2 py-0.5">
                {R.annual.discountPct}% OFF
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-4xl font-black god-text-gold">{R.annual.priceLabel}</span>
              <span className="text-white/35 text-sm">{R.annual.cadence}</span>
              <span className="ml-auto text-white/25 line-through text-sm">{R.annual.anchor}</span>
            </div>
            <div className="mt-1 text-[11px] text-white/40">{R.annual.subline}</div>
            <div className="mt-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] text-white/50">
              12 months of the full engine — audited plans, coach, swaps, weather sync
            </div>
            <div className="mt-1.5 text-[10px] text-[#C8F169]/80 font-semibold">★ {R.annual.badge}</div>
          </button>

          {/* lifetime card */}
          <button type="button" onClick={() => setPicked('lifetime')}
            className={`text-left rounded-3xl p-5 border transition-all relative overflow-hidden ${offer === 'lifetime' ? 'border-[#C8F169]/70 bg-[#C8F169]/8 shadow-[0_0_35px_rgba(200,241,105,0.15)]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'}`}>
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C8F169] uppercase">
              <Crown className="h-3.5 w-3.5" /> Lifetime Founder
              <span className="ml-auto normal-case tracking-normal text-[10px] font-semibold text-white/50">BEST VALUE</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-4xl font-black god-text-gold">{R.lifetime.priceLabel}</span>
              <span className="text-white/35 text-sm">once</span>
              <span className="ml-auto text-white/25 line-through text-sm">{R.lifetime.anchor}</span>
            </div>
            <div className="mt-1 text-[11px] text-white/40 flex items-center gap-1">
              <InfinityIcon className="h-3 w-3" /> pay once · never again · all future modules included
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7CB23D] to-[#C8F169]" style={{ width: `${lifetimePct}%` }} />
            </div>
            <div className="mt-1.5 text-[10px] text-white/35">{sc.lifetimeSpotsLeft} of {sc.lifetimeSpots} lifetime seats left</div>
          </button>
        </div>

        {/* selected-offer summary + CTA */}
        <motion.div key={offer} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}
          className="god-panel god-panel-gold rounded-3xl p-6 mt-4 relative overflow-hidden">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-full bg-[#C8F169]/15 border border-[#C8F169]/40 h-10 w-10 flex items-center justify-center shrink-0">
              {offer === 'lifetime' || offer === 'launch' ? <Crown className="h-5 w-5 text-[#C8F169]" /> : <Zap className="h-5 w-5 text-[#C8F169]" />}
            </div>
            <div>
              <div className="font-bold text-sm">{o.name} — {o.priceLabel} {o.cadence}</div>
              <div className="text-xs text-white/45 mt-0.5">{o.subline}</div>
            </div>
            {(offer === 'lifetime' || offer === 'launch') && (
              <div className="ml-auto text-right text-[11px] text-white/45 shrink-0 hidden sm:block">
                monthly would cost<br /><b className="text-white/75">{o.valueLine ?? `$${monthlyCostOverYears(5)} over 5 years`}</b>
              </div>
            )}
          </div>

          <Button onClick={handleCheckout} disabled={checkout !== 'idle'}
            className="god-btn-gold w-full h-14 rounded-2xl font-bold text-base disabled:opacity-60">
            {checkout === 'idle' && <>
              Unlock My Plan — {(offer === 'lifetime' || offer === 'launch')
                ? `${R[offer].priceLabel} once, forever`
                : offer === 'annual'
                  ? `${R.annual.priceLabel} for 12 months — best value`
                  : `${R[offer].priceLabel}${R[offer].cadence.includes('month') || R[offer].cadence.includes('මාසය') ? '/mo' : ''} locked`}
            </>}
            {checkout === 'redirecting' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening secure checkout…</>}
            {checkout === 'processing' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Waiting for payment — finish in the new window…</>}
            {checkout === 'success' && <><Check className="mr-2 h-5 w-5" /> Payment confirmed!</>}
          </Button>
          {checkout === 'processing' && (
            <p className="text-[11px] text-white/40 mt-2">
              Checkout opened in a new tab. Your plan unlocks here automatically the moment payment completes.
            </p>
          )}
          {country === 'Sri Lanka' && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-left">
              <button type="button" onClick={() => setShowBank(!showBank)}
                className="w-full flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-white transition-colors">
                <Landmark className="h-4 w-4 text-[#C8F169]" />
                බැංකු මාරුවෙන් ගෙවන්න · Pay by Bank Transfer
                <span className="ml-auto text-white/30 text-xs">{showBank ? '−' : '+'}</span>
              </button>
              {showBank && (
                <div className="mt-3 text-xs text-white/60 space-y-2">
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    <span className="text-white/35">Account Name</span><b className="text-white/85">Geniuzlab (Pvt) Ltd</b>
                    <span className="text-white/35">Bank</span><b className="text-white/85">Sampath Bank</b>
                    <span className="text-white/35">Branch</span><b className="text-white/85">Colombo Super Branch</b>
                    <span className="text-white/35">Account No.</span><b className="text-white/85 tabular-nums">1117 1400 4889</b>
                    <span className="text-white/35">Type</span><span>Business Savings</span>
                    <span className="text-white/35">Amount</span><b className="text-[#C8F169]">{R[offer].priceLabel}{offer === 'monthly' || offer === 'runner' ? '/මාසය' : offer === 'annual' ? '/වසරකට' : ''}</b>
                    <span className="text-white/35">Reference (Ref)</span><b className="text-[#C9F5DB] break-all">{email ?? 'your email'}</b>
                  </div>
                  <ol className="list-decimal pl-4 space-y-1 pt-1 text-white/55">
                    <li>ඉහත ගිණුමට මුදල මාරු කරන්න — Ref ලෙස ඔබේ email ලියන්න.</li>
                    <li>Receipt screenshot එක WhatsApp <b className="text-white/80">071 957 7777</b> අංකයට යවන්න.</li>
                    <li>පැය 24ක් ඇතුළත ඔබේ ගිණුම {(offer === 'lifetime' || offer === 'launch') ? 'Lifetime' : 'Pro'} ලෙස upgrade වේ.</li>
                  </ol>
                  <a
                    href={`https://wa.me/9471957777?text=${encodeURIComponent(`Hi! Here's my bank-transfer slip for Plate Architect.${email ? ` Ref email: ${email}.` : ''}${propsProfileId ? ` Profile: ${propsProfileId}.` : ''} Plan: ${R[offer].name} — ${R[offer].priceLabel}${offer === 'monthly' || offer === 'runner' ? '/mo' : offer === 'annual' ? '/yr' : ' once'}.`)}`}
                    target="_blank" rel="noopener noreferrer"
                    onClick={() => void import('@/lib/campaign').then((c) => c.track('whatsapp_click', { placement: 'paywall_bank', plan: offer }))}
                    data-wa-slip="1"
                    className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-black transition-transform hover:scale-[1.01]"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a12 12 0 0 1-4.9-3.1 10 10 0 0 1-2-3.3c-.2-.7 0-1.3.3-1.7l.6-.7c.2-.2.5-.2.7-.2h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1 1.4 1.7 1.9.5.4 1 .7 1.6.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.3.4.5.1.3 0 .8-.1 1Z"/></svg>
                    Upload Receipt via WhatsApp (071 957 7777) — one tap
                  </a>
                  <p className="text-white/30 text-[10px]">Transfer to the account above, put your email as the payment reference, and WhatsApp the slip to 071 957 7777 — we upgrade your account within 24 hours.</p>
                </div>
              )}
            </div>
          )}
          {err && <div className="text-red-400 text-xs text-center mt-2">{err}</div>}
          {country === 'Sri Lanka' && (
            <p className="mt-2 text-center text-[10px] text-white/35">
              ගෙවීම ඩොලර් වලින් සිදු වේ — {R.monthly.priceLabel} ≈ {formatUsd(R.monthly.price)}/මාසය · {R.lifetime.priceLabel} ≈ {formatUsd(R.lifetime.price)} (ජීවිත කාලික)
              {offer === 'launch' && <> · launch {R.launch.priceLabel} ≈ {formatUsd(R.launch.price)}</>}
              {offer === 'runner' && <> · ඔබේ runner මිල {R.runner.priceLabel} ≈ {formatUsd(R.runner.price)}/මාසය (ලොක් වී ඇත: {runnerLeftHh}:{runnerLeftMm})</>}.
              දේශීය ඩෙබිට්/ක්‍රෙඩිට් කාඩ්පත්වලින් ඩොලර් ගෙවීම් කළ හැකිය.
            </p>
          )}

          <p className="mt-3 text-center text-[10px] text-white/30 leading-relaxed">
            Plans are AI-generated and verified by our AI Audit Engine. This is general nutrition information,
            not medical advice. See our{' '}
            <a href="/disclaimer" className="underline underline-offset-2 hover:text-white/50">disclaimer</a>,
            {' '}<a href="/terms" className="underline underline-offset-2 hover:text-white/50">terms</a> and{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-white/50">privacy policy</a>.
          </p>

          <div className="flex items-center justify-center gap-4 mt-3 text-[11px] text-white/40">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-[#8FE8B0]" /> Stripe secured</span>
            <span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-[#8FE8B0]" /> Apple Pay · Google Pay</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#8FE8B0]" /> 30-day money-back</span>
          </div>
        </motion.div>

        {/* value stack */}
        <div className="grid sm:grid-cols-3 gap-3 mt-6">
          {[
            { icon: BadgeCheck, t: 'Audited before delivery', d: `${AUDIT_GATE_COUNT} checks + adversarial AI review` },
            { icon: CloudSun, t: 'Daily weather picks', d: 'Cooling vs warming, auto-updated' },
            { icon: Star, t: 'Full recipe unlock', d: 'Local dishes, ingredients in your units' },
          ].map((v) => (
            <div key={v.t} className="god-panel rounded-2xl p-4 text-center">
              <v.icon className="h-5 w-5 text-[#C8F169] mx-auto mb-2" />
              <div className="text-sm font-semibold">{v.t}</div>
              <div className="text-xs text-white/40 mt-1">{v.d}</div>
            </div>
          ))}
        </div>

        <button onClick={() => {
      if (propsProfileId) {
        fetch('/api/email/event', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId: propsProfileId, event: 'decline' }),
        }).catch(() => {});
      }
      onExit();
    }} className="block mx-auto mt-6 text-xs text-white/25 hover:text-white/50 transition-colors underline underline-offset-4">
          No thanks — I&apos;ll keep my generic $0 template (my plan expires in 24h)
        </button>
      </section>

      {/* DEMO payment sheet (when Stripe keys are absent) */}
      <Dialog open={showDemoDialog} onOpenChange={() => {}}>
        <DialogContent className="god-panel bg-[#0C2115] border-white/10 max-w-sm rounded-3xl" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-center font-display">Secure Checkout</DialogTitle>
          </DialogHeader>
          <p className="sr-only">Confirm your Plate Architect {offer === 'lifetime' ? 'lifetime founder' : 'founder subscription'} payment</p>
          <div className="space-y-4 pt-1">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-white/60">Plate Architect · {o.name}</span>
                <span className="font-bold">{priceLabel}</span>
              </div>
              <div className="flex justify-between text-xs text-white/35">
                <span>{offer === 'lifetime' ? 'One-time payment · lifetime access' : 'Billed monthly · cancel anytime'}</span>
                <span>{offer === 'lifetime' ? `${o.anchor} value` : `${R[offer].discountPct}% off applied`}</span>
              </div>
            </div>
            <div className="rounded-xl god-stripe-badge h-11 flex items-center justify-center gap-2 text-white text-sm font-semibold">
              <Zap className="h-4 w-4" /> Pay with Apple Pay / Google Pay
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-[11px] text-white/40">
              <div className="rounded-lg border border-white/10 py-2">💳 Card</div>
              <div className="rounded-lg border border-white/10 py-2">🔗 Link</div>
            </div>
            <div className="text-center text-xs text-[#C9F5DB] flex items-center justify-center gap-2">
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
