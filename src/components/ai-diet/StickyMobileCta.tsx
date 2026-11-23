'use client';

// ═══════════════════════════════════════════════════════════════
// STICKY MOBILE CONVERSION BAR (Landing Block 12 — mobile only).
// Appears after the hero scroll threshold; price pill shows the
// server-truth founder flash when it is genuinely live (from
// /api/launch-offer) and the standard founding price otherwise.
// Safe-area padded so it never fights the iPhone home bar; the
// landing footer carries extra bottom padding to clear it.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ArrowRight, Flame, Zap } from 'lucide-react';
import { MONTHLY, LAUNCH, formatUsd } from '@/lib/pricing';
import { LKR_PER_USD } from '@/lib/pricing';

interface Props {
  onStart: () => void;
}

interface LaunchState {
  active: boolean;
  seatsLeft: number | null;
}

export default function StickyMobileCta({ onStart }: Props) {
  const [visible, setVisible] = useState(false);
  const [launch, setLaunch] = useState<LaunchState | null>(null);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    fetch('/api/launch-offer')
      .then((r) => r.json())
      .then((j: { active?: boolean; seatsLeft?: number }) => setLaunch({ active: !!j.active, seatsLeft: typeof j.seatsLeft === 'number' ? j.seatsLeft : null }))
      .catch(() => {});
  }, []);

  const flashLive = launch?.active === true;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          className="fixed bottom-0 left-0 right-0 z-50 sm:hidden border-t border-white/10 bg-[#07180F]/90 backdrop-blur-md"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
          role="complementary"
          aria-label="Quick start bar"
        >
          <div className="px-4 pt-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              {flashLive ? (
                <>
                  <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#C8F169] uppercase">
                    <Flame className="h-3 w-3" /> 85% OFF · lifetime {launch?.seatsLeft !== null && launch?.seatsLeft !== undefined ? `· ${launch.seatsLeft} seats left` : ''}
                  </div>
                  <div className="font-display text-lg font-black god-text-gold leading-tight">
                    රු {LAUNCH.lkr.toLocaleString('en-US')} <span className="text-white/35 text-xs font-normal">≈ {formatUsd(LAUNCH.usd)} · once, no monthly fees</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#C9F5DB] uppercase">
                    <Zap className="h-3 w-3" /> Free 2-min quiz · no credit card
                  </div>
                  <div className="font-display text-lg font-black god-text-cyan leading-tight">
                    රු 3,280<span className="text-white/35 text-xs font-normal">/මාසය ≈ {formatUsd(MONTHLY.founder)}/mo · locked for life</span>
                  </div>
                </>
              )}
            </div>
            <Button onClick={onStart} className="god-btn-gold h-12 px-4 rounded-xl text-sm font-bold shrink-0">
              Free 2-Min Quiz <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
