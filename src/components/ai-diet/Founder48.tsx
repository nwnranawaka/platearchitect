'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import FounderBrand from './FounderBrand';
import MetaPixel from './MetaPixel';
import { captureUtm, track, utmQueryString } from '@/lib/campaign';
import { LAUNCH, LK_LIFETIME, LKR_PER_USD, formatLkr, formatUsd, LK_OFFERS, colomboStamp } from '@/lib/pricing';
import { RECIPE_COUNT } from '@/lib/audit-meta';
import { CINEMA, GALLERY } from '@/lib/cinema-images';

// ─────────────────────────────────────────────────────────────
// /lk/founder-48 — 48-HOUR FOUNDER LAUNCH (Sri Lanka first).
// Campaign-scoped brand: deep forest / warm cream / fresh lime.
// Acquisition mechanism = the free assessment (never payment first).
// Countdown + seats = SERVER truth from /api/launch-offer only.
// ─────────────────────────────────────────────────────────────

const SI_FONT = "'Noto Sans Sinhala', 'Nirmala UI', 'Iskoola Pota', system-ui, sans-serif";

// Sinhala below is composed ONLY from owner-supplied spec strings and
// fragments already shipped+verified on /lk (2026-09-16 audit lineage).
const MARQUEE = [
  'කොළ කැඳ', 'කිරිබත්', 'පරිප්පු', 'අම්බුල් තියල්', 'පොල් සම්බල්', 'රොටී', 'මුරුංගා කොළ',
  'වඩේ කුරුලු මස්', 'පිට්ටු', 'කොත්තු', 'දිවුල්', 'බත් ඇට', 'තිබ්බටු', 'කොස්', 'වටක්කා', 'ලුණු මීරිස්',
];

const COMPARE: { generic: string; ours: string; oursSi: string }[] = [
  { generic: 'One PDF for everyone', ours: 'Built from your 24 answers', oursSi: 'ප්‍රශ්න 24කට උත්තර දෙන්න' },
  { generic: 'Numbers you must trust', ours: 'Proven before delivery', oursSi: 'පරීක්ෂණ 29කින් තහවුරු කර ඇත' },
  { generic: 'Imported foods you can\u2019t buy', ours: 'From your own city', oursSi: 'ඔබේ නගරයේම ආහාරවලින් සකසයි' },
  { generic: 'Static file, day one forever', ours: 'Synced to your weather', oursSi: 'සජීවී කාලගුණ සමමුහුර්තය' },
  { generic: 'Guesswork macros', ours: 'NASM-standard math', oursSi: 'NASM ප්‍රමිතියේ ගණිතයෙන්' },
];

const STEPS = [
  { n: '01', t: 'Answer 24 questions', si: 'ප්‍රශ්න 24කට උත්තර දෙන්න', d: 'Goal, body, activity, food, preferences, routine — about 4 minutes.', siD: 'මිනිත්තු 4ක් පමණයි.' },
  { n: '02', t: 'AI architects your plan', si: 'AI ඔබේ වැඩසටහන සකසයි', d: 'Calories and macros computed to the NASM standard, synced to your city\u2019s live weather.', siD: 'NASM ප්‍රමිතියේ ගණිතයෙන්.' },
  { n: '03', t: '29 checks before delivery', si: 'පරීක්ෂණ 29කින් තහවුරු කර ඇත', d: 'A separate auditor re-checks every day — calorie floors, protein guards, allergies. You get the report.', siD: 'විභාග වාර්තාව ඔබටම ලැබේ.' },
  { n: '04', t: 'Swap, track, adapt', si: 'ආහාර මාරු කිරීම + දෛනික උපදේශක', d: 'Every swap is re-audited automatically — the plan stays compliant all week.', siD: 'සෑම දිනකම.' },
];

const WALKTHROUGH = [
  { img: CINEMA.board, t: 'Your AI nutrition board', si: 'ඔබේම AI පෝෂණ මණ්ඩලය', d: 'Architect · independent auditor · adapter — three intelligences, one plan.' },
  { img: CINEMA.audit, t: 'The 29-gate audit engine', si: 'AI විභාග යන්ත්‍රය', d: 'Every day of the plan must pass 29 automated checks before it reaches your screen.' },
  { img: CINEMA.appLife, t: 'A daily coach in your pocket', si: 'දිනපතා උපදේශකයා', d: 'Weather-synced picks, check-ins, photo logs, goal tracking.' },
];

const FAQ = [
  { q: 'ලංකාවේදීම ගන්න පුළුවන් ආහාර විතරද?', a: 'ඔබේ කැමැත්ත අනුව — ඇගයීමේදී දේශීය (කොළ කැඳ, කිරිබත්, පරිප්පු, අම්බුල් තියල්), මිශ්‍ර හෝ බටහිර ආහාර විලාසය තෝරාගන්න. වැඩසටහන ලැබුණාට පස්සේත් ඕනෑම ආහාරයක් තව එකකට මාරු කරගන්න පුළුවන්.' },
  { q: 'මේ වෛද්‍ය උපදෙස්ද?', a: 'නැත. සාමාන්‍ය පෝෂණ තොරතුරු පමණි — AI මගින් සකස් කර පරීක්ෂණ 29කින් තහවුරු කර ඇත. රෝගී තත්ත්වයක් ඇත්නම් වෛද්‍යවරයාගෙන් අසන්න.' },
  { q: 'ගෙවීම් කොහොමද?', a: 'ඩෙබිට් හෝ ක්‍රෙඩිට් කාඩ්පතකින් (ඩොලර් වලින්), නැත්නම් Sampath Bank බැංකු මාරුවෙන්. Stripe ආරක්ෂිත ගෙවීම් පද්ධතිය භාවිත වේ.' },
];

interface OfferState {
  active: boolean;
  reason: 'expired' | 'sold_out' | 'scheduled' | null;
  startsAt?: number | null;
  endsAt: number | null;
  seatsLeft: number;
  spots: number;
}

function pad(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

/** Live countdown chips — values computed by the parent from SERVER truth. */
function Countdown({ active, hh, mm, ss, compact = false }: { active: boolean; hh: string; mm: string; ss: string; compact?: boolean }) {
  if (!active) return null;
  return (
    <div className="flex items-center gap-3" aria-label="countdown">
      {!compact && <span className="text-xs font-bold text-[#FAF6EC]/60" style={{ fontFamily: SI_FONT }}>ඉතිරි වෙලාව</span>}
      <div className="flex gap-1.5 tabular-nums" data-countdown="1">
        {[hh, mm, ss].map((v, i) => (
          <span key={i} className={`${compact ? 'text-sm px-2 py-1' : 'text-lg sm:text-xl px-2.5 py-1.5'} rounded-lg bg-[#0B2E1F] font-black text-[#C8F169] ring-1 ring-[#C8F169]/25`} style={{ fontFamily: SI_FONT }}>
            {v}{i < 2 && <span className="sr-only">:</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The acquisition CTA — assessment first, never payment first. */
function PrimaryCta({ href, onCta, placement, label = 'START FREE ASSESSMENT', si = 'නොමිලේ ඇගයීම ආරම්භ කරන්න', className = '' }: {
  href: string; onCta: (placement: string) => void; placement: string; label?: string; si?: string; className?: string;
}) {
  return (
    <a
      href={href}
      onClick={() => onCta(placement)}
      data-cta={placement}
      className={`group inline-flex min-h-[56px] flex-col items-center justify-center rounded-2xl bg-[#C8F169] px-7 py-3 text-center shadow-[0_10px_40px_-12px_rgba(200,241,105,0.55)] transition-transform hover:scale-[1.02] active:scale-[0.99] ${className}`}
    >
      <span className="text-base sm:text-lg font-black tracking-tight text-[#0A2415]">{label}</span>
      <span className="text-xs sm:text-[13px] font-semibold text-[#0A2415]/75" style={{ fontFamily: SI_FONT }}>{si}</span>
    </a>
  );
}

export default function Founder48() {
  const [offer, setOffer] = useState<OfferState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [sticky, setSticky] = useState(false);
  const offerRef = useRef<HTMLDivElement | null>(null);
  const offerSeen = useRef(false);

  useEffect(() => {
    captureUtm();
    track('founder_page_view');
    void fetch('/api/launch-offer')
      .then((r) => r.json())
      .then((j: OfferState) => setOffer(j))
      .catch(() => setOffer({ active: false, reason: 'expired', endsAt: null, seatsLeft: 0, spots: LAUNCH.spots }));
    const onScroll = () => setSticky(window.scrollY > 480);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!offer?.active || !offer.endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [offer?.active, offer?.endsAt]);

  useEffect(() => {
    const el = offerRef.current;
    if (!el || offerSeen.current || !offer) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          offerSeen.current = true;
          track('founder_offer_view', { active: offer.active });
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [offer]);

  const cta = useCallback((placement: string) => {
    track('founder_cta_click', { placement });
  }, []);

  const ctaHref = `/?login=1&start=lk${utmQueryString()}`;
  const save = LK_LIFETIME.lkr - LAUNCH.lkr; // 98,150 − 14,900 = 83,250 (real configured prices)
  const msLeft = offer?.endsAt ? Math.max(0, offer.endsAt - now) : 0;
  const hh = pad(msLeft / 3_600_000);
  const mm = pad((msLeft % 3_600_000) / 60_000);
  const ss = pad((msLeft % 60_000) / 1000);
  const live = !!offer?.active;

  return (
    <div className="min-h-[100dvh] bg-[#FAF6EC] text-[#10241A]" style={{ fontFamily: SI_FONT }} lang="si">
      <MetaPixel />

      {/* ── header ── */}
      <header className="sticky top-0 z-30 border-b border-[#0B2E1F]/10 bg-[#FAF6EC]/90 backdrop-blur-md god-safe-top">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <FounderBrand variant="light" />
          <div className="flex items-center gap-3">
            <Countdown active={live} hh={hh} mm={mm} ss={ss} compact />
            <a
              href={ctaHref}
              onClick={() => cta('header')}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#0B2E1F] px-4 py-2.5 text-xs font-bold text-[#C8F169] transition-colors hover:bg-[#113A26]"
            >
              START FREE
            </a>
          </div>
        </div>
      </header>

      {/* ── hero ── */}
      <section className="relative overflow-hidden bg-[#07180F] text-[#FAF6EC]">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_20%_0%,rgba(11,46,31,0.9),transparent),radial-gradient(ellipse_60%_50%_at_100%_100%,rgba(200,241,105,0.08),transparent)]" />
        <div className="relative mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C8F169]/35 bg-[#C8F169]/10 px-4 py-1.5 text-xs font-bold text-[#C8F169]">
              FOUNDER LAUNCH · දින 15 · පළමු 500
            </div>
            <h1 className="text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              STOP GUESSING<br />WHAT TO EAT.
            </h1>
            <p className="mt-4 text-lg font-semibold text-[#C8F169] sm:text-xl">
              හැමදාම හිතනවද &lsquo;අද මොනවද කන්නේ?&rsquo;
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#FAF6EC]/70 sm:text-base">
              A 7-day meal plan engineered from your body, your city&rsquo;s food and your weather —
              audited by <b className="text-[#FAF6EC]">29 automated checks</b> before it ever reaches your plate.
            </p>
            <div className="mt-7">
              <PrimaryCta href={ctaHref} onCta={cta} placement="hero" />
            </div>
            <div className="mt-3.5 text-xs text-[#FAF6EC]/50">මිනිත්තු 4ක් · කාඩ්පතක් අවශ්‍ය නැත · ඇගයීම නොමිලේ</div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#FAF6EC]/45">
              <span>✓ පරීක්ෂණ 29ක්</span>
              <span>✓ NASM ප්‍රමිතිය</span>
              <span>✓ සජීවී කාලගුණ සමමුහුර්තය</span>
              <span>✓ වට්ටෝරු {RECIPE_COUNT}ක්</span>
            </div>
          </div>
          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] ring-1 ring-[#C8F169]/20 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)]">
              <img src="/marketing/founder-hero.png" alt="Plate Architect — engineered plate" width={836} height={470} className="block w-full" fetchPriority="high" />
            </div>
            {offer?.active && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                <Countdown active={live} hh={hh} mm={mm} ss={ss} />
                <div className="text-[11px] leading-tight text-[#FAF6EC]/60">
                  ඉතිරි ස්ථාන <span className="font-black text-[#C8F169] tabular-nums">{offer.seatsLeft}</span> / {offer.spots}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── comparison ── */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-3 text-center text-xs font-bold tracking-widest text-[#3E7048]">NOT ANOTHER GENERIC DIET PLAN</div>
        <h2 className="text-center text-2xl font-black tracking-tight sm:text-3xl">
          අනෙක් apps <span className="text-[#7A8B7D]">හදනවා</span>. අපේ එක <span className="text-[#2E7D32] underline decoration-[#C8F169] decoration-4 underline-offset-4">ඔප්පු කරයි</span>.
        </h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-[#10241A]/10 bg-[#F3EDDC] p-6">
            <div className="text-xs font-bold uppercase tracking-widest text-[#7A8B7D]">GENERIC PLAN</div>
            <ul className="mt-4 space-y-3.5">
              {COMPARE.map((c) => (
                <li key={c.generic} className="flex items-start gap-2.5 text-sm text-[#5C6B5E]">
                  <span aria-hidden className="mt-0.5 font-bold text-[#B04A3A]">✕</span>{c.generic}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative rounded-3xl bg-[#0B2E1F] p-6 text-[#FAF6EC] shadow-[0_30px_80px_-30px_rgba(11,46,31,0.7)]">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-widest text-[#C8F169]">PLATE ARCHITECT</div>
              <FounderBrand />
            </div>
            <ul className="mt-4 space-y-3.5">
              {COMPARE.map((c) => (
                <li key={c.ours} className="flex items-start gap-2.5 text-sm">
                  <span aria-hidden className="mt-0.5 font-bold text-[#C8F169]">✓</span>
                  <span>{c.ours} <span className="text-[#FAF6EC]/55">· {c.oursSi}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── how it works ── */}
      <section className="border-y border-[#10241A]/10 bg-[#F3EDDC]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="text-center text-2xl font-black tracking-tight sm:text-3xl">HOW IT WORKS · එය ක්‍රියා කරන ආකාරය</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-3xl bg-[#FAF6EC] p-5 ring-1 ring-[#10241A]/5">
                <div className="text-3xl font-black text-[#C8F169] [-webkit-text-stroke:1px_#2E7D32]">{s.n}</div>
                <h3 className="mt-2 font-bold">{s.t}</h3>
                <div className="text-xs font-semibold text-[#3E7048]">{s.si}</div>
                <p className="mt-2 text-sm leading-relaxed text-[#5C6B5E]">{s.d} <span className="text-[#7A8B7D]">{s.siD}</span></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── local food, global product ── */}
      <section className="bg-[#07180F] py-14 text-[#FAF6EC] sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <div className="text-xs font-bold tracking-widest text-[#C8F169]">GLOBAL TECH · LOCAL FOOD</div>
            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">ඔබේ නගරයේම ආහාරවලින් සකසයි</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#FAF6EC]/60">
              World-class engineering — plans built from foods actually sold in your city. No imported superfoods you can&rsquo;t buy.
            </p>
          </div>
        </div>
        <div className="relative mt-8 overflow-hidden border-y border-[#FAF6EC]/5 bg-[#0B2E1F]/60 py-3">
          <div className="god-marquee flex w-max items-center gap-8 whitespace-nowrap text-xs text-[#FAF6EC]/45">
            {[...MARQUEE, ...MARQUEE].map((dish, i) => (
              <span key={i} className="flex items-center gap-8">
                <span className="font-medium">{dish}</span>
                <span aria-hidden className="h-1 w-1 rounded-full bg-[#C8F169]/50" />
              </span>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-10 grid max-w-5xl gap-4 px-4 sm:grid-cols-3 sm:px-6">
          {GALLERY.map((g, i) => (
            <figure key={g.slot} className="relative overflow-hidden rounded-[1.75rem] ring-1 ring-[#FAF6EC]/10">
              <img src={g.src} alt={['උදේ ආහාරය', 'දවල් ආහාරය', 'රාත්‍රී ආහාරය'][i]} loading="lazy" width={640} height={800} className="block aspect-[4/5] w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-4">
                <span className="rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold text-[#C8F169] tabular-nums ring-1 ring-[#C8F169]/30 backdrop-blur-sm">{g.slot}</span>
                <div className="mt-2 text-sm font-semibold leading-snug text-[#FAF6EC]/90">
                  {['උදේ මහන්සිය නැති කරන උදේ ආහාරය', 'දවසේ මහන්සියට එරෙහිව සකසන දවස් ආහාරය', 'නින්දේදී සුවය දෙන රාත්‍රී ආහාරය'][i]}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── product walkthrough ── */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center">
          <div className="text-xs font-bold tracking-widest text-[#3E7048]">SEE WHAT YOU GET</div>
          <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">The product, before you pay a rupee</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#5C6B5E]">The assessment is free — you see your own numbers, targets and plan quality before any payment screen.</p>
        </div>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {WALKTHROUGH.map((w) => (
            <div key={w.t} className="overflow-hidden rounded-[1.75rem] bg-[#F3EDDC] ring-1 ring-[#10241A]/5">
              <img src={w.img} alt={w.t} loading="lazy" width={683} height={384} className="block aspect-[16/9] w-full object-cover" />
              <div className="p-5">
                <h3 className="font-bold">{w.t}</h3>
                <div className="text-xs font-semibold text-[#3E7048]">{w.si}</div>
                <p className="mt-2 text-sm leading-relaxed text-[#5C6B5E]">{w.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── founder offer ── */}
      <section id="offer" className="border-y border-[#10241A]/10 bg-[#F3EDDC] py-14 sm:py-20">
        <div ref={offerRef} className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#0B2E1F] p-6 text-[#FAF6EC] shadow-[0_50px_120px_-40px_rgba(11,46,31,0.8)] sm:p-10">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(200,241,105,0.12),transparent)]" />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold tracking-widest text-[#C8F169]">FOUNDER LIFETIME · {LK_OFFERS.launch.badge}</div>
                  <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl" style={{ fontFamily: SI_FONT }}>ජීවිත කාලික සාමාජිකත්වය</h2>
                </div>
                <FounderBrand />
              </div>

              {offer === null ? (
                <div className="mt-8 h-8 w-64 animate-pulse rounded-lg bg-[#FAF6EC]/10" aria-label="loading offer" />
              ) : offer.reason === 'scheduled' ? (
                // AUDIT 2026-11: honest pre-launch state — the window opens at
                // a REAL server timestamp, shown in Asia/Colombo. No fake timer.
                <div className="mt-8">
                  <div className="rounded-2xl border border-[#C8F169]/25 bg-[#07180F] px-5 py-4 text-sm text-[#FAF6EC]/80">
                    🎬 ආරම්භක ෆ්ලෑෂ් ඉක්මනින් — ජීවන කාලීන මිල <b className="text-[#C8F169]">{formatLkr(LAUNCH.lkr)}</b> (පළමු {offer.spots}ට)
                    {offer.startsAt ? <> {colomboStamp(offer.startsAt)} ට විවෘත වේ.</> : '.'}
                  </div>
                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <div className="text-xs font-bold tracking-widest text-[#FAF6EC]/50">LIFETIME · ජීවිත කාලික</div>
                      <div className="mt-1 text-3xl font-black tabular-nums">{formatLkr(LK_LIFETIME.lkr)}</div>
                    </div>
                    <a href={ctaHref} onClick={() => cta('offer_scheduled')} className="inline-flex min-h-[48px] items-center rounded-xl bg-[#C8F169] px-6 font-bold text-[#0A2415]">
                      START FREE
                    </a>
                  </div>
                </div>
              ) : offer.active ? (
                <>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C8F169]/25 bg-[#07180F] px-4 py-3.5">
                    <Countdown active={live} hh={hh} mm={mm} ss={ss} />
                    <div className="text-xs text-[#FAF6EC]/60">
                      ඉතිරි ස්ථාන <span className="font-black text-[#C8F169] tabular-nums">{offer.seatsLeft}</span> / {offer.spots}
                    </div>
                  </div>
                  {/* AUDIT: the real deadline in the market timezone — the
                     countdown is anchored to a disclosed wall-clock time */}
                  <div className="mt-1.5 text-[11px] text-[#FAF6EC]/40">
                    {offer.endsAt ? `අවසන්: ${colomboStamp(offer.endsAt)}` : ''}
                  </div>
                  <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <span className="text-5xl font-black tracking-tight text-[#C8F169] tabular-nums sm:text-6xl">{formatLkr(LAUNCH.lkr)}</span>
                    <span className="pb-1.5 text-lg text-[#FAF6EC]/40 line-through tabular-nums">{formatLkr(LK_LIFETIME.lkr)}</span>
                    <span className="mb-1.5 rounded-full bg-[#C8F169] px-3 py-1 text-xs font-black text-[#0A2415]">You save {formatLkr(save)}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#FAF6EC]/50">{LK_OFFERS.launch.cadence} · {LK_OFFERS.launch.subline}</div>
                  <ul className="mt-6 grid gap-2.5 text-sm sm:grid-cols-2">
                    {LK_OFFERS.launch.perks.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-[#FAF6EC]/80">
                        <span aria-hidden className="mt-0.5 font-bold text-[#C8F169]">✓</span>{p}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8">
                    <PrimaryCta href={ctaHref} onCta={cta} placement="offer_card" label="UNLOCK MY PLATE ARCHITECT" si="නොමිලේ Assessment එකෙන් ආරම්භ කරන්න" className="w-full" />
                    <div className="mt-3 text-center text-xs text-[#FAF6EC]/50">
                      Free assessment first — pay only after you&rsquo;ve seen your plan. · ඇගයීම නොමිලේ
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-8">
                  <div className="rounded-2xl border border-[#FAF6EC]/15 bg-[#07180F] px-5 py-4 text-sm text-[#FAF6EC]/75">
                    {offer.reason === 'sold_out'
                      ? 'All 500 founder seats have been claimed. The standard offers remain available.'
                      : 'This founder window has closed. The standard offers remain available.'}
                    <div className="mt-1 text-xs text-[#FAF6EC]/45" style={{ fontFamily: SI_FONT }}>දියත් කිරීමේ විශේෂ මිල අවසන් වී ඇත.</div>
                  </div>
                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <div className="text-xs font-bold tracking-widest text-[#FAF6EC]/50">LIFETIME · ජීවිත කාලික</div>
                      <div className="mt-1 text-3xl font-black tabular-nums">{formatLkr(LK_LIFETIME.lkr)}</div>
                    </div>
                    <a href={ctaHref} onClick={() => cta('offer_expired')} className="inline-flex min-h-[48px] items-center rounded-xl bg-[#C8F169] px-6 font-bold text-[#0A2415]">
                      START FREE
                    </a>
                  </div>
                </div>
              )}

              {/* bank transfer — the LK fallback that must never disappear */}
              <div className="mt-8 rounded-2xl border border-[#FAF6EC]/12 bg-[#07180F]/70 p-5 text-sm">
                <div className="mb-2 font-semibold">🏦 කාඩ්පතක් නැතිද? බැංකු මාරුවෙන් ගෙවන්න</div>
                <ol className="list-inside list-decimal space-y-1.5 text-[#FAF6EC]/65">
                  <li>Sampath Bank · Geniuzlab · Kirulapona Branch · ගිණුම් අංක <b className="text-[#FAF6EC] tabular-nums">1117 1400 4889</b></li>
                  <li>ඉහත ගිණුමට මුදල මාරු කරන්න — Ref ලෙස ඔබේ email ලියන්න.</li>
                  <li>
                    Receipt screenshot එක{' '}
                    <a
                      href="https://wa.me/94729567777"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => track('whatsapp_click', { placement: 'offer_bank' })}
                      className="font-bold text-[#C8F169] underline underline-offset-2"
                    >
                      WhatsApp +94 72 956 7777
                    </a>{' '}
                    අංකයට යවන්න.
                  </li>
                  <li>පැය 24ක් ඇතුළත ඔබේ ගිණුම Lifetime ලෙස upgrade වේ.</li>
                </ol>
                <a
                  href="https://wa.me/94729567777?text=Hi!%20I%27m%20sending%20my%20bank-transfer%20slip%20for%20the%20Plate%20Architect%20founder%20offer%20%28%E0%B6%BB%E0%B7%94%2014%2C900%29.%20My%20Ref%20email%3A%20"
                  target="_blank" rel="noopener noreferrer"
                  onClick={() => track('whatsapp_click', { placement: 'founder48_bank' })}
                  data-wa-slip="1"
                  className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-black transition-transform hover:scale-[1.01]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a12 12 0 0 1-4.9-3.1 10 10 0 0 1-2-3.3c-.2-.7 0-1.3.3-1.7l.6-.7c.2-.2.5-.2.7-.2h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1 1.4 1.7 1.9.5.4 1 .7 1.6.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.3.4.5.1.3 0 .8-.1 1Z"/></svg>
                  Send slip on WhatsApp — one click
                </a>
              </div>

              <p className="mt-5 text-center text-[11px] leading-relaxed text-[#FAF6EC]/40">
                ගෙවීම ඩොලර් වලින් — රු 14,900 ≈ {formatUsd(LAUNCH.usd)} (1 USD ≈ රු {LKR_PER_USD}) · දින 30ක මුදල් ආපසු ලබා දේ · Stripe ආරක්ෂිත ගෙවීම්
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── faq ── */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-center text-2xl font-black tracking-tight sm:text-3xl">නිතර අසන්නා ප්‍රශ්න</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-[#F3EDDC] p-4 ring-1 ring-[#10241A]/5">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 py-2 font-semibold">
                {f.q}
                <span aria-hidden className="text-lg text-[#7A8B7D] transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 py-1 text-sm leading-relaxed text-[#5C6B5E]">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 text-center">
          <PrimaryCta href={ctaHref} onCta={cta} placement="faq_bottom" />
        </div>
      </section>

      {/* ── footer ── */}
      <footer className="bg-[#07180F] py-10 text-center text-[#FAF6EC]/40">
        <div className="flex justify-center"><FounderBrand /></div>
        <div className="mt-4 text-xs">WHO · NASM ප්‍රමිතීන්ට අනුව · උපකාරයට WhatsApp <a href="https://wa.me/94729567777" target="_blank" rel="noopener noreferrer" className="font-bold text-[#FAF6EC]/70 hover:text-[#FAF6EC]">+94 72 956 7777</a></div>
        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs">
          <a href="/privacy" className="min-h-[44px] py-3 hover:text-[#FAF6EC]/80">රහස්‍යතා ප්‍රතිපත්තිය</a>
          <a href="/terms" className="min-h-[44px] py-3 hover:text-[#FAF6EC]/80">සේවා කොන්දේසි</a>
          <a href="/disclaimer" className="min-h-[44px] py-3 hover:text-[#FAF6EC]/80">වෛද්‍ය හා AI දැනුම්දීම</a>
          <a href="/lk" className="min-h-[44px] py-3 hover:text-[#FAF6EC]/80">platearchitect.com/lk</a>
        </div>
        <div className="mt-4 text-[11px] text-[#FAF6EC]/60">AI මගින් සකස් කරන ලද ආහාර වැඩසටහන් — වෛද්‍ය උපදෙස් නොවේ.</div>
        <div className="mt-2 text-[11px] text-[#FAF6EC]/60">© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
        <div className="mt-1 text-[11px] text-[#FAF6EC]/50">Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
      </footer>

      {/* ── sticky mobile CTA (post-hero) ── */}
      <div
        data-sticky-cta="1"
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#C8F169]/25 bg-[#0B2E1F]/95 px-4 backdrop-blur-md transition-transform duration-300 lg:hidden ${sticky ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))', paddingTop: '0.75rem' }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0 text-[#FAF6EC]" style={{ fontFamily: SI_FONT }}>
            <div className="truncate text-sm font-black text-[#C8F169] tabular-nums">{formatLkr(LAUNCH.lkr)} <span className="text-[#FAF6EC]/40 line-through">{formatLkr(LK_LIFETIME.lkr)}</span></div>
            <div className="truncate text-[10px] text-[#FAF6EC]/50">දින 15 · පළමු 500 · {offer?.active ? `${hh}:${mm}:${ss}` : '—'}</div>
          </div>
          <a
            href={ctaHref}
            onClick={() => cta('sticky_bar')}
            className="inline-flex min-h-[48px] shrink-0 items-center rounded-xl bg-[#C8F169] px-5 text-sm font-black text-[#0A2415]"
          >
            START FREE
          </a>
        </div>
      </div>
    </div>
  );
}
