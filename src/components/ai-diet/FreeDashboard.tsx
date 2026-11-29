'use client';

// ═══════════════════════════════════════════════════════════════
// FREE DASHBOARD — the unpaid "your numbers" home.
// Login lands here directly: BMI, BMR/TDEE (NASM math), macro
// targets, health basics and city weather are all visible free;
// the 7-day plan stays locked behind the upgrade CTA.
// ═══════════════════════════════════════════════════════════════
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  CloudSun, LogOut, Lock, Flame, Gauge, Activity, HeartPulse, Dumbbell,
  MoonStar, BrainCircuit, ShieldCheck, Sparkles, ArrowRight, Droplets, Scale,
} from 'lucide-react';
import type { ProfileSummary } from '@/lib/store';
import type { ScarcityInfo, WeatherSnapshot } from '@/lib/types';
import { GOAL_LABEL, DIET_LABEL } from '@/lib/nasm';
import LaunchPopup from './LaunchPopup';
import FounderBrand from './FounderBrand';

interface Teaser {
  engine: string | null;
  insight?: string | null;
  weatherNote?: string | null;
  targets?: { calories: number; protein: number; carbs: number; fat: number };
  sampleMeals: { slot: string; name: string; emoji: string; calories: number; protein: number }[];
  lockedDays: number;
  audit?: { checksPassed: number; checksTotal: number; score: number } | null;
}

interface Props {
  profile: ProfileSummary;
  weather: WeatherSnapshot | null;
  teaser: Teaser | null;
  scarcity: ScarcityInfo | null;
  onUpgrade: () => void;
  onSignOut: () => void;
}

function bmiInfo(w: number, h: number): { value: number; label: string; tone: string } {
  const v = w / Math.pow(h / 100, 2);
  const value = Math.round(v * 10) / 10;
  if (v < 18.5) return { value, label: 'Underweight', tone: 'text-[#C9F5DB]' };
  if (v < 25) return { value, label: 'Healthy range', tone: 'text-emerald-300' };
  if (v < 30) return { value, label: 'Overweight', tone: 'text-amber-300' };
  return { value, label: 'Obese range', tone: 'text-red-300' };
}

const Card = ({ icon: Icon, label, value, sub, tone }: { icon: typeof Gauge; label: string; value: string | number; sub?: string; tone?: string }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
    className="god-panel rounded-2xl p-4 sm:p-5 text-center">
    <Icon className="h-5 w-5 mx-auto text-[#C8F169] mb-2" />
    <div className="text-[10px] uppercase tracking-widest text-white/35 font-bold">{label}</div>
    <div className={`font-display font-black text-2xl sm:text-3xl tabular-nums mt-1 ${tone ?? ''}`}>{value}</div>
    {sub && <div className="text-[11px] text-white/40 mt-0.5">{sub}</div>}
  </motion.div>
);

export default function FreeDashboard({ profile, weather, teaser, scarcity, onUpgrade, onSignOut }: Props) {
  const bmi = bmiInfo(profile.weightKg, profile.heightCm);
  const firstName = profile.fullName?.split(' ')[0] ?? 'there';

  return (
    <div className="god-root min-h-[100dvh] flex flex-col">
      <header className="god-safe-top sticky top-0 z-30 border-b border-white/5 bg-black/45 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FounderBrand variant="dark" />
            <div className="min-w-0 hidden sm:block">
              <div className="text-[10px] text-white/35 truncate">
                {GOAL_LABEL[profile.goal] ?? profile.goal} · {DIET_LABEL[profile.diet] ?? profile.diet} · {profile.city}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {weather && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-[#8FE8B0]/25 bg-[#8FE8B0]/8 px-3 py-1.5 text-xs text-[#C9F5DB]">
                <CloudSun className="h-3.5 w-3.5" /> {weather.temperature}°C · {weather.description}
              </div>
            )}
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold tracking-wider text-white/50">FREE PLAN</span>
            {/* paid-user restore: a returning subscriber on a fresh device
                logs back into their existing account from here */}
            <a
              href="/?login=1"
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#C8F169] px-3.5 text-xs font-bold text-[#0A2415]"
            >
              Log in
            </a>
            <Button variant="ghost" size="icon" onClick={onSignOut} aria-label="Sign out"
              className="text-white/40 hover:text-white hover:bg-white/5">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* welcome */}
        <div className="text-center">
          <h1 className="font-display text-2xl sm:text-4xl font-black tracking-tight">
            Welcome back, <span className="god-text-gold">{firstName}</span>.
          </h1>
          <p className="text-white/50 text-sm mt-2 max-w-xl mx-auto">
            Your assessment is saved and your numbers are below — computed with NASM-grade
            Mifflin-St Jeor math. Your personalized 7-day plan is built and waiting.
          </p>
        </div>

        {/* the numbers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card icon={Scale} label="BMI" value={bmi.value} sub={bmi.label} tone={bmi.tone} />
          <Card icon={Flame} label="BMR" value={`${profile.bmr ?? Math.round(profile.targetCalories * 0.75)}`} sub="kcal at rest" />
          <Card icon={Gauge} label="TDEE" value={profile.tdee ?? '—'} sub="kcal burned / day" />
          <Card icon={Activity} label="Daily target" value={profile.targetCalories} sub="kcal · your goal" tone="text-[#C8F169]" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card icon={Dumbbell} label="Protein" value={`${profile.proteinTarget}g`} sub="daily floor" />
          <Card icon={BrainCircuit} label="Carbs" value={`${profile.carbTarget}g`} sub="daily target" />
          <Card icon={HeartPulse} label="Fat" value={`${profile.fatTarget}g`} sub="daily target" />
          <Card icon={Droplets} label="Water" value={`${profile.waterTarget}L`} sub="daily target" />
        </div>

        {/* health basics */}
        <div className="god-panel rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <MoonStar className="h-4 w-4 text-[#C8F169]" />
            <h2 className="font-bold text-sm uppercase tracking-widest text-white/60">Your health profile</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-2.5 text-sm">
            {[
              ['Goal', GOAL_LABEL[profile.goal] ?? profile.goal],
              ['Food style', DIET_LABEL[profile.diet] ?? profile.diet],
              ['Age / gender', `${profile.age} · ${profile.gender}`],
              ['Sleep', `${profile.sleepHours} h / night`],
              ['Stress level', profile.stressLevel.replace('_', ' ')],
              ['Training', `${profile.workoutFreq.replace('_', '-')} × ${profile.workoutType ?? 'mixed'}`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-white/40">{k}</span>
                <span className="text-white/80 font-medium capitalize">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* locked plan teaser + pitch */}
        <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/8 px-4 py-1.5 text-xs text-[#C9F5DB] font-semibold mb-4">
                <ShieldCheck className="h-3.5 w-3.5" /> Your 7-day plan — audited & ready
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black leading-tight">
                We built your week.<br /><span className="god-text-gold">Unlock it whenever you're ready.</span>
              </h2>
              <ul className="mt-4 space-y-2 text-sm text-white/60">
                <li className="flex gap-2"><Sparkles className="h-4 w-4 text-[#C8F169] shrink-0 mt-0.5" /> 7 days × 4 meals from foods in {profile.city}</li>
                <li className="flex gap-2"><ShieldCheck className="h-4 w-4 text-[#C8F169] shrink-0 mt-0.5" /> Verified by {teaser?.audit ? `${teaser.audit.checksTotal} audit checks (score ${teaser.audit.score})` : 'the 29-gate audit engine'}</li>
                <li className="flex gap-2"><Activity className="h-4 w-4 text-[#C8F169] shrink-0 mt-0.5" /> Weather-synced to your city, swappable meals, daily coach</li>
              </ul>
              <Button onClick={onUpgrade} className="god-btn-gold h-14 rounded-2xl px-8 text-base font-bold mt-6">
                Unlock My Plan <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              {scarcity && (
                <div className="text-xs text-white/40 mt-4">
                  Founder window: {scarcity.spotsLeft} of {scarcity.totalSpots} monthly seats left · price locked for life
                </div>
              )}
            </div>
            <div className="space-y-2.5">
              {(teaser?.sampleMeals ?? []).map((m, i) => (
                <div key={i} className="rounded-2xl border border-white/10 bg-black/40 p-4 flex items-center gap-3">
                  <span className="text-2xl">{m.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{m.name}</div>
                    <div className="text-[11px] text-white/40 capitalize">{m.slot} · {m.calories} kcal · {m.protein}g protein</div>
                  </div>
                  <Lock className="h-4 w-4 text-[#C8F169] shrink-0" />
                </div>
              ))}
              {(teaser?.lockedDays ?? 0) > 0 && (
                <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4 text-center text-sm text-white/40">
                  + {teaser?.lockedDays} more days locked — full recipes, macros and coach
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/5 py-5 text-center text-[11px] text-white/25 space-y-1">
        <div>Plate Architect · AI-generated nutrition guidance — not medical advice.</div>
        <div>© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
        <div>Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
      </footer>
      <LaunchPopup region={profile.country === 'Sri Lanka' ? 'lk' : 'global'} onCta={onUpgrade} />
    </div>
  );
}
