'use client';

// ═══════════════════════════════════════════════════════════════
// VISITOR PLATE DEMO (V3 Phase 5C) — safe, non-personalized taste
// of Smart Plate on the public landing. Server-computed illustrative
// portions against NEUTRAL targets; no profile, no storage, and a
// clear "personalized after your assessment" handoff.
// ═══════════════════════════════════════════════════════════════
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calculator, Info, Sparkles } from 'lucide-react';

interface DemoFood { id: string; en: string; si: string; emoji: string }
const DEMO_FOODS: DemoFood[] = [
  { id: 'rice-red', en: 'Red rice', si: 'රතු බත්', emoji: '🍚' },
  { id: 'rice-white', en: 'White rice', si: 'සුදු බත්', emoji: '🍚' },
  { id: 'fish-curry', en: 'Fish curry', si: 'මාළු කරි', emoji: '🐟' },
  { id: 'chicken-curry', en: 'Chicken curry', si: 'කුකුල් මස් කරි', emoji: '🍗' },
  { id: 'dhal-curry', en: 'Dhal curry', si: 'පරිප්පු කරි', emoji: '🥣' },
  { id: 'beans-curry', en: 'Beans curry', si: 'බෝංචි කරි', emoji: '🫛' },
  { id: 'pumpkin-curry', en: 'Pumpkin curry', si: 'වට්ටක්කා කරි', emoji: '🎃' },
  { id: 'gotukola-sambol', en: 'Gotukola sambol', si: 'ගොටුකොළ සම්බෝල', emoji: '🌿' },
  { id: 'pol-sambol', en: 'Pol sambol', si: 'පොල් සම්බෝල', emoji: '🥥' },
  { id: 'egg-boiled', en: 'Boiled egg', si: 'බිත්තර', emoji: '🥚' },
];

interface Result {
  ok: true; verdictLabelEn: string;
  totals: { kcal: number; protein: number; fiber: number };
  components: { foodId: string; household: { qty: number; unitEn: string }; grams: number; kcal: number }[];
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
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot: 'lunch', components: picked.map((id) => ({ foodId: id })) }),
      });
      const j = await r.json();
      if (j.ok) setResult(j);
    } catch { /* silent — demo only */ } finally { setBusy(false); }
  };

  const byId = Object.fromEntries(DEMO_FOODS.map((f) => [f.id, f]));

  return (
    <section className="god-root py-16 sm:py-20" data-section="plate-demo">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/10 px-4 py-1.5 text-xs font-bold text-[#8FE8B0]">
            <Sparkles className="h-3.5 w-3.5" /> {L('TRY IT — NO SIGNUP', 'නොමිලේ අත්හදා බලන්න (Try It Free)')}
          </div>
          <h2 className="god-heading mt-4 text-3xl font-black tracking-tight sm:text-4xl">
            {L("What's on your plate today?", 'අද ඔබේ පිඟානේ මොනවද තියෙන්නේ?')}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/50">
            {L(
              'Tap what you are having — we calculate an illustrative lunch portion. Personalized to YOUR numbers after the free assessment.',
              'ඔබ කන්න යන දේ තෝරන්න — නියැදි දවල් කෑමේ ප්‍රමාණයක් ගණනය වේ. නොමිලේ තොරතුරු වලින් පසු ඔබේම ඉලක්ක වලට ගැලපෙන ලෙස වෙනස් වේ.',
            )}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {DEMO_FOODS.map((f) => {
            const on = picked.includes(f.id);
            return (
              <button key={f.id} onClick={() => toggle(f.id)} aria-pressed={on}
                className={`god-touch rounded-full border px-3.5 py-2.5 text-xs font-semibold transition ${
                  on ? 'border-[#C8F169]/60 bg-[#C8F169]/15 text-[#C8F169]' : 'border-white/10 bg-white/5 text-white/60 hover:border-white/25'
                }`}>
                <span className="mr-1">{f.emoji}</span>{si ? f.si : f.en}
              </button>
            );
          })}
        </div>

        <div className="mt-5 text-center">
          <Button onClick={calculate} disabled={busy || !picked.length}
            className="bg-[#C8F169] px-6 py-5 text-sm font-black text-black hover:bg-[#A9D94A]">
            <Calculator className="mr-2 h-4 w-4" />
            {L('See an illustrative portion', 'නියැදි ප්‍රමාණයක් බලන්න')}
          </Button>
        </div>

        {result && (
          <div className="god-panel mx-auto mt-5 max-w-xl rounded-2xl p-4 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-3 py-1 text-[11px] font-black text-[#C8F169]">
                {L('Illustrative lunch', 'නියැදි දවල් කෑම')}
              </span>
              <span className="text-[11px] text-white/40">{result.totals.kcal} kcal · {result.totals.protein} g {L('protein', 'ප්‍රෝටීන්')}</span>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-white/60">
              {result.components.map((c) => (
                <li key={c.foodId}>
                  <span className="mr-1">{byId[c.foodId]?.emoji}</span>
                  <b className="text-white/85">{si ? byId[c.foodId]?.si : byId[c.foodId]?.en}</b> — {c.household.qty} {c.household.unitEn} ({c.grams} g · {c.kcal} kcal)
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-white/35">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              {L(
                'Illustrative only — neutral 2000 kcal reference, curated estimates. Your real portions come from your assessment, allergies and goals. General wellness info, not medical advice.',
                'නියැදි පමණි — මධ්‍යම 2000 kcal යොමුව, තෝරාගත් ඇස්තමේන්තු. ඔබේ ඇත්තම ප්‍රමාණ තොරතුරු, ඇලර්ජි සහ ඉලක්ක වලින් ලැබේ. සාමාන්‍ය සෞඛ්‍ය තොරතුරු පමණි.',
              )}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
