'use client';

// ═══════════════════════════════════════════════════════════════
// LAUNCH POPUP — 48-hour flash offer (LKR 14,900 / $45.43 lifetime).
// Server-truth only: mounts hidden, fetches /api/launch-offer, and
// never renders when the window is expired or sold out. Frequency-
// capped at 2 shows/24h (localStorage). Mobile-first: bottom sheet,
// safe-area insets, 48px CTA, reduced-motion respected.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Flame, X } from 'lucide-react';
import { LAUNCH, LIFETIME, LK_LIFETIME, formatLkr, formatUsd } from '@/lib/pricing';

interface Props {
  region?: 'global' | 'lk';
  /** in-app routing (e.g. free dashboard → paywall view) */
  onCta?: () => void;
  /** external routing (landing, /lk) */
  ctaHref?: string;
}

const CAP_PER_DAY = 2;
const STORE_KEY = 'pa_launch_popup';

function showsToday(): number {
  try {
    const j = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as { day?: string; count?: number };
    return j.day === new Date().toDateString() ? (j.count ?? 0) : 0;
  } catch { return 0; }
}
function markShown() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ day: new Date().toDateString(), count: showsToday() + 1 }));
  } catch { /* private mode — the popup simply re-eligible next visit */ }
}

export default function LaunchPopup({ region = 'global', onCta, ctaHref }: Props) {
  const [open, setOpen] = useState(false);
  const [leftMs, setLeftMs] = useState(0);
  const [seatsLeft, setSeatsLeft] = useState<number>(LAUNCH.spots);
  const [endsAt, setEndsAt] = useState(0);
  const fired = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const cleanup = { current: () => {} };

    (async () => {
      let active = false;
      let ends = 0;
      try {
        const j = await fetch('/api/launch-offer').then((r) => r.json());
        if (cancelled) return;
        active = !!j.active;
        ends = Number(j.endsAt) || 0;
        setSeatsLeft(Number(j.seatsLeft) ?? LAUNCH.spots);
      } catch { return; }
      if (!active) return;
      setEndsAt(ends);

      const fire = () => {
        if (fired.current || showsToday() >= CAP_PER_DAY) return;
        fired.current = true;
        markShown();
        setOpen(true);
      };
      const t = setTimeout(fire, 7000);
      const onScroll = () => {
        const scrolled = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
        if (scrolled > 0.35) fire();
      };
      const onLeave = (e: MouseEvent) => { if (e.clientY <= 8) fire(); }; // desktop exit intent
      window.addEventListener('scroll', onScroll, { passive: true });
      document.addEventListener('mouseleave', onLeave);
      cleanup.current = () => {
        clearTimeout(t);
        window.removeEventListener('scroll', onScroll);
        document.removeEventListener('mouseleave', onLeave);
      };
    })();

    return () => { cancelled = true; cleanup.current(); };
  }, []);

  // countdown (only ticks while open — no idle battery drain)
  useEffect(() => {
    if (!open || !endsAt) return;
    const tick = () => setLeftMs(Math.max(0, endsAt - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [open, endsAt]);

  const hh = String(Math.floor(leftMs / 3_600_000)).padStart(2, '0');
  const mm = String(Math.floor((leftMs % 3_600_000) / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((leftMs % 60_000) / 1000)).padStart(2, '0');
  const lk = region === 'lk';
  const priceLabel = lk ? formatLkr(LAUNCH.lkr) : formatUsd(LAUNCH.usd);
  // AUDIT 2026-11: derive the anchor from the SAME constant the /lk page
  // prints (LK_LIFETIME.lkr = රු 98,150) — the old live computation
  // (299 × 328 = රු 98,092) disagreed with the page by 58 rupees.
  const anchorLabel = lk ? formatLkr(LK_LIFETIME.lkr) : formatUsd(LIFETIME.price);

  const cta = () => {
    setOpen(false);
    if (onCta) onCta();
    else window.location.href = ctaHref ?? '/?login=1';
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-launch-popup="1"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-3 pb-[env(safe-area-inset-bottom,0px)]"
          onClick={() => setOpen(false)}
          role="dialog" aria-modal="true" aria-label="15-day founder launch offer"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="god-panel god-panel-gold w-full max-w-md rounded-3xl p-6 relative overflow-hidden god-safe-bottom"
          >
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close offer"
              className="absolute top-3 right-3 h-11 w-11 flex items-center justify-center rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors">
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C8F169] uppercase">
              <Flame className="h-4 w-4" /> {lk ? 'ආරම්භක ෆ්ලෑෂ් · දින 15 · පළමු 500' : 'FOUNDER FLASH · 15 DAYS · FIRST 500'}
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <Crown className="h-6 w-6 text-[#C8F169] self-center shrink-0" />
              <span className="font-display text-4xl font-black god-text-gold">{priceLabel}</span>
              <span className="text-white/35 text-sm">once</span>
              <span className="ml-auto text-white/25 line-through text-sm">{anchorLabel}</span>
            </div>

            <p className="mt-2 text-sm text-white/55 leading-relaxed">
              {lk
                ? 'ජීවිත කාලික සාමාජිකත්වය — එක් වරක් · නැවත ගෙවීමක් නැත. පළමු 500ට — දින 15ක් ඇතුළත.'
                : 'Full Lifetime access — one payment, never again. First 500 only, then the price returns to ' + formatUsd(LIFETIME.price) + '.'}
            </p>

            <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#C8F169]/30 bg-[#C8F169]/8 px-4 py-3">
              <div className="text-xs text-white/50">{lk ? 'ඉතිරි වෙලාව' : 'Offer ends in'}</div>
              <div className="font-display text-2xl font-black tabular-nums text-[#C8F169]">{hh}:{mm}:{ss}</div>
            </div>
            <div className="mt-2 text-[11px] text-white/40 text-center">
              {seatsLeft} / {LAUNCH.spots} {lk ? 'ස්ථාන' : 'launch seats'} left
            </div>

            <button type="button" onClick={cta}
              className="god-btn-gold mt-4 w-full h-12 rounded-2xl font-bold text-base">
              {lk ? 'දැන් ලබා ගන්න — ' + priceLabel : 'Claim Lifetime — ' + priceLabel}
            </button>
            <p className="mt-2 text-center text-[10px] text-white/30">
              30-day money-back · Stripe / bank transfer · {lk ? 'ගෙවීම ඩොලර් වලින්' : 'USD charged worldwide'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
