'use client';

// GOAL PROGRESS — honest pace vs the medically sane rate (NASM: fat loss
// 0.25–1% of body weight per week). Keeps expectations realistic and
// celebrates consistency over speed.
import { motion } from 'framer-motion';
import { Scale } from 'lucide-react';
import type { ProfileSummary } from '@/lib/store';
import type { PlanResult } from '@/lib/types';

export default function GoalProgress({ profile, plan, recent }: {
  profile: ProfileSummary;
  plan: PlanResult;
  recent: { date: string; energy: number; mood: string; weightKg: number | null }[];
}) {
  const weights = recent.filter((r) => typeof r.weightKg === 'number' && (r.weightKg as number) > 0).slice().reverse(); // oldest first
  const startW = profile.weightKg;
  const goal = profile.goal;

  // healthy pace band (kg/week) by goal — NASM/WHO-realistic
  const band = goal === 'fat_loss'
    ? { lo: 0.0025 * startW, hi: 0.01 * startW }
    : goal === 'muscle_gain'
      ? { lo: 0.001 * startW, hi: 0.005 * startW }
      : { lo: -0.001 * startW, hi: 0.001 * startW };

  let body: React.ReactNode;
  if (weights.length < 2) {
    // expected pace straight from the calorie math (7,700 kcal ≈ 1 kg)
    const tdeeApprox = Math.round(plan.targets?.calories / (goal === 'fat_loss' ? 0.8 : goal === 'muscle_gain' ? 1.1 : 1));
    const perWeek = goal === 'fat_loss'
      ? Math.max(0.2, ((tdeeApprox - (plan.targets?.calories ?? 0)) * 7) / 7700)
      : goal === 'muscle_gain'
        ? Math.max(0.1, (((plan.targets?.calories ?? 0) - tdeeApprox) * 7) / 7700)
        : 0;
    body = (
      <p className="text-white/55 text-sm leading-relaxed">
        {perWeek > 0.05
          ? <>At your calorie target, a healthy realistic pace is about <b className="text-white/85">{perWeek.toFixed(1)} kg per week</b> — steady wins. Log your weight at check-in and your progress line appears here.</>
          : <>Your goal is to hold steady and stay strong. Log your weight at check-in and your trend appears here.</>}
      </p>
    );
  } else {
    const first = weights[0];
    const last = weights[weights.length - 1];
    const days = Math.max(3, (new Date(last.date).getTime() - new Date(first.date).getTime()) / 86_400_000);
    const weeks = days / 7;
    const change = (last.weightKg as number) - (first.weightKg as number); // negative = lost
    const perWeek = change / weeks;
    const done = goal === 'fat_loss' ? -change : goal === 'muscle_gain' ? change : Math.abs(change);
    const pace = Math.abs(perWeek);
    const status = pace === 0 ? 'steady'
      : pace >= band.lo && pace <= band.hi ? 'on-track'
      : pace > band.hi ? 'fast' : 'slow';
    const statusChip = status === 'on-track'
      ? { cls: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300', txt: 'ON A HEALTHY PACE' }
      : status === 'fast'
        ? { cls: 'border-amber-400/40 bg-amber-400/10 text-amber-300', txt: 'FASTER THAN RECOMMENDED' }
        : { cls: 'border-[#8FE8B0]/40 bg-[#8FE8B0]/10 text-[#C9F5DB]', txt: 'STEADY — KEEP SHOWING UP' };
    const pct = Math.min(100, Math.max(6, Math.round((done / Math.max(0.01, band.hi * weeks)) * 100)));
    body = (
      <>
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <div className="font-display font-black text-2xl tabular-nums">
              {change === 0 ? '±0.0' : (change > 0 ? '+' : '') + change.toFixed(1)} <span className="text-sm font-bold text-white/40">kg</span>
            </div>
            <div className="text-[11px] text-white/40 mt-0.5">from your first check-in ({(first.weightKg as number).toFixed(1)} kg → {(last.weightKg as number).toFixed(1)} kg)</div>
          </div>
          <span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${statusChip.cls}`}>{statusChip.txt}</span>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-[10px] text-white/40 mb-1">
            <span>healthy zone: {band.lo.toFixed(2)}–{band.hi.toFixed(2)} kg/wk</span>
            <span>you: {perWeek.toFixed(2)} kg/wk</span>
          </div>
          <div className="h-2 rounded-full bg-white/8 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-[#C8F169] to-[#C9F5DB]" style={{ width: pct + '%' }} />
          </div>
        </div>
        {status === 'fast' && goal === 'fat_loss' && (
          <p className="text-[11px] text-amber-200/70 mt-2">Losing faster than ~1% of your body weight per week can cost muscle. If you feel good, fine — if not, tell us and we will raise your calories a little.</p>
        )}
      </>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="god-panel rounded-3xl p-6">
      <h4 className="font-semibold flex items-center gap-2 mb-3"><Scale className="h-4 w-4 text-[#C8F169]" /> Your goal, honestly tracked</h4>
      {body}
    </motion.div>
  );
}
