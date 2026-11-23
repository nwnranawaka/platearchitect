'use client';

// ═══════════════════════════════════════════════════════════════
// CINEMA SECTIONS — image-led storytelling blocks for the landing:
// SignalsShowcase · FoodGallery · CoachSection · FinalCta
// ═══════════════════════════════════════════════════════════════
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CINEMA, GALLERY } from '@/lib/cinema-images';
import {
  ArrowRight, Activity, Camera, Check, Flame, HeartPulse, ShieldAlert,
  Sparkles, SunMoon, UtensilsCrossed, Wind, Droplets, Zap, ClipboardCheck,
} from 'lucide-react';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay },
});

/* ═══════════ 1. THE 8 SIGNALS — "no app asks these" ═══════════ */

const SIGNALS = [
  { icon: Zap, t: 'Energy dips', d: 'When your 3 pm wall hits — blood-sugar kinetics, not willpower.' },
  { icon: HeartPulse, t: 'Mood & feelings', d: 'The gut–brain axis: what you eat is chemistry for how you feel.' },
  { icon: SunMoon, t: 'Body heat', d: 'Run hot or cold? Your meals get a thermal direction — fused with live weather.' },
  { icon: Wind, t: 'Digestion', d: 'Bloating, reflux, irregularity — the gut protocol quietly fixes the plan.' },
  { icon: ShieldAlert, t: 'Exposure load', d: 'Alcohol, late screens, pollution, ultra-processed days — biotransformation support, food-first.' },
  { icon: ClipboardCheck, t: 'Conditions', d: 'PCOS, cholesterol, thyroid, anemia — the plan bends around your body.' },
  { icon: Activity, t: 'Recovery & immunity', d: 'Post-vaccine week? Long-haul fatigue? Deficits are blocked, repair is prioritized.' },
  { icon: Sparkles, t: 'Cravings', d: 'Sweet or salty patterns get pre-empted — not punished.' },
];

export function SignalsShowcase() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        {/* cinematic visual */}
        <motion.div {...fadeUp()} className="relative">
          <div className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
            <img src={CINEMA.signals} alt="AI visualization of your body's vital signals" className="w-full aspect-[16/10] object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/85 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5">
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#8FE8B0] font-bold mb-1">The Deep Health Scan</div>
              <div className="text-sm text-white/75 leading-snug">8 signals × live weather → one strategy your plan is built on.</div>
            </div>
          </div>
          {/* floating thermal dial */}
          <motion.div {...fadeUp(0.2)}
            className="absolute -top-5 -right-3 sm:-right-6 god-float rounded-2xl border border-[#C8F169]/30 bg-black/70 backdrop-blur-md px-4 py-3 text-center shadow-[0_12px_50px_rgba(0,0,0,0.6)]">
            <div className="flex items-center gap-1 justify-center">
              {[-2, -1, 0, 1, 2].map((n) => (
                <span key={n} className={`h-2 w-2.5 rounded-sm ${n > 0 ? 'bg-[#C8F169]' : n < 0 ? 'bg-[#8FE8B0]' : 'bg-white/25'}`} />
              ))}
            </div>
            <div className="text-[9px] uppercase tracking-widest text-white/45 mt-1.5 font-bold">thermal fusion</div>
          </motion.div>
        </motion.div>

        {/* signal grid */}
        <div>
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#8FE8B0]/70 font-bold mb-3">Reads your body like a coach</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              8 signals the basic apps <span className="god-text-cyan">never ask</span>
            </h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base leading-relaxed">
              This is where a template app ends and a nutritionist begins. Every signal rewires nutrient
              priorities, meal timing and protocols in your plan — mood food, metabolism food, reset food,
              repair food.
            </p>
          </motion.div>
          <div className="grid sm:grid-cols-2 gap-3 mt-7">
            {SIGNALS.map((s, i) => (
              <motion.div key={s.t} {...fadeUp(i * 0.05)}
                className="god-panel rounded-2xl p-4 flex gap-3 items-start hover:border-[#8FE8B0]/30 transition-colors">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#8FE8B0]/15 to-transparent border border-[#8FE8B0]/25 flex items-center justify-center shrink-0">
                  <s.icon className="h-4 w-4 text-[#8FE8B0]" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{s.t}</div>
                  <div className="text-xs text-white/40 leading-relaxed mt-0.5">{s.d}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════ 2. FOOD GALLERY — "cooked from your city" ═══════════ */

export function FoodGallery() {
  return (
    <section className="py-16 sm:py-24 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">One day, engineered</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              This is what <span className="god-text-gold">on-plan</span> looks like
            </h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Not sad diet food. Chef-level plates built from your local market, every number verified against your
              targets before you ever see the recipe.
            </p>
          </motion.div>
        </div>
        <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
          {GALLERY.map((g, i) => (
            <motion.div key={g.slot} {...fadeUp(i * 0.08)} className="group relative rounded-[1.75rem] overflow-hidden border border-white/10">
              <img src={g.src} alt={g.title} loading="lazy"
                className="w-full aspect-[4/5] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between">
                <span className="rounded-full border border-[#C8F169]/40 bg-black/55 backdrop-blur-sm px-3 py-1 text-[11px] font-bold text-[#C8F169] tabular-nums">
                  {g.slot}
                </span>
                <span className="rounded-full border border-[#8FE8B0]/35 bg-black/55 backdrop-blur-sm px-3 py-1 text-[10px] font-bold text-[#C9F5DB] uppercase tracking-wider">
                  audited
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="font-display font-bold text-lg leading-snug">{g.title}</h3>
                <p className="text-white/55 text-xs leading-relaxed mt-1.5">{g.note}</p>
              </div>
              <div className="absolute inset-0 rounded-[1.75rem] ring-1 ring-inset ring-white/0 group-hover:ring-[#C8F169]/30 transition-all duration-500 pointer-events-none" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════ 3. THE DAILY COACH — "guides you, motivates you" ═══════════ */

const COACH_FEATURES = [
  { icon: Sparkles, t: 'A daily brief, written for you', d: 'Your coach opens every day with what matters now — your streak, your weather, your signals — in three lines you will actually read.' },
  { icon: Flame, t: 'Streaks that make momentum visible', d: 'Check in daily, watch the flame grow, and feel day 7 hit different from day 1. Missing a day never erases your record.' },
  { icon: ClipboardCheck, t: 'Three moves, not thirty rules', d: 'Each day gives you exactly three wins: anchor protein, hit hydration, honor one vital signal. Done in real life, not in theory.' },
  { icon: Camera, t: 'Snap your plate, get an estimate', d: 'The AI vision layer reads your photo, estimates the macros, and the coach tells you how the plate fits your day.' },
];

export function CoachSection() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <div className="order-2 lg:order-1">
          <motion.div {...fadeUp()}>
            <div className="text-[11px] uppercase tracking-[0.25em] text-[#C8F169]/80 font-bold mb-3">The part no plan survives without</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              A coach in your corner — <span className="god-text-gold">every single day</span>
            </h2>
            <p className="mt-4 text-white/50 text-sm sm:text-base leading-relaxed">
              Plans don&apos;t fail in week one because the food was wrong. They fail because nobody guides you through
              the days. Yours ships with a built-in coach: daily direction, visible momentum, and honest check-ins that
              re-architect your plan monthly.
            </p>
          </motion.div>
          <div className="space-y-3 mt-7">
            {COACH_FEATURES.map((f, i) => (
              <motion.div key={f.t} {...fadeUp(i * 0.06)}
                className="god-panel rounded-2xl p-4 sm:p-5 flex gap-3.5 items-start hover:border-[#C8F169]/30 transition-colors">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#C8F169]/20 to-transparent border border-[#C8F169]/25 flex items-center justify-center shrink-0">
                  <f.icon className="h-4.5 w-4.5 h-5 w-5 text-[#C8F169]" />
                </div>
                <div>
                  <div className="font-semibold text-sm sm:text-base">{f.t}</div>
                  <div className="text-white/45 text-xs sm:text-sm leading-relaxed mt-0.5">{f.d}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div {...fadeUp(0.1)} className="order-1 lg:order-2 relative">
          <div className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
            <img src={CINEMA.coach} alt="The daily streak flame — your motivation engine" className="w-full aspect-[4/4.4] object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/88 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-white/70">
                <span className="h-2 w-2 rounded-full bg-[#C8F169] shadow-[0_0_10px_rgba(200,241,105,0.8)]" />
                Day 12 streak — milestone unlocked
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md p-3.5">
                <div className="text-[10px] uppercase tracking-widest text-[#C8F169] font-bold mb-1">Coach · today&apos;s brief</div>
                <p className="text-xs text-white/70 leading-relaxed">
                  &ldquo;Day 12 — the habit is wired in. 22°C out: your cooling picks today are the right call. Protein at breakfast was the reason 3 pm felt easy yesterday.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ═══════════ 4. FINAL CTA — app in real life ═══════════ */

export function FinalCta({ onStart, footer }: { onStart: () => void; footer?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <img src={CINEMA.appLife} alt="" aria-hidden className="w-full h-full object-cover opacity-30 god-kenburns" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07180F] via-[#07180F]/72 to-[#07180F]/92" />
      </div>
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-24 sm:py-32 text-center">
        <motion.h2 {...fadeUp()} className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-tight [text-shadow:0_2px_40px_rgba(0,0,0,0.7)]">
          Your body is unique.<br />Your plan should be <span className="god-text-gold">proven</span>.
        </motion.h2>
        <motion.p {...fadeUp(0.08)} className="mt-5 text-white/55 text-sm sm:text-base max-w-xl mx-auto">
          About 4 minutes of questions. About a minute of architecture. A week of meals from your own city —
          a coach for every day after, verified by 29 gates and an AI auditor before you ever see any of it.
        </motion.p>
        <motion.div {...fadeUp(0.16)}>
          <Button onClick={onStart} className="god-btn-gold h-14 px-10 rounded-2xl text-base font-bold mt-9">
            Build My Audited Plan <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </motion.div>
        <motion.div {...fadeUp(0.24)} className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-white/40">
          <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-[#C8F169]" /> Free assessment</span>
          <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-[#C8F169]" /> 30-day money-back guarantee</span>
          <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-[#C8F169]" /> Cancel in one tap</span>
        </motion.div>
        {footer}
      </div>
    </section>
  );
}
