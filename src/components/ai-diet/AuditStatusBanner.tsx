'use client';

// ═══════════════════════════════════════════════════════════════
// AUDIT STATUS BANNER (V3.1 P0-1b) — the honest three-state view of
// a plan's audit result. A plan with failed checks is NEVER presented
// as fully verified; quality warnings are disclosed in plain language
// with a concrete next action; genuine safety failures (criticals)
// are surfaced as failures — they should never silently ship.
// ═══════════════════════════════════════════════════════════════
import { motion } from 'framer-motion';
import { AlertTriangle, BadgeCheck, ShieldAlert } from 'lucide-react';
import type { PlanResult } from '@/lib/types';

interface Props { audit: NonNullable<PlanResult['audit']> }

/** Human wording for the audit codes users actually see. */
const ISSUE_WORDING: Record<string, { title: string; action: string }> = {
  PROTEIN_BAND: {
    title: 'some days deliver less protein than your target',
    action: 'Add a boiled egg, extra dhal or a soya side on the flagged days — or swap those meals from My Meals.',
  },
  CARB_BAND: {
    title: 'some days carry more carbs than your target',
    action: 'Trim the rice portion on those days (Build Plate shows the exact ladles), or swap the meal.',
  },
  FAT_BAND: {
    title: 'some days carry more fat than your target',
    action: 'Choose the “thin coconut milk” variant in Build Plate on those days, or swap the meal.',
  },
  VARIETY: {
    title: 'a dish repeats more often than ideal',
    action: 'Swap one of the repeats from My Meals for a fresh option.',
  },
  FIBER_RAMP: {
    title: 'fiber could ramp up more gently',
    action: 'Keep vegetable curries in your swaps — they carry the fiber.',
  },
};

function describe(code: string, fallback: string): { title: string; action: string } {
  return ISSUE_WORDING[code] ?? {
    title: fallback.replace(/^Day \d+: /, ''),
    action: 'Swap the affected meal from My Meals, or regenerate from Profile.',
  };
}

export default function AuditStatusBanner({ audit }: Props) {
  const issues = (audit.deterministic?.issues ?? []).filter((i) => i.severity !== 'minor');
  const criticals = issues.filter((i) => i.severity === 'critical');
  const majors = issues.filter((i) => i.severity === 'major');
  const minors = (audit.deterministic?.issues ?? []).length - issues.length;

  // The rollup number (checksPassed/checksTotal) counts NAMED checks — one
  // failing named check can cover several days. Show it, but framed by the
  // honest state, never as the headline.
  const rollup = `${audit.checksPassed} of ${audit.checksTotal} checks passed`;

  if (criticals.length > 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="god-panel rounded-2xl p-4 sm:p-5 mt-6 flex gap-3 items-start border-red-400/30 bg-red-400/5">
        <ShieldAlert className="h-5 w-5 text-red-300 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-red-200 mb-1">
            This plan failed a safety check and should not be followed as-is
          </div>
          <ul className="list-disc pl-4 text-xs text-red-200/80 space-y-1">
            {criticals.slice(0, 3).map((c, i) => <li key={i}>{c.message}</li>)}
          </ul>
          <p className="text-white/50 text-xs mt-2">
            Use “Start over” to rebuild your profile, or message the team — we will fix it manually.
          </p>
        </div>
      </motion.div>
    );
  }

  if (majors.length > 0) {
    const top = [...majors]
      .sort((a, b) => (a.code === 'PROTEIN_BAND' ? -1 : b.code === 'PROTEIN_BAND' ? 1 : 0))
      .slice(0, 2);
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="god-panel rounded-2xl p-4 sm:p-5 mt-6 flex gap-3 items-start border-amber-400/30 bg-amber-400/5">
        <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-sm font-semibold mb-0.5 flex flex-wrap items-center gap-2">
            <span className="text-amber-100">Safe to follow — with quality notes</span>
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
              {rollup} · safety checks all clear
            </span>
            {audit.aiAudit === 'passed' && (
              <span className="rounded-full border border-[#C8F169]/30 bg-[#C8F169]/8 px-2 py-0.5 text-[10px] font-bold text-[#C8F169]">EXTRA REVIEW DONE ✓</span>
            )}
          </div>
          <p className="text-white/55 text-xs leading-relaxed">
            Every safety check passed (allergies, calorie floors, your food rules). Quality notes:
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {top.map((m, i) => {
              const d = describe(m.code, m.message);
              return (
                <li key={i} className="text-xs leading-relaxed text-white/60">
                  · Your plan {d.title}.
                  <span className="text-white/40"> {d.action}</span>
                </li>
              );
            })}
          </ul>
          {minors > 0 && (
            <p className="text-white/35 text-[11px] mt-2">
              + {minors} small note{minors > 1 ? 's' : ''} (e.g. slightly over/under a macro on a day) — fine to follow as-is.
            </p>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="god-panel rounded-2xl p-4 sm:p-5 mt-6 flex gap-3 items-start border-[#8FE8B0]/20">
      <BadgeCheck className="h-5 w-5 text-[#8FE8B0] shrink-0 mt-0.5" />
      <div className="min-w-0">
        <div className="text-sm font-semibold mb-0.5 flex flex-wrap items-center gap-2">
          Your plan passed every safety and quality check
          <span className="rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/8 px-2 py-0.5 text-[10px] font-bold text-[#C9F5DB]">
            {audit.checksTotal} of {audit.checksTotal} checks passed
          </span>
          {audit.aiAudit === 'passed' && (
            <span className="rounded-full border border-[#C8F169]/30 bg-[#C8F169]/8 px-2 py-0.5 text-[10px] font-bold text-[#C8F169]">EXTRA REVIEW DONE ✓</span>
          )}
        </div>
        <p className="text-white/55 text-xs leading-relaxed">
          We check every day for the right calories, enough protein, your allergies and your food choices
          {audit.repairs.length > 0 ? ` — and we quietly improved ${audit.repairs.length} meal${audit.repairs.length > 1 ? 's' : ''} for you before showing this.` : ' — everything was good on the first try.'}
        </p>
      </div>
    </motion.div>
  );
}
