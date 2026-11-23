'use client';

// ═══════════════════════════════════════════════════════════════
// CINEMA HERO — full-bleed 2880px art, parallax, ken-burns,
// floating glass stat chips, scroll progress bar, cuisine marquee.
// ═══════════════════════════════════════════════════════════════
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CINEMA } from '@/lib/cinema-images';
import { MONTHLY } from '@/lib/pricing';
import { AUDIT_GATE_COUNT, COUNTRY_COUNT } from '@/lib/audit-meta';
import type { ScarcityInfo } from '@/lib/types';
import { ArrowRight, Crown, Dumbbell, Globe2, ScanSearch, ShieldCheck, Activity } from 'lucide-react';

interface Props {
  onStart: () => void;
  scarcity: ScarcityInfo | null;
}

const FLOAT_CHIPS = [
  { icon: ScanSearch, label: '29 audit gates', cls: 'left-[4%] top-[24%]', delay: '0s', hide: false },
  { icon: Activity, label: '8 vital signals', cls: 'right-[5%] top-[20%]', delay: '0.8s', hide: false },
  { icon: Globe2, label: '46 countries · 90+ cuisines', cls: 'left-[7%] bottom-[24%]', delay: '1.6s', hide: true },
  { icon: ShieldCheck, label: 'Audited before delivery', cls: 'right-[6%] bottom-[30%]', delay: '2.2s', hide: true },
];

const MARQUEE = [
  '🇱🇰 Kola Kenda', '🇯🇵 Saba Shioyaki', '🇮🇳 Masala Dhal', '🇲🇽 Tinga', '🇬🇷 Gemista',
  '🇳🇬 Egusi', '🇹🇭 Pla Neung', '🇧🇷 Moqueca', '🇹🇷 Menemen', '🇻🇳 Pho Ga',
  '🇪🇹 Doro Wat', '🇰🇷 Bulgogi', '🇱🇧 Tabbouleh', '🇪🇸 Lentejas', '🇵🇭 Tinola',
  '🇮🇩 Gado-Gado', '🇵🇰 Chana Chaat', '🇰🇪 Sukuma', '🇦🇷 Locro', '🇯🇲 Callaloo',
];

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      style={{ scaleX: scrollYProgress }}
      className="fixed top-0 left-0 right-0 h-[3px] origin-left z-[60] bg-gradient-to-r from-[#C8F169] via-[#E8F8BD] to-[#8FE8B0] shadow-[0_0_12px_rgba(169,217,74,0.6)]"
      aria-hidden
    />
  );
}

export function CinemaHero({ onStart, scarcity }: Props) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.05, 1.18]);
  const fgOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const fgY = useTransform(scrollYProgress, [0, 1], ['0px', '120px']);

  return (
    <section ref={ref} className="relative overflow-hidden">
      {/* ── cinematic backdrop — 2880px art, ken-burns + parallax ── */}
      <motion.div style={{ y: bgY, scale: bgScale }} className="absolute inset-0 will-change-transform">
        <img
          src={CINEMA.hero}
          alt=""
          aria-hidden
          className="w-full h-full object-cover god-kenburns"
          fetchPriority="high"
        />
        {/* readability stack — keeps the food art visible at the edges */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#07180F]/78 via-[#07180F]/62 to-[#07180F]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,rgba(7,24,15,0.82),rgba(7,24,15,0.28))]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#07180F] to-transparent opacity-70" />
      </motion.div>

      {/* ── floating glass stat chips (desktop) ── */}
      {FLOAT_CHIPS.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 + i * 0.15, duration: 0.6 }}
          className={`hidden lg:block absolute ${c.cls} z-10`}
        >
          <div className={`god-float rounded-2xl border border-white/12 bg-black/45 backdrop-blur-md px-4 py-2.5 flex items-center gap-2 shadow-[0_8px_40px_rgba(0,0,0,0.5)]`} style={{ animationDelay: c.delay }}>
            <c.icon className="h-4 w-4 text-[#C8F169]" />            <span className="text-xs font-semibold text-white/80 whitespace-nowrap">{c.label}</span>
          </div>
        </motion.div>
      ))}

      {/* ── copy layer ── */}
      <motion.div style={{ opacity: fgOpacity, y: fgY }}
        className="relative max-w-6xl mx-auto px-3 sm:px-6 pt-24 pb-20 sm:pt-32 sm:pb-28 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          {/* AUDIT 2026-11 (seat flicker): chips render only from server truth.
             2026-11 launch upgrade: 15-day founder flash chip. */}
          {scarcity && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/30 bg-black/40 backdrop-blur-sm px-4 py-1.5 text-xs text-[#C8F169] font-medium tracking-wide god-glow-pulse">
              <Crown /> Founder Flash · lifetime seats · {scarcity.lifetimeSpotsLeft} left
            </div>
          )}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }}
          className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.04] mt-6 [text-shadow:0_2px_40px_rgba(0,0,0,0.65)]">
          Stop forcing your diet into<br className="hidden sm:block" /> western calorie apps.<br />
          <span className="god-text-gold">Transform your local plate</span><br className="hidden sm:block" /> into precision nutrition.
        </motion.h1>

        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.22 }}
          className="mt-6 text-white/60 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          <span className="text-white font-semibold">{AUDIT_GATE_COUNT} clinical audit gates</span> ·{' '}
          <span className="text-white font-semibold">200+ Sri Lankan dishes</span> · real-time micro-climate sync.
          Answer <span className="text-white font-semibold">24 questions</span> — including the 8-signal Deep Health Scan — and our AI board
          architects a <span className="god-text-cyan font-semibold">7-day plan</span> from foods actually sold in your city,
          then a second AI verifies every number before it reaches you.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.32 }}
          id="assessment-cta"
          className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button onClick={onStart} className="god-btn-gold h-[54px] max-w-full px-6 sm:px-10 rounded-2xl text-sm sm:text-base font-bold text-center whitespace-normal leading-snug uppercase tracking-wide">
            Start Your Free 8-Signal Health Scan <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          <div className="text-xs text-white/45">
            Takes ~4 minutes · full plan in about a minute ·
            <span className="text-[#C8F169] font-semibold"> {MONTHLY.perDay}/day</span> after — less than your bus fare
          </div>
        </motion.div>

        {/* ── product proof — the app beside the plate it architects ── */}
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.45 }}
          className="mt-10 max-w-3xl mx-auto">
          <div className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-25px_rgba(0,0,0,0.85)]">
            <img src="/cinema/hero-device-plate.jpg" alt="The Plate Architect app beside a matte-black bowl of red rice, tempered dhal, Ambul Thiyal and gotukola sambol"
              className="w-full aspect-[16/9] object-cover" loading="eager" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/60 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px]">
              <span className="text-white/70 font-semibold">Your plan. Your plate. Verified.</span>
              <span className="rounded-full border border-[#C8F169]/40 bg-black/55 backdrop-blur-sm px-3 py-1 text-[#C8F169] font-bold tabular-nums">{AUDIT_GATE_COUNT}-GATE VERIFIED</span>
            </div>
          </div>
        </motion.div>

        {scarcity && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            className="mt-8 inline-flex items-center gap-2 text-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8FE8B0] opacity-60" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#8FE8B0]" />
            </span>
            <span className="text-white/55">
              <span className="text-[#C9F5DB] font-bold">{scarcity.spotsLeft} founding spots left</span>
              {' '}· then ${scarcity.listPrice}/mo — or take a lifetime seat for ${scarcity.lifetimePrice}
            </span>
          </motion.div>
        )}

        {/* trust strip — real capability, no fabricated numbers */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/40">
          <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#C8F169]" /> AI-audited plans</span>
          <span className="flex items-center gap-1.5"><Dumbbell className="h-3.5 w-3.5 text-[#C8F169]" /> WHO · NASM · ACSM standards</span>
          <span className="flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5 text-[#C8F169]" /> Built for {COUNTRY_COUNT} countries</span>
          <span className="flex items-center gap-1.5"><ScanSearch className="h-3.5 w-3.5 text-[#C8F169]" /> {AUDIT_GATE_COUNT}-gate verification on every plan</span>
        </motion.div>

        {/* scroll cue */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}
          className="mt-12 flex justify-center">
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="h-9 w-5 rounded-full border border-white/20 flex justify-center pt-1.5">
            <div className="h-1.5 w-1 rounded-full bg-[#C8F169]" />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* ── cuisine marquee — "your city is on the menu" proof ── */}
      <div className="relative border-y border-white/5 bg-black/55 backdrop-blur-sm py-3 overflow-hidden">
        <div className="god-marquee flex w-max items-center gap-8 text-xs text-white/45 whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE].map((dish, i) => (
            <span key={i} className="flex items-center gap-8">
              <span className="font-medium tracking-wide">{dish}</span>
              <span className="h-1 w-1 rounded-full bg-[#C8F169]/50" aria-hidden />
            </span>
          ))}
        </div>
        <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#07180F] to-transparent" />
        <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#07180F] to-transparent" />
        <div className="absolute inset-x-0 -top-9 text-center">
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/30 font-bold">Built from the dishes your city actually cooks</span>
        </div>
      </div>
    </section>
  );
}
