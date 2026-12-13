'use client';

// ═══════════════════════════════════════════════════════════════
// PAYWALL — Founder Year-End Special, three plans, LKR only.
//   · Founder Annual Rs 14,900/yr (standard Rs 51,800, ends
//     31 Dec 2026 23:59 Colombo, renewal locked at Rs 14,900
//     while continuously active)
//   · Lifetime Rs 68,705 once · Monthly Rs 3,280/mo
// Display === charge. No seat counters. Selected plan persists via
// ?plan= + localStorage pa_selected_plan (landing → paywall).
// Bank transfer: Sampath Kirulapona, Geniuzlab 111714004889,
// stable reference PA-2026-XXXXXX derived from the profile id.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  BadgeCheck, Check, Clock, CloudSun, Crown, Infinity as InfinityIcon, Landmark,
  Loader2, Lock, ShieldCheck, Sparkles, Star, Zap,
} from 'lucide-react';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';
import type { AuditReport, MealType, ScarcityInfo } from '@/lib/types';
import { foodImage } from '@/lib/food-images';
import { OFFER, OFFERS, bankReferenceFor, isPublicPlan, type PublicPlan } from '@/lib/pricing';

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
  /** @deprecated seat counters retired; accepted and ignored. */
  scarcity?: ScarcityInfo | null;
  onPaid: () => void;
  onExit: () => void;
  profileId?: string | null;
  firstName?: string | null;
  country?: string | null;
  email?: string | null;
}

type CheckoutState = 'idle' | 'redirecting' | 'processing' | 'success';

const PLAN_ORDER: PublicPlan[] = ['monthly', 'annual', 'lifetime'];
const PLAN_ICONS = { monthly: Zap, annual: Star, lifetime: Crown } as const;

export default function StripePaywall({ preview, onPaid, onExit, profileId: propsProfileId, firstName, email }: Props) {
  const [picked, setPicked] = useState<PublicPlan | null>(null);
  const [checkout, setCheckout] = useState<CheckoutState>('idle');
  const [showDemoDialog, setShowDemoDialog] = useState(false);
  const [showBank, setShowBank] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Preserved plan: ?plan= wins, then localStorage from the landing.
  // Read as an external-store snapshot (server snapshot null, so
  // hydration starts from Founder Annual, then the preserved plan).
  const subscribeNoop = () => () => {};
  const preservedPlan = useSyncExternalStore(
    subscribeNoop,
    () => {
      try {
        const fromQuery = new URLSearchParams(window.location.search).get('plan');
        if (isPublicPlan(fromQuery)) return fromQuery;
        const fromStore = window.localStorage.getItem('pa_selected_plan');
        return isPublicPlan(fromStore) ? fromStore : null;
      } catch { return null; }
    },
    () => null,
  );
  const storedProfileId = useSyncExternalStore(
    subscribeNoop,
    () => { try { return window.localStorage.getItem('ai-diet-architect-profile'); } catch { return null; } },
    () => null,
  );
  const offer: PublicPlan = picked ?? preservedPlan ?? 'annual';

  useEffect(() => {
    if (propsProfileId) {
      fetch('/api/email/event', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: propsProfileId, event: 'paywall' }),
      }).catch(() => {});
    }
  }, [propsProfileId]);

  const pick = (plan: PublicPlan) => {
    setPicked(plan);
    try { window.localStorage.setItem('pa_selected_plan', plan); } catch { /* ignore */ }
  };

  const o = OFFERS[offer];
  const bankProfileId = propsProfileId ?? storedProfileId;
  const bankReference = bankProfileId ? bankReferenceFor(bankProfileId) : 'PA-2026-XXXXXX';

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
    let profileId: string | null = propsProfileId ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!profileId) {
      try {
        const me = await fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json());
        if (me?.session?.kind === 'bound' && me.session.profile?.id) profileId = me.session.profile.id;
      } catch { /* offline — fall through */ }
    }
    if (!profileId) { setErr('Session lost — please sign in again.'); return; }
    window.localStorage.setItem('ai-diet-architect-profile', profileId);
    try { window.localStorage.setItem('pa_selected_plan', offer); } catch { /* ignore */ }
    setCheckout('redirecting');
    void import('@/lib/campaign').then((c) => c.track('stripe_checkout_start', { plan: offer }));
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
          win.location.href = j.checkoutUrl;
          setCheckout('processing');
          pollPaid(profileId);
        } else {
          window.location.href = j.checkoutUrl;
        }
        return;
      }
      win?.close();
      setShowDemoDialog(true);
      setCheckout('processing');
      await new Promise((r) => setTimeout(r, 2200));
      setShowDemoDialog(false);
      setCheckout('success');
      setTimeout(onPaid, 900);
    } catch (e) {
      win?.close();
      setCheckout('idle');
      setErr(e instanceof Error ? e.message : 'Checkout failed');
    }
  };

  const audit = preview?.audit ?? null;
  const priceLabel = o.priceLabel;
  const ctaLabel =
    offer === 'annual' ? `Get Founder Annual — ${o.priceLabel}/yr`
    : offer === 'lifetime' ? `Get Lifetime — ${o.priceLabel} once`
    : `Get Monthly — ${o.priceLabel}/mo`;

  return (
    <div className="god-root min-h-[100dvh] flex flex-col">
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
            </motion.div>
          )}
        </motion.div>
      </section>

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
                  + {preview.lockedDays} more days · full recipes &amp; macro tracker inside
                </div>
              )}
            </div>
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-2xl bg-black/60 border border-[#C8F169]/40 backdrop-blur-sm px-6 py-4 flex flex-col items-center gap-2 god-glow-pulse">
              <Lock className="h-6 w-6 text-[#C8F169]" />
              <span className="text-sm font-semibold">Plan locked — one step left</span>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#C8F169] uppercase">
            <Star className="h-4 w-4" /> {OFFER.campaignName} · Ends {OFFER.endsAtLabel}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {PLAN_ORDER.map((plan) => {
            const card = OFFERS[plan];
            const Icon = PLAN_ICONS[plan];
            const selected = offer === plan;
            return (
              <button key={plan} type="button" onClick={() => pick(plan)} aria-pressed={selected}
                className={`text-left rounded-3xl p-5 border transition-all relative overflow-hidden ${selected ? 'border-[#C8F169]/70 bg-[#C8F169]/8 shadow-[0_0_35px_rgba(200,241,105,0.15)]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'}`}>
                {plan === 'annual' && <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />}
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C8F169] uppercase">
                  <Icon className="h-3.5 w-3.5" /> {card.name}
                  {card.discountPct ? (
                    <span className="ml-auto normal-case tracking-normal text-[9px] font-bold text-[#0A2415] bg-[#C8F169] rounded-full px-2 py-0.5">
                      {card.discountPct}% OFF
                    </span>
                  ) : null}
                </div>
                <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                  <span className="font-display text-3xl font-black god-text-gold">{card.priceLabel}</span>
                  <span className="text-white/35 text-sm">{card.cadence}</span>
                  {card.anchor && <span className="ml-auto text-white/25 line-through text-sm">{card.anchor}</span>}
                </div>
                <div className="mt-1 text-[11px] text-white/40">{card.subline}</div>
                {plan === 'lifetime' && (
                  <div className="mt-1 text-[11px] text-white/40 flex items-center gap-1">
                    <InfinityIcon className="h-3 w-3" /> pay once · never again
                  </div>
                )}
                <div className="mt-2 text-[10px] text-[#C8F169]/80 font-semibold">{card.badge}</div>
              </button>
            );
          })}
        </div>

        <motion.div key={offer} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}
          className="god-panel god-panel-gold rounded-3xl p-6 mt-4 relative overflow-hidden">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-full bg-[#C8F169]/15 border border-[#C8F169]/40 h-10 w-10 flex items-center justify-center shrink-0">
              {offer === 'lifetime' ? <Crown className="h-5 w-5 text-[#C8F169]" /> : <Zap className="h-5 w-5 text-[#C8F169]" />}
            </div>
            <div>
              <div className="font-bold text-sm">{o.name} — {o.priceLabel} {o.cadence}</div>
              <div className="text-xs text-white/45 mt-0.5">{o.subline}</div>
            </div>
          </div>

          <ul className="mb-4 space-y-1.5 text-sm text-white/75">
            {o.perks.map((perk) => (
              <li key={perk} className="flex items-start gap-2">
                <Check className="h-4 w-4 text-[#C8F169] mt-0.5 shrink-0" /> {perk}
              </li>
            ))}
          </ul>

          <div className="mb-4 space-y-2 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs leading-relaxed text-white/65">
            <p><strong className="text-white/85">Renewal:</strong> {o.renewalNote}</p>
            <p><strong className="text-white/85">Guarantee:</strong> {o.guaranteeNote}</p>
          </div>

          <Button onClick={handleCheckout} disabled={checkout !== 'idle'}
            className="god-btn-gold w-full h-14 rounded-2xl font-bold text-base disabled:opacity-60">
            {checkout === 'idle' && ctaLabel}
            {checkout === 'redirecting' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening secure checkout…</>}
            {checkout === 'processing' && <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Waiting for payment — finish in the new window…</>}
            {checkout === 'success' && <><Check className="mr-2 h-5 w-5" /> Payment confirmed!</>}
          </Button>
          {checkout === 'processing' && (
            <p className="text-[11px] text-white/40 mt-2">
              Checkout opened in a new tab. Your plan unlocks here automatically the moment payment completes.
            </p>
          )}

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-left">
            <button type="button" onClick={() => setShowBank(!showBank)}
              className="w-full flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-white transition-colors">
              <Landmark className="h-4 w-4 text-[#C8F169]" />
              In Sri Lanka? Pay by Bank Transfer · බැංකු මාරුවෙන් ගෙවන්න
              <span className="ml-auto text-white/30 text-xs">{showBank ? '−' : '+'}</span>
            </button>
            {showBank && (
              <div className="mt-3 text-xs text-white/60 space-y-3">
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  <span className="text-white/35">Bank</span><b className="text-white/85">Sampath Bank, Kirulapona</b>
                  <span className="text-white/35">Account Name</span><b className="text-white/85">Geniuzlab</b>
                  <span className="text-white/35">Account No.</span><b className="text-white/85 tabular-nums">111714004889</b>
                  <span className="text-white/35">Amount</span><b className="text-[#C8F169]">{o.priceLabel}{offer === 'monthly' ? '/month' : offer === 'annual' ? '/year' : ' once'}</b>
                  <span className="text-white/35">Reference</span><b className="text-[#C9F5DB] break-all">{bankReference}</b>
                </div>
                <p className="text-white/55 leading-relaxed">
                  Transfer the exact amount and put <b className="text-white/85">{bankReference}</b> as the payment
                  reference, then send your slip on WhatsApp. We acknowledge within 15 minutes and activate your
                  account within 4 business hours (08:00–22:00 Colombo time). Your 30-day money-back guarantee
                  runs from activation.
                </p>
                <a
                  href={`https://wa.me/94729567777?text=${encodeURIComponent(`Hi! Here's my bank-transfer slip for PlateArchitect. Reference: ${bankReference}. Plan: ${o.name} — ${o.priceLabel}${offer === 'monthly' ? '/month' : offer === 'annual' ? '/year' : ' once'}.${email ? ` Email: ${email}.` : ''}`)}`}
                  target="_blank" rel="noopener noreferrer"
                  onClick={() => void import('@/lib/campaign').then((c) => c.track('whatsapp_click', { placement: 'paywall_bank', plan: offer }))}
                  data-wa-slip="1"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-black transition-transform hover:scale-[1.01]"
                >
                  Send slip via WhatsApp (+94 72 956 7777) — ref {bankReference}
                </a>
              </div>
            )}
          </div>
          {err && <div className="text-red-400 text-xs text-center mt-2">{err}</div>}

          <p className="mt-3 text-center text-[10px] text-white/30 leading-relaxed">
            Sri Lanka: bank transfer in Rs, or card. International: card via Stripe. Prices are in Sri Lankan rupees (LKR) — the price shown is the price charged; international cards are converted by your bank. Plans are AI-generated
            and verified by our AI Audit Engine. This is general nutrition information, not medical advice. See our{' '}
            <a href="/disclaimer" className="underline underline-offset-2 hover:text-white/50">disclaimer</a>,
            {' '}<a href="/terms" className="underline underline-offset-2 hover:text-white/50">terms</a> and{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-white/50">privacy policy</a>.
          </p>

          <div className="flex items-center justify-center gap-4 mt-3 text-[11px] text-white/40">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-[#8FE8B0]" /> Stripe secured · international cards</span>
            <span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-[#8FE8B0]" /> Apple Pay · Google Pay</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#8FE8B0]" /> 30-day money-back</span>
          </div>
        </motion.div>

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
          No thanks — I&apos;ll keep my generic template for now
        </button>
      </section>

      <Dialog open={showDemoDialog} onOpenChange={() => {}}>
        <DialogContent className="god-panel bg-[#0C2115] border-white/10 max-w-sm rounded-3xl" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-center font-display">Secure Checkout</DialogTitle>
          </DialogHeader>
          <p className="sr-only">Confirm your PlateArchitect {o.name} payment</p>
          <div className="space-y-4 pt-1">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-white/60">PlateArchitect · {o.name}</span>
                <span className="font-bold">{priceLabel}</span>
              </div>
              <div className="text-xs text-white/35">{o.renewalNote}</div>
            </div>
            <div className="text-center text-xs text-[#C9F5DB] flex items-center justify-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Confirming payment…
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
