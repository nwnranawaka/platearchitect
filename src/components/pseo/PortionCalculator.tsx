'use client';

// Interactive portion slider — pSEO guide calculator (portion_slider_data_json).
// Live kcal/protein as the visitor drags; honest math from the calibrated data.
import { useState } from 'react';

interface PortionData {
  default_portion_grams: number;
  min_grams: number;
  max_grams: number;
  calorie_per_gram: number;
  protein_per_gram: number;
}

export default function PortionCalculator({ data, dish }: { data: PortionData; dish: string }) {
  const [grams, setGrams] = useState(data.default_portion_grams);
  const kcal = Math.round(grams * data.calorie_per_gram);
  const protein = Math.round(grams * data.protein_per_gram * 10) / 10;
  return (
    <div className="rounded-2xl border border-[#C8F169]/20 bg-[#C8F169]/[0.04] p-5">
      <h4 className="font-semibold text-sm text-[#C8F169] mb-1">
        Portion calculator — {dish}
      </h4>
      <p className="text-xs text-white/40 mb-4">
        Drag the portion. The math updates live — this is exactly how your plan scales every meal.
      </p>
      <input
        type="range" min={data.min_grams} max={data.max_grams} step={10} value={grams}
        onChange={(e) => setGrams(Number(e.target.value))}
        className="w-full accent-[#C8F169]" aria-label="Portion size in grams"
      />
      <div className="flex items-center justify-between mt-1 text-[10px] text-white/30 font-mono">
        <span>{data.min_grams} g</span><span>{grams} g</span><span>{data.max_grams} g</span>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-4 text-center">
        <div className="rounded-xl bg-black/30 border border-white/10 py-2">
          <div className="text-[9px] uppercase tracking-wider text-white/35">Portion</div>
          <div className="font-bold font-mono text-white">{grams} g</div>
        </div>
        <div className="rounded-xl bg-black/30 border border-white/10 py-2">
          <div className="text-[9px] uppercase tracking-wider text-white/35">Calories</div>
          <div className="font-bold font-mono text-[#C8F169]">{kcal}</div>
        </div>
        <div className="rounded-xl bg-black/30 border border-white/10 py-2">
          <div className="text-[9px] uppercase tracking-wider text-white/35">Protein</div>
          <div className="font-bold font-mono text-[#8FE8B0]">{protein} g</div>
        </div>
      </div>
    </div>
  );
}
