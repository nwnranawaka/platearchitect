'use client';

// ═══════════════════════════════════════════════════════════════
// CALORIE TEASER — the free-value registration engine. 4 inputs →
// instant runner calorie + protein targets (Mifflin-St Jeor BMR ×
// 1.55 moderate-activity multiplier, 1.6 g/kg endurance protein —
// the same NASM/ACSM math class the full engine uses). No signup
// needed; the CTA then offers the full 7-day plan.
// ═══════════════════════════════════════════════════════════════
import { useMemo, useState } from 'react';

interface Props {
  ctaHref: string;
}

export default function CalorieTeaser({ ctaHref }: Props) {
  const [gender, setGender] = useState<'m' | 'f'>('m');
  const [age, setAge] = useState(30);
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(70);

  const result = useMemo(() => {
    // Mifflin-St Jeor
    const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'm' ? 5 : -161);
    const tdee = bmr * 1.55; // moderate: running 3–5 days/week
    const calories = Math.round(tdee / 10) * 10;
    const protein = Math.round(weight * 1.6);
    return { calories, protein };
  }, [gender, age, height, weight]);

  const num = (v: string, fallback: number, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="god-panel rounded-3xl p-6 sm:p-8">
        <div className="text-center">
          <div className="text-xs font-bold tracking-[0.2em] text-[#C9F5DB] uppercase">තත්පර 60කින් · නොමිලේ</div>
          <h2 className="font-display text-2xl sm:text-3xl font-black mt-2">ඔබේ දිවීමට ගැලපෙන දෛනික කැලරි ඉලක්කය</h2>
          <p className="text-xs text-white/40 mt-1">ගිණුමක් අවශ්‍ය නැහැ — දැන්ම බලන්න</p>
        </div>

        <div className="mt-6 grid sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
          <div className="sm:col-span-2 flex gap-2">
            {(['m', 'f'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`flex-1 rounded-2xl border h-12 text-sm font-semibold transition-all ${
                  gender === g ? 'border-[#8FE8B0]/60 bg-[#8FE8B0]/10 text-white' : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/20'
                }`}
              >
                {g === 'm' ? 'පිරිමි' : 'ගැහැණු'}
              </button>
            ))}
          </div>
          {[
            { label: 'වයස (අවුරුදු)', value: age, set: (v: number) => setAge(v), min: 14, max: 90 },
            { label: 'උස (cm)', value: height, set: (v: number) => setHeight(v), min: 120, max: 220 },
          ].map((f) => (
            <label key={f.label} className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 h-12 flex items-center justify-between gap-3">
              <span className="text-xs text-white/45">{f.label}</span>
              <input
                type="number"
                inputMode="numeric"
                value={f.value}
                onChange={(e) => f.set(num(e.target.value, f.value, f.min, f.max))}
                className="bg-transparent text-right w-20 text-sm font-bold outline-none tabular-nums"
              />
            </label>
          ))}
          <label className="sm:col-span-2 rounded-2xl border border-white/10 bg-white/[0.02] px-4 h-12 flex items-center justify-between gap-3">
            <span className="text-xs text-white/45">බර (kg)</span>
            <input
              type="number"
              inputMode="numeric"
              value={weight}
              onChange={(e) => setWeight(num(e.target.value, weight, 30, 200))}
              className="bg-transparent text-right w-20 text-sm font-bold outline-none tabular-nums"
            />
          </label>
        </div>

        <div className="mt-5 grid sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
          <div className="rounded-2xl border border-[#8FE8B0]/30 bg-[#8FE8B0]/8 p-5 text-center">
            <div className="text-[10px] uppercase tracking-widest text-[#C9F5DB] font-bold">දෛනික කැලරි</div>
            <div className="font-display text-4xl font-black mt-1 tabular-nums">{result.calories.toLocaleString('en-US')}</div>
            <div className="text-[10px] text-white/35 mt-1">සතියට දින 3–5ක් දිවෙන මට්ටමට</div>
          </div>
          <div className="rounded-2xl border border-[#C8F169]/30 bg-[#C8F169]/8 p-5 text-center">
            <div className="text-[10px] uppercase tracking-widest text-[#C8F169] font-bold">ප්‍රෝටීන් ඉලක්කය</div>
            <div className="font-display text-4xl font-black mt-1 tabular-nums god-text-gold">{result.protein}g</div>
            <div className="text-[10px] text-white/35 mt-1">දිවීමට ගැලපෙන 1.6g/kg</div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <a href={ctaHref} className="god-btn-gold rounded-2xl h-13 px-8 inline-flex items-center justify-center font-bold text-sm py-3">
            මේ ඉලක්කයෙන් සති 7ක සම්පූර්ණ වැඩසටහම ලබාගන්න →
          </a>
          <div className="mt-2 text-[10px] text-white/30">
            සම්පූර්ණ ඇගයීම තව සලකුණු 20ක් දක්වා ක්‍රියාත්මක වේ — නින්ද, ආතතිය, කාලගුණය, සෞඛ්‍ය තත්ත්ව.
          </div>
        </div>
      </div>
    </section>
  );
}
