'use client';

// ═══════════════════════════════════════════════════════════════
// GENERATING SCREEN — "AI architecting your plan" theater
// Builds anticipation while /api/generate-plan runs.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check } from 'lucide-react';

const PHASES = [
  'Fusing your answers with your Deep Scan signals…',
  'Computing BMR → TDEE → goal calories (NASM)…',
  'Fetching live weather for your city…',
  'Scanning local foods & market staples…',
  'Balancing macros within ±5% precision…',
  'Syncing meals to sleep, stress & cycle phase…',
  'Writing your 7-day chef instructions…',
  'Running the 27-point accuracy audit…',
  'AI clinical review — WHO / NASM / ACSM gates…',
  'Correcting findings & certifying your plan…',
];

// Rotating reassurance while the last phase runs — the screen must never look frozen
const STILL_WORKING = [
  'Cross-checking NASM macro precision…',
  'Auditor verifying energy & safety floors…',
  'Rebuilding any day that fails the gates…',
  'Almost there — certifying your plan…',
];

export default function GeneratingScreen({ done }: { done: boolean }) {
  const [phase, setPhase] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const idx = useRef(0);

  useEffect(() => {
    const t = setInterval(() => {
      idx.current = Math.min(idx.current + 1, PHASES.length - 1);
      setPhase(idx.current);
    }, 1600);
    const e = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => { clearInterval(t); clearInterval(e); };
  }, []);

  const atLastPhase = phase === PHASES.length - 1;
  const statusLine = STILL_WORKING[Math.floor(elapsed / 4) % STILL_WORKING.length];

  return (
    <div className="god-root min-h-screen flex flex-col items-center justify-center px-6 text-center">
      {/* pulsing orb */}
      <div className="relative mb-10">
        <div className="absolute -inset-8 rounded-full bg-[#f5c84c]/10 blur-2xl god-glow-pulse" />
        <div className="relative h-28 w-28">
          <div className="absolute inset-0 rounded-full border border-[#f5c84c]/30 god-spin-slow border-dashed" />
          <div className="absolute inset-3 rounded-full border border-[#00e5ff]/25 god-spin-slow" style={{ animationDirection: 'reverse', animationDuration: '9s' }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <Sparkles className="h-9 w-9 text-[#f5c84c] god-float" />
          </div>
        </div>
      </div>

      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
        {done ? 'Plan ready — preparing reveal…' : 'Architecting your plan…'}
      </h1>
      <p className="text-white/40 text-sm mt-2">Architected on NASM standards · verified by the AI Audit Engine</p>

      {/* rotating live status — prevents the frozen look during AI upgrade */}
      <AnimatePresence mode="wait">
        {atLastPhase && !done && (
          <motion.p key={statusLine}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="text-[#00e5ff]/70 text-xs mt-3 tracking-wide">
            {statusLine}
          </motion.p>
        )}
      </AnimatePresence>

      {/* phase list */}
      <div className="mt-9 w-full max-w-md space-y-2.5 text-left">
        {PHASES.map((p, i) => (
          <div key={p} className="min-h-[24px]">
            {i <= phase && (
              <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-2.5 text-sm ${i < phase || done ? 'text-white/35' : 'text-[#f5c84c]'}`}>
                {i < phase || done ? (
                  <span className="h-4.5 w-4.5 h-5 w-5 rounded-full bg-[#f5c84c]/15 border border-[#f5c84c]/40 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3 text-[#f5c84c]" strokeWidth={3} />
                  </span>
                ) : (
                  <span className="h-2 w-2 rounded-full bg-[#f5c84c] animate-pulse shrink-0 mx-1.5" />
                )}
                {p}
              </motion.div>
            )}
          </div>
        ))}
      </div>

      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}
            className="mt-10 text-xs tracking-[0.3em] uppercase text-[#7df3ff] god-cyan-glow-pulse rounded-full border border-[#00e5ff]/40 px-5 py-2.5">
            Unlocking your reveal
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
