'use client';

// ═══════════════════════════════════════════════════════════════
// VISITOR PLATE SIMULATOR — safe, non-personalized taste of
// Smart Plate on / and /lk. Server-computed illustrative portions
// in household spoonfuls (1 serving spoon ≈ 90 g cooked rice).
// ═══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calculator, Info, Sparkles } from 'lucide-react';
import { LANDING_ASSETS } from '@/lib/year-end-offer';

interface DemoFood { id: string; en: string; si: string; emoji: string }
const DEMO_FOODS: DemoFood[] = [
  { id: 'rice-red', en: 'Red rice', si: 'රතු බත්', emoji: '🍚' },
  { id: 'rice-white', en: 'White rice', si: 'සුදු බත්', emoji: '🍚' },
  { id: 'fish-curry', en: 'Fish curry (Ambul Thiyal)', si: 'මාළු අම්බුල් තියල්', emoji: '🐟' },
  { id: 'chicken-curry', en: 'Chicken curry', si: 'කුකුල් මස් කරි', emoji: '🍗' },
  { id: 'dhal-curry', en: 'Dhal curry', si: 'පරිප්පු කරි', emoji: '🥣' },
  { id: 'beans-curry', en: 'Beans curry', si: 'බෝංචි කරි', emoji: '🫛' },
  { id: 'pumpkin-curry', en: 'Pumpkin curry', si: 'වට්ටක්කා කරි', emoji: '🎃' },
  { id: 'gotukola-sambol', en: 'Gotukola mallum', si: 'ගොටුකොළ මැල්ලුම්', emoji: '🌿' },
  { id: 'pol-sambol', en: 'Pol sambol', si: 'පොල් සම්බෝල', emoji: '🥥' },
  { id: 'egg-boiled', en: 'Boiled egg', si: 'තම්බපු බිත්තර', emoji: '🥚' },
];

interface Result {
  ok: true;
  verdictLabelEn: string;
  totals: { kcal: number; protein: number; fiber: number };
  components: { foodId: string; household: { qty: number; unitEn: string; unitSi?: string }; grams: number; kcal: number }[];
  confidence: string;
}

export default function LandingPlateDemo({ si = false }: { si?: boolean }) {
  const L = (en: string, siT: string) => (si ? siT : en);
  const [picked, setPicked] = useState<string[]>(['rice-red', 'fish-curry', 'dhal-curry', 'pol-sambol']);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => {
    setResult(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 6 ? p : [...p, id]));
  };

  const calculate = async () => {
    if (!picked.length) return;
    setBusy(true);
    try {
      const r = await fetch('/api/plate/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot: 'lunch', components: picked.map((id) => ({ foodId: id })) }),
      });
      const j = await r.json();
      if (j.ok) setResult(j);
    } catch { /* silent — demo only */ } finally {
      setBusy(false);
    }
  };

  const byId = Object.fromEntries(DEMO_FOODS.map((f) => [f.id, f]));

  return (
    <section id="smart-plate" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20" data-section="plate-demo">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/10 px-4 py-1.5 text-xs font-bold text-[#8FE8B0]">
            <Sparkles className="h-3.5 w-3.5" /> {L('SMART PLATE SIMULATOR', 'Smart Plate අත්හදා බලන්න')}
          </div>
          <h2 className="font-display mt-4 text-3xl font-black tracking-tight sm:text-4xl">
            {L('Pick your dishes. See the plate balance itself.', 'ඔයා කන කෑම තෝරන්න — පිඟාන ගාණට හැදෙන හැටි බලන්න.')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-white/55 leading-relaxed">
            {L(
              'No kitchen scale required. Portions adjust automatically in everyday household units — 1 serving spoon ≈ 90 g cooked rice.',
              'කිචන් ස්කේල් ඕනේ නෑ. ගෙදර හැන්දෙන්ම මනින්න පුළුවන් — බත් හැඳි 1ක් ≈ ග්‍රෑම් 90යි. ඔයා ආස කෑම තෝරලා නියැදි දවල් පිඟාන බලන්න.',
            )}
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {DEMO_FOODS.map((f) => {
              const on = picked.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggle(f.id)}
                  aria-pressed={on}
                  className={`god-touch rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    on
                      ? 'border-[#C8F169]/60 bg-[#C8F169]/15 text-[#C8F169]'
                      : 'border-white/10 bg-white/5 text-white/65 hover:border-white/25'
                  }`}
                >
                  <span className="mr-1">{f.emoji}</span>{si ? f.si : f.en}
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <Button
              type="button"
              onClick={calculate}
              disabled={busy || !picked.length}
              className="god-btn-gold h-12 px-6 rounded-xl text-sm font-black"
            >
              <Calculator className="mr-2 h-4 w-4" />
              {busy
                ? L('Calculating plate…', 'ගණනය වෙනවා…')
                : L('Preview plate portions', 'පිඟානේ ප්‍රමාණ බලන්න')}
            </Button>
          </div>

          {result && (
            <div className="god-panel mt-5 rounded-2xl p-4 text-left border-[#C8F169]/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-3 py-1 text-[11px] font-black text-[#C8F169]">
                  {L('Balanced lunch plate', 'සමබර දවල් පිඟාන')}
                </span>
                <span className="text-xs text-white/55 font-semibold tabular-nums">
                  {result.totals.kcal} kcal · {result.totals.protein} g {L('protein', 'ප්‍රෝටීන්')}
                </span>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-white/70">
                {result.components.map((c) => (
                  <li key={c.foodId}>
                    <span className="mr-1.5">{byId[c.foodId]?.emoji}</span>
                    <b className="text-white">{si ? byId[c.foodId]?.si : byId[c.foodId]?.en}</b> — {c.household.qty}{' '}
                    {si ? (c.household.unitSi ?? c.household.unitEn) : c.household.unitEn} ({c.grams} g · {c.kcal} kcal)
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/40">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {L(
                  'Sample balanced plate (1 serving spoon ≈ 90 g cooked rice). Your exact portions calibrate to your body in the 4-minute quiz.',
                  'නියැදි සමබර පිඟානක් (බත් හැඳි 1 ≈ ග්‍රෑම් 90). ඔයාගේ ඇඟට ගැළපෙන නියම ප්‍රමාණ ප්‍රශ්න 24කින් පස්සේ හරියටම ලැබේවි.',
                )}
              </p>
            </div>
          )}
        </div>

        {/* Visual plate + global/local variety showcase (exact prompt A5 assets only) */}
        <div className="space-y-4">
          <div className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
            <img
              src={LANDING_ASSETS.smartPlateMain}
              alt={L('Balanced Sri Lankan curry plate with rice, dhal, greens and pol sambol', 'බත්, පරිප්පු, මැල්ලුම් සහ පොල් සම්බෝල සමඟ සමබර පිඟාන')}
              className="w-full aspect-[4/3] object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/85 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-white/85">
                {L('Serving spoon ≈ 90 g cooked rice', 'බත් හැඳි 1ක් ≈ ග්‍රෑම් 90යි')}
              </span>
              <span className="rounded-full border border-[#C8F169]/40 bg-black/60 px-3 py-1 text-[10px] font-bold text-[#C8F169]">
                {L('229 Sri Lankan · 810 total dishes', 'ශ්‍රී ලාංකික 229 · මුළු වට්ටෝරු 810')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="relative rounded-2xl overflow-hidden border border-white/10">
              <img
                src={LANDING_ASSETS.smartPlateBreakfast}
                alt={L('Sri Lankan breakfast variety — kiribath, kola kenda and fresh fruit', 'කිරිබත්, කොළ කැඳ සහ නැවුම් පළතුරු උදේ ආහාරය')}
                className="w-full aspect-[4/3] object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-2.5 left-3 right-3 text-[11px] font-semibold text-white/85">
                {L('Kiribath & Kola Kenda mornings', 'කිරිබත් · කොළ කැඳ උදෑසන')}
              </div>
            </div>
            <div className="relative rounded-2xl overflow-hidden border border-white/10">
              <img
                src={LANDING_ASSETS.smartPlateMed}
                alt={L('Global cuisine variety across 90+ cuisines and 47 markets', 'රටවල් 47ක ආහාර සම්ප්‍රදායන් 90+')}
                className="w-full aspect-[4/3] object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-2.5 left-3 right-3 text-[11px] font-semibold text-white/85">
                {L('47 markets · 90+ cuisines', 'වෙළඳපොළ 47 · ක්‍රම 90+')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
