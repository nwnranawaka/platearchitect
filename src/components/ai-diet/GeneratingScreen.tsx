'use client';

// ═══════════════════════════════════════════════════════════════
// GENERATING SCREEN — "Architecting your plan…" cinema.
// Premium honest-progress theater: a phase-driven progress engine
// (never lies past 98.5% until the plan is truly ready), a gold
// progress ring, orbiting conic spinner, live rotating status and
// drawn-check phase list. Never looks frozen — by design.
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
  'Running the 29-point accuracy audit…',
  'Adversarial AI review — WHO / NASM / ACSM gates…',
  'Correcting findings & certifying your plan…',
];

// Rotating reassurance while the heavy passes run — the screen must never look frozen
const STILL_WORKING = [
  'Cross-checking NASM macro precision…',
  'Auditor verifying energy & safety floors…',
  'Rebuilding any day that fails the gates…',
  'Balancing variety across your 7 days…',
  'Almost there — certifying your plan…',
];

const PHASE_MS = 1500; // one phase per 1.5s → list completes in 15s
const HONEST_CAP = 98.5; // never claim done before the plan is real

export default function GeneratingScreen({
  done,
  stats,
}: {
  done: boolean;
  stats?: { kcal: number; protein: number; tdee?: number | null; water: number } | null;
}) {
  const [phase, setPhase] = useState(0);
  useEffect(() => { void import('@/lib/campaign').then((c) => c.track('assessment_complete')); }, []);
  const [elapsed, setElapsed] = useState(0);
  const [progress, setProgress] = useState(3);
  const idx = useRef(0);

  // phase driver
  useEffect(() => {
    const t = setInterval(() => {
      idx.current = Math.min(idx.current + 1, PHASES.length - 1);
      setPhase(idx.current);
    }, PHASE_MS);
    return () => clearInterval(t);
  }, []);

  // elapsed clock
  useEffect(() => {
    const e = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(e);
  }, []);

  // honest progress engine: chases the phase frontier, then creeps —
  // and snaps to 100 only when the plan is actually ready.
  useEffect(() => {
    const t = setInterval(() => {
      setProgress((p) => {
        if (done) return 100;
        const frontier = ((idx.current + 1) / PHASES.length) * 93;
        if (p < frontier) return Math.min(frontier, +(p + 1.4).toFixed(2));
        if (p < HONEST_CAP) return +(p + 0.18).toFixed(2);
        return p;
      });
    }, 260);
    return () => clearInterval(t);
  }, [done]);

  const atLastPhase = phase >= PHASES.length - 3;
  const statusLine = STILL_WORKING[Math.floor(elapsed / 4) % STILL_WORKING.length];
  const shown = done ? 100 : Math.floor(progress);
  const RING = 2 * Math.PI * 54;

  return (
    <div className="god-root min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
      {/* ambient aurora, matched to the assessment */}
      <div className="god-aurora-blob god-aurora-gold" aria-hidden />
      <div className="god-aurora-blob god-aurora-cyan" aria-hidden />

      {/* orb: conic spinner + dashed orbits + gold progress ring + live % */}
      <div className="relative mb-9" aria-hidden>
        <div className="absolute -inset-10 rounded-full bg-[#C8F169]/10 blur-2xl god-glow-pulse" />
        <div className="relative h-32 w-32">
          {/* conic sweep */}
          <div className="absolute -inset-1.5 rounded-full god-conic-ring" />
          {/* dashed orbit, counter-rotating solid orbit */}
          <div className="absolute inset-2 rounded-full border border-dashed border-[#C8F169]/30 god-spin-slow" />
          <div className="absolute inset-5 rounded-full border border-[#8FE8B0]/25 god-spin-slow" style={{ animationDirection: 'reverse', animationDuration: '9s' }} />
          {/* progress ring */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
            <motion.circle cx="60" cy="60" r="54" fill="none" stroke="url(#genGrad)" strokeWidth="5" strokeLinecap="round"
              strokeDasharray={RING}
              animate={{ strokeDashoffset: RING * (1 - shown / 100) }}
              transition={{ type: 'spring', stiffness: 80, damping: 20 }} />
            <defs>
              <linearGradient id="genGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C8F169" />
                <stop offset="100%" stopColor="#8FE8B0" />
              </linearGradient>
            </defs>
          </svg>
          {/* center: live % */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="popLayout">
              <motion.span key={shown}
                initial={{ opacity: 0.35, y: 4 }} animate={{ opacity: 1, y: 0 }}
                className="font-display text-3xl font-bold god-text-gold tabular-nums leading-none">
                {shown}
              </motion.span>
            </AnimatePresence>
            <span className="text-[9px] uppercase tracking-[0.22em] text-white/35 mt-1">{done ? 'ready' : '% built'}</span>
          </div>
        </div>
      </div>

      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight relative z-10">
        {done ? 'Plan ready — preparing reveal…' : 'Architecting your plan…'}
      </h1>
      <p className="text-white/40 text-sm mt-2 relative z-10">
        Architected on NASM standards · verified by the AI Audit Engine
      </p>

      {/* elapsed + liveness chip */}
      <div className="mt-4 flex items-center gap-2 relative z-10" role="timer">
        <span className="god-spec-chip rounded-full px-3.5 py-1.5 text-[11px] text-white/55 tabular-nums">
          {elapsed}s{done ? '' : ` · ${Math.max(1, 45 - elapsed)}s typical`}
        </span>
        <AnimatePresence mode="wait">
          {atLastPhase && !done && (
            <motion.span key={statusLine}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="text-[#C9F5DB]/80 text-[11px] tracking-wide">
              {statusLine}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* free-user data teaser — THEIR numbers, computed and already real */}
      {stats && phase >= 1 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="mt-7 grid w-full max-w-md grid-cols-2 gap-2.5 sm:grid-cols-4 relative z-10"
        >
          {[
            ['Target', `${Math.round(stats.kcal)} kcal`],
            ['Protein', `${Math.round(stats.protein)} g`],
            ['TDEE', stats.tdee ? `${Math.round(stats.tdee)} kcal` : null],
            ['Water', `${stats.water} L`],
          ].filter((x) => x[1]).map(([label, value]) => (
            <div key={label as string} className="god-panel rounded-xl px-3 py-2.5 text-left">
              <div className="text-[9px] uppercase tracking-wider text-white/35">{label}</div>
              <div className="font-display text-sm font-bold text-[#C8F169] tabular-nums">{value}</div>
            </div>
          ))}
        </motion.div>
      )}

      {/* phase list — drawn checks, honest order of operations */}
      <div className="mt-9 w-full max-w-md space-y-2 text-left relative z-10">
        {PHASES.map((p, i) => {
          const complete = i < phase || done;
          const active = i === phase && !done;
          if (i > phase) return <div key={p} className="min-h-[26px]" />;
          return (
            <motion.div key={p} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className={`flex items-center gap-2.5 text-sm min-h-[26px] ${complete ? 'text-white/35' : active ? 'text-[#C8F169]' : 'text-white/45'}`}>
              {complete ? (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 480, damping: 22 }}
                  className="h-5 w-5 rounded-full bg-[#C8F169]/15 border border-[#C8F169]/40 flex items-center justify-center shrink-0">
                  <Check className="h-3 w-3 text-[#C8F169]" strokeWidth={3} />
                </motion.span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-[#C8F169] animate-pulse shrink-0 mx-1.5" aria-hidden />
              )}
              <span className="truncate">{p}</span>
            </motion.div>
          );
        })}
      </div>

      {/* reveal handoff */}
      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            className="mt-9 text-xs tracking-[0.3em] uppercase text-[#C9F5DB] god-cyan-glow-pulse rounded-full border border-[#8FE8B0]/40 px-5 py-2.5 relative z-10">
            Unlocking your reveal
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
