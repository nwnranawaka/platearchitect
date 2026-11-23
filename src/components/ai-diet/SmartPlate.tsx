'use client';

// ═══════════════════════════════════════════════════════════════
// SMART PLATE — the flagship plate builder (V3).
//   · Build My Plate: pick what's on your stove, get real portions
//   · What's Cooking at Home?: type it in Sinhala or English
//   · Follow My Plan: today's planned meals (link out)
// All nutrition math is SERVER-side (/api/plate/calculate) — this
// component only renders results. Bilingual EN/SI throughout; SI
// leads when the profile's country is Sri Lanka.
// ═══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Activity, Calculator, ChefHat, Check, Clock3, Info, Lock, LockOpen, Plus, Save,
  ArrowLeftRight, Trash2, UtensilsCrossed, AlertTriangle, Sparkles, Undo2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ProfileSummary } from '@/lib/store';
import type { PlanResult } from '@/lib/types';

interface FoodItem {
  id: string; nameEn: string; nameSi: string; emoji: string;
  category: string; kcalPer100: number;
  macros: { protein: number; carbs: number; fat: number; fiber: number } | null;
  units: { en: string; si: string; grams: number }[];
  typicalG: number; minG: number; maxG: number;
  variants: { id: string; en: string; si: string; fatMult: number }[] | null;
  allergens: string[]; sourceTier: string;
}
interface Category { id: string; en: string; si: string }

interface Selected {
  foodId: string;
  grams: number;
  variantId: string | null;
  locked: boolean;
}

interface CalcComponent {
  foodId: string; nameEn: string; nameSi: string; emoji: string;
  grams: number; variantLabelEn: string | null; variantLabelSi: string | null;
  household: { qty: number; unitEn: string; unitSi: string };
  macros: { protein: number; carbs: number; fat: number; fiber: number };
  kcal: number; reason: string; reasonSi: string; sourceTier: string;
}

interface CalcResult {
  ok: true; verdict: 'fits' | 'adjust' | 'review';
  verdictLabelEn: string; verdictLabelSi: string;
  components: CalcComponent[];
  totals: { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
  slotTarget: { kcal: number; protein: number; fiber: number };
  deltas: { kcalPct: number; proteinPct: number };
  macroEnergyGapPct: number;
  assumptions: string[]; warnings: string[];
  confidence: 'high' | 'medium' | 'estimate';
}

interface Props {
  profile: ProfileSummary;
  plan: PlanResult;
  onPlanUpdate?: (p: PlanResult) => void;
}

const SLOTS = [
  { id: 'breakfast', en: 'Breakfast', si: 'උදේ කෑම', icon: '🌅' },
  { id: 'lunch', en: 'Lunch', si: 'දවල් කෑම', icon: '☀️' },
  { id: 'dinner', en: 'Dinner', si: 'රාත්‍රී කෑම', icon: '🌙' },
] as const;

function defaultSlot(): string {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  return 'dinner';
}

export default function SmartPlate({ profile, plan, onPlanUpdate }: Props) {
  // V3.1: explicit language preference — the interface language no longer
  // follows the profile COUNTRY (that produced mixed-language demos: an
  // English-language user with a Sri Lanka profile saw Sinhala labels).
  const [lang, setLang] = useState<'en' | 'si'>(() => {
    if (typeof window === 'undefined') return profile.country === 'Sri Lanka' ? 'si' : 'en';
    const stored = window.localStorage.getItem('pa-plate-lang');
    if (stored === 'en' || stored === 'si') return stored;
    return profile.country === 'Sri Lanka' ? 'si' : 'en';
  });
  const si = lang === 'si';
  const L = (en: string, siTxt: string) => (si ? siTxt : en);

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [mode, setMode] = useState<'build' | 'cooking'>('build');
  const [slot, setSlot] = useState<string>(defaultSlot());
  const [selected, setSelected] = useState<Selected[]>([]);
  const [cookingText, setCookingText] = useState('');
  const [cookingParsed, setCookingParsed] = useState<{ matches: { foodId: string; text: string }[]; unknown: string[] } | null>(null);
  const [result, setResult] = useState<CalcResult | null>(null);
  const [rejection, setRejection] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [replaceDay, setReplaceDay] = useState(1);
  const [saves, setSaves] = useState<{ id: string; name: string; slot: string; components: Selected[] }[]>([]);

  useEffect(() => {
    fetch('/api/plate/foods')
      .then((r) => r.json())
      .then((j) => { setFoods(j.foods ?? []); setCategories(j.categories ?? []); })
      .catch(() => toast.error('Could not load the food list.'));
    fetch(`/api/plate/save?profileId=${profile.id}`)
      .then((r) => r.json())
      .then((j) => setSaves(j.saves ?? []))
      .catch(() => { /* non-blocking */ });
  }, [profile.id]);

  const foodsById = useMemo(() => Object.fromEntries(foods.map((f) => [f.id, f])), [foods]);
  const selectedFoods = useMemo(
    () => selected.map((s) => ({ s, f: foodsById[s.foodId] })).filter((x) => x.f),
    [selected, foodsById],
  );

  const toggleFood = (id: string) => {
    setResult(null); setRejection(null);
    setSelected((prev) => {
      if (prev.some((p) => p.foodId === id)) return prev.filter((p) => p.foodId !== id);
      const f = foodsById[id];
      if (!f) return prev;
      return [...prev, { foodId: id, grams: f.typicalG, variantId: f.variants?.[0]?.id ?? null, locked: false }].slice(0, 12);
    });
  };

  const patchSelected = (foodId: string, patch: Partial<Selected>) => {
    setResult(null);
    setSelected((prev) => prev.map((p) => (p.foodId === foodId ? { ...p, ...patch } : p)));
  };

  const stepG = (foodId: string, dir: 1 | -1) => {
    const f = foodsById[foodId];
    if (!f) return;
    const units = [...f.units].sort((a, b) => a.grams - b.grams);
    const fine = units[0]?.grams && units[0].grams <= 20 ? units[0].grams : 15;
    setSelected((prev) => prev.map((p) => {
      if (p.foodId !== foodId) return p;
      const g = Math.min(f.maxG, Math.max(f.minG, p.grams + dir * fine));
      return { ...p, grams: Math.round(g) };
    }));
    setResult(null);
  };

  const parseCooking = () => {
    if (!cookingText.trim()) return;
    setBusy(true);
    fetch('/api/plate/parse', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cookingText }),
    })
      .then((r) => r.json())
      .then((j) => {
        setCookingParsed({ matches: j.matches ?? [], unknown: j.unknown ?? [] });
        if (j.matches?.length) {
          setSelected(j.matches.slice(0, 12).map((m: { foodId: string }) => ({
            foodId: m.foodId, grams: foodsById[m.foodId]?.typicalG ?? 90,
            variantId: foodsById[m.foodId]?.variants?.[0]?.id ?? null, locked: false,
          })));
          setResult(null); setRejection(null);
        }
      })
      .catch(() => toast.error('Could not read that — try listing the dishes.'))
      .finally(() => setBusy(false));
  };

  const calculate = useCallback(async () => {
    if (!selected.length) return;
    setBusy(true); setResult(null); setRejection(null);
    try {
      const r = await fetch('/api/plate/calculate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slot, profileId: profile.id,
          components: selected.map((s) => ({ foodId: s.foodId, grams: s.grams, variantId: s.variantId })),
          lockFoodIds: selected.filter((s) => s.locked).map((s) => s.foodId),
        }),
      });
      const j = await r.json();
      if (j.ok) setResult(j);
      else setRejection(j.reasons ?? ['The plate could not be calculated.']);
    } catch {
      toast.error('Calculation failed — please try again.');
    } finally {
      setBusy(false);
    }
  }, [slot, selected, profile.id]);

  // V3.1: undo the last swap/replace (restores the audited prior plan)
  const undoLast = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/plan/undo', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: profile.id }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Nothing to undo');
      if (onPlanUpdate) onPlanUpdate(j.plan);
      toast.success(L('Restored the previous meal.', 'පෙර කෑම නැවත පිහිටුවාන්.'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Undo failed');
    } finally {
      setBusy(false);
    }
  };

  const savePlate = async () => {
    if (!result || !selected.length) return;
    const name = saveName.trim() || `${SLOTS.find((s) => s.id === slot)?.en} plate · ${new Date().toLocaleDateString()}`;
    setBusy(true);
    try {
      const r = await fetch('/api/plate/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id, name, slot,
          components: selected.map((s) => ({ foodId: s.foodId, grams: s.grams, variantId: s.variantId })),
          totals: result.totals,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Save failed');
      toast.success(L('Favorite plate saved.', 'ප්‍රියතම පිඟ සුරැකිණි.'));
      setSaveName('');
      const list = await fetch(`/api/plate/save?profileId=${profile.id}`).then((x) => x.json());
      setSaves(list.saves ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const replaceMeal = async () => {
    if (!selected.length) return;
    setBusy(true);
    try {
      const r = await fetch('/api/plan/replace', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id, day: replaceDay, slot,
          components: selected.map((s) => ({ foodId: s.foodId, grams: s.grams, variantId: s.variantId })),
          lockFoodIds: selected.filter((s) => s.locked).map((s) => s.foodId),
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Replace failed');
      if (onPlanUpdate) onPlanUpdate(j.plan);
      toast.success(L(
        `Day ${replaceDay} ${slot} replaced — the week was re-audited (${j.plan.audit?.checksPassed ?? '?'}/${j.plan.audit?.checksTotal ?? '?'} checks).`,
        `දින ${replaceDay} ${SLOTS.find((s) => s.id === slot)?.si} මාරු කළා — සතිය නැවත විභාග කළා.`,
      ));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Replace failed');
    } finally {
      setBusy(false);
    }
  };

  const logEaten = async () => {
    if (!result || !selected.length) return;
    setBusy(true);
    try {
      const r = await fetch('/api/plate/log', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id, slot,
          components: selected.map((s) => ({ foodId: s.foodId, grams: s.grams, variantId: s.variantId })),
          totals: result.totals,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'Log failed');
      toast.success(L('Logged as eaten — your plan stays untouched.', 'කෑ බව සටහන් කළා — සැලසුම නොවෙනස් වේ.'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Log failed');
    } finally {
      setBusy(false);
    }
  };

  const verdictColor = result?.verdict === 'fits' ? 'text-[#C8F169] border-[#C8F169]/40 bg-[#C8F169]/10'
    : result?.verdict === 'adjust' ? 'text-[#8FE8B0] border-[#8FE8B0]/40 bg-[#8FE8B0]/10'
    : 'text-amber-300 border-amber-400/40 bg-amber-400/10';

  // ── FitBite glycemic delta projection — deterministic estimate from the
  // live plate mix (carb load − fiber damping + protein sufficiency). A
  // directional coaching number, clearly labeled as an estimate, never a
  // glucose measurement.
  const glycemic = useMemo(() => {
    let carbs = 0, fiber = 0, protein = 0;
    for (const s of selected) {
      const f = foodsById[s.foodId];
      if (!f?.macros) continue;
      const k = s.grams / 100;
      carbs += (f.macros.carbs ?? 0) * k;
      fiber += (f.macros.fiber ?? 0) * k;
      protein += (f.macros.protein ?? 0) * k;
    }
    const hasPlate = selected.length > 0;
    const raw = Math.round(carbs * 0.55 - fiber * 1.8 + Math.max(0, 10 - protein * 0.12));
    const delta = Math.max(3, Math.min(45, raw || 3));
    const tone = delta < 25 ? 'ok' : delta <= 35 ? 'watch' : 'ok';
    const label = !hasPlate
      ? L('Reference plate · Optimal', 'යොමු පිඟාන · ප්‍රශස්ත')
      : delta < 25 ? L('Optimal — fiber is damping the curve', 'ප්‍රශස්ත — තුන්දු රසායනික ධාරාව මැඩෙයි')
        : delta <= 35 ? L('Watch — add a leafy side to flatten it', 'නිරීක්ෂණය — කොළ එකතු කර සමතලා කරන්න')
          : L('High — swap a staple for a pulse', 'ඉහළයි — පිඟානේ ධාන්‍ය වෙනුවට බිජු එකතු කරන්න');
    return { delta: `+${delta}`, tone, label, hasPlate };
  }, [selected, foodsById, si, L]);

  return (
    <div className="space-y-5 pb-8">
      {/* headline */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/30 bg-[#C8F169]/10 px-3 py-1 text-[11px] font-bold text-[#C8F169]">
          <Sparkles className="h-3 w-3" /> {L('SMART PLATE', 'ස්මාර්ට් ප්ලේට්')}
        </div>
        <h2 className="god-heading mt-2 text-2xl font-black tracking-tight sm:text-3xl">
          {L('Build your plate from what\'s at home', 'ගෙදර තියෙන ආහාරෙන් ඔබේ පිඟ හදන්න')}
        </h2>
        <p className="mt-1.5 text-sm text-white/50">
          {L(
            'Pick your rice, curries and sambol — we calculate honest portions for YOUR targets in household measures.',
            'බත්, කරි සහ සම්බෝල තෝරන්න — ඔබේ ඉලක්ක සඳහා ගෘහ මිනුම්වලින් නිවැරදි ප්‍රමාණ අපි ගණනය කරනවා.',
          )}
        </p>
      </div>

      {/* ── FitBite plate hero — top-down plate + callout pins + glycemic delta ── */}
      <div className="god-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <div className="grid sm:grid-cols-[220px_1fr] gap-5 items-center">
          {/* top-down ceramic plate */}
          <div className="relative mx-auto w-[220px] h-[220px] shrink-0">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-stone-200/95 via-stone-100/90 to-stone-300/90 shadow-[inset_0_2px_18px_rgba(0,0,0,0.18),0_12px_30px_rgba(0,0,0,0.45)]" />
            <div className="absolute inset-[14px] rounded-full border-2 border-stone-400/30" />
            <div className="absolute top-[10%] left-1/2 -translate-x-1/2 text-3xl" title="Red rice">🍚</div>
            <div className="absolute top-[42%] left-[13%] text-3xl" title="Parippu dhal">🟡</div>
            <div className="absolute top-[42%] right-[13%] text-3xl" title="Seer fish">🐟</div>
            <div className="absolute bottom-[9%] left-1/2 -translate-x-1/2 text-3xl" title="Gotukola sambol">🥗</div>
            <div className="absolute inset-[30%] rounded-full bg-[#C8F169]/10 border border-[#C8F169]/20" />
          </div>
          {/* floating callout pins — the 4 core Sri Lankan components */}
          <div className="space-y-2">
            {[
              { e: '🍚', en: 'Red rice — 1 cup', si: 'රතු කැකුළු බත් · 1 කෝප්පය', kcal: 210 },
              { e: '🟡', en: 'Parippu dhal — 2 spoons', si: 'පරිප්පු හොදි · හැඳි 2', kcal: 115 },
              { e: '🐟', en: 'Seer fish — 1 piece / 100 g', si: 'තෝර මාළු · 1 කෑල්ල / 100 g', kcal: 135 },
              { e: '🥗', en: 'Gotukola sambol — 3 spoons', si: 'ගොටුකොළ සම්බෝල · හැඳි 3', kcal: 28 },
            ].map((c) => (
              <div key={c.en}
                className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0B2416]/70 backdrop-blur-xl px-3 py-2 shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
                <span className="text-lg shrink-0">{c.e}</span>
                <span className="text-xs font-semibold text-white/85 min-w-0 truncate">{si ? c.si : c.en}</span>
                <span className="ml-auto text-[11px] font-mono font-bold text-[#C8F169] tabular-nums shrink-0">{c.kcal} kcal</span>
              </div>
            ))}
          </div>
        </div>
        {/* glycemic delta projection meter */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 flex items-center gap-3">
          <Activity className="h-4 w-4 text-[#8FE8B0] shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-widest font-bold text-white/40">{L('Glycemic Delta Projection', 'ග්ලයිසීමික් ඩෙල්ටා ප්‍රක්ෂේපණය')}</div>
            <div className={`text-sm font-bold font-mono ${glycemic.tone === 'ok' ? 'text-[#8FE8B0]' : 'text-amber-300'}`}>
              {glycemic.label}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-display text-xl font-black font-mono text-white">{glycemic.delta}</div>
            <div className="text-[9px] uppercase tracking-wider text-white/35">mg/dL est.</div>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-white/25 leading-relaxed">
          {L('Directional estimate from your plate mix of carbs, fiber and protein — not a glucose measurement.', 'ඔබේ පිඟානේ කාබෝහයිඩ්‍රේට්, තුන්දු සහ ප්‍රෝටීන් අනුපාතයෙන් ලැබෙන දිශානුගාමී ඇස්තමේන්තුවක් — ග්ලූකෝස් මිනුමක් නොවේ.')}
        </p>
      </div>

      {/* slot picker */}
      <div className="flex gap-2">
        {SLOTS.map((s) => (
          <button key={s.id} onClick={() => { setSlot(s.id); setResult(null); }}
            className={`god-touch flex-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
              slot === s.id ? 'border-[#C8F169]/50 bg-[#C8F169]/15 text-[#C8F169]' : 'border-white/10 bg-white/5 text-white/50'
            }`}>
            <span className="mr-1">{s.icon}</span>{L(s.en, s.si)}
          </button>
        ))}
      </div>

      {/* mode toggle */}
      <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
        <button onClick={() => setMode('build')}
          className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${mode === 'build' ? 'bg-[#C8F169] text-black' : 'text-white/60'}`}>
          <ChefHat className="mr-1.5 inline h-3.5 w-3.5" />{L('Build My Plate', 'මගේ පිඟ හදන්න')}
        </button>
        <button onClick={() => setMode('cooking')}
          className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${mode === 'cooking' ? 'bg-[#C8F169] text-black' : 'text-white/60'}`}>
          <UtensilsCrossed className="mr-1.5 inline h-3.5 w-3.5" />{L("What's Cooking at Home?", 'අද ගෙදර මොනවද තියෙන්නේ?')}
        </button>
      </div>

      {mode === 'cooking' && (
        <div className="god-panel rounded-2xl p-4">
          <textarea
            value={cookingText}
            onChange={(e) => setCookingText(e.target.value)}
            rows={3}
            inputMode="text"
            placeholder={L(
              'e.g. rice, fish curry, dhal, beans, pol sambol',
              'උදා: අද බත්, පරිප්පු, මාළු කරි, බෝංචි, පොල් සම්බෝල තියෙනවා',
            )}
            className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-base text-white/90 placeholder:text-white/30 focus:border-[#C8F169]/50 focus:outline-none"
          />
          <div className="mt-3 flex items-center gap-2">
            <Button onClick={parseCooking} disabled={busy || !cookingText.trim()}
              className="bg-[#C8F169] font-bold text-black hover:bg-[#A9D94A]">
              {L('Find the dishes', 'සොයන්න')}
            </Button>
            {cookingParsed && (
              <span className="text-xs text-white/50">
                {cookingParsed.matches.length} {L('matched', 'ගැලපුණා')}
                {cookingParsed.unknown.length > 0 && ` · ${cookingParsed.unknown.length} ${L('not recognized', 'හඳුනගත්තේ නැහැ')}: ${cookingParsed.unknown.join(', ')}`}
              </span>
            )}
          </div>
        </div>
      )}

      {mode === 'build' && (
        <div className="space-y-4">
          {categories.map((cat) => {
            const items = foods.filter((f) => f.category === cat.id);
            if (!items.length) return null;
            return (
              <div key={cat.id}>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
                  {L(cat.en, cat.si)}
                </div>
                <div className="flex flex-wrap gap-2">
                  {items.map((f) => {
                    const on = selected.some((s) => s.foodId === f.id);
                    return (
                      <button key={f.id} onClick={() => toggleFood(f.id)}
                        className={`god-touch rounded-full border px-3 py-2 text-xs font-semibold transition ${
                          on
                            ? 'border-[#C8F169]/60 bg-[#C8F169]/15 text-[#C8F169]'
                            : 'border-white/10 bg-white/5 text-white/65 hover:border-white/25'
                        }`}>
                        <span className="mr-1">{f.emoji}</span>{si ? f.nameSi : f.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* selected components */}
      {selectedFoods.length > 0 && (
        <div className="god-panel space-y-3 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/40">
            {L('Your plate', 'ඔබේ පිඟ')} · {selectedFoods.length}
          </div>
          {selectedFoods.map(({ s, f }) => (
            <div key={s.foodId} className="rounded-xl border border-white/10 bg-black/25 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1 text-sm font-semibold text-white/85">
                  <span className="mr-1.5">{f.emoji}</span>{si ? f.nameSi : f.nameEn}
                </div>
                <button onClick={() => patchSelected(s.foodId, { locked: !s.locked })}
                  title={L(s.locked ? 'Unlock amount' : 'Keep my amount fixed', s.locked ? 'ප්‍රමාණය අගුලු හරින්න' : 'මගේ ප්‍රමාණය එලෙසම තබන්න')}
                  className={`god-touch rounded-lg border px-2 py-1.5 ${s.locked ? 'border-[#C8F169]/50 text-[#C8F169]' : 'border-white/10 text-white/40'}`}>
                  {s.locked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => toggleFood(s.foodId)}
                  className="god-touch rounded-lg border border-white/10 px-2 py-1.5 text-white/40 hover:text-red-300">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5">
                  <button onClick={() => stepG(s.foodId, -1)} className="god-touch rounded-md px-2.5 py-1.5 text-sm font-bold text-white/70">−</button>
                  <span className="min-w-[64px] text-center text-sm font-bold text-white/85">{s.grams} g</span>
                  <button onClick={() => stepG(s.foodId, 1)} className="god-touch rounded-md px-2.5 py-1.5 text-sm font-bold text-white/70">+</button>
                </div>
                {f.variants && f.variants.length > 0 && (
                  <select
                    value={s.variantId ?? f.variants[0].id}
                    onChange={(e) => patchSelected(s.foodId, { variantId: e.target.value })}
                    className="god-touch min-h-[44px] rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white/75"
                  >
                    {f.variants.map((v) => (
                      <option key={v.id} value={v.id}>{si ? v.si : v.en}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          ))}

          <Button onClick={calculate} disabled={busy}
            className="w-full bg-[#C8F169] py-4 text-base font-black text-black hover:bg-[#A9D94A]">
            <Calculator className="mr-2 h-4 w-4" />
            {L('Calculate my portions', 'මගේ ප්‍රමාණ ගණනය කරන්න')}
          </Button>
        </div>
      )}

      {/* rejection */}
      {rejection && (
        <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
          <div className="mb-1 flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4" />
            {L('This plate needs a change', 'මේ පිඟට වෙනසක් ඕනෑ')}</div>
          <ul className="list-disc space-y-1 pl-5">{rejection.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </div>
      )}

      {/* result */}
      {result && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="god-panel rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-black ${verdictColor}`}>
                <Check className="mr-1 inline h-3.5 w-3.5" />
                {L(result.verdictLabelEn, result.verdictLabelSi)}
              </span>
              <span className="text-[11px] text-white/40">
                {L('confidence', 'විශ්වාසය')}: {
                  result.confidence === 'estimate' ? L('curated estimate', 'තෝරාගත් ඇස්තමේන්තුව')
                    : result.confidence === 'medium' ? L('medium', 'මධ්‍යම') : L('high', 'ඉහළ')
                }
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { label: L('Energy', 'ශක්තිය'), val: `${result.totals.kcal}`, sub: `${L('target', 'ඉලක්කය')} ${result.slotTarget.kcal}` },
                { label: L('Protein', 'ප්‍රෝටීන්'), val: `${result.totals.protein} g`, sub: `${L('target', 'ඉලක්කය')} ${result.slotTarget.protein} g` },
                { label: L('Fiber', 'තන්තු'), val: `${result.totals.fiber} g`, sub: `${L('goal', 'ඉලක්කය')} ${result.slotTarget.fiber} g` },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-white/40">{s.label}</div>
                  <div className="mt-1 text-lg font-black text-[#C8F169]">{s.val}</div>
                  <div className="text-[10px] text-white/35">{s.sub}</div>
                </div>
              ))}
            </div>

            <div className="mt-3 text-center text-[11px] text-white/40">
              {result.deltas.kcalPct >= 0 ? '+' : ''}{result.deltas.kcalPct}% {L('energy', 'ශක්තිය')} ·
              {' '}{result.deltas.proteinPct >= 0 ? '+' : ''}{result.deltas.proteinPct}% {L('protein vs this meal\'s budget', 'ප්‍රෝටීන් මේ කෑමේ සීමාවට')}
            </div>
          </div>

          {/* per-component portions */}
          <div className="god-panel divide-y divide-white/5 rounded-2xl p-2">
            {result.components.map((c) => (
              <div key={c.foodId} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white/85">
                      <span className="mr-1.5">{c.emoji}</span>{si ? c.nameSi : c.nameEn}
                      {c.variantLabelEn && (
                        <span className="ml-2 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/45">
                          {si ? c.variantLabelSi : c.variantLabelEn}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-base font-black text-[#C8F169]">
                      {c.household.qty} {si ? c.household.unitSi : c.household.unitEn}
                      <span className="ml-2 text-xs font-semibold text-white/40">≈ {c.grams} g · {c.kcal} kcal · {c.macros.protein} g {L('protein', 'ප්‍රෝටීන්')}</span>
                    </div>
                    <div className="mt-1 text-[11px] leading-relaxed text-white/40">{L(c.reason, c.reasonSi)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {(result.warnings.length > 0 || result.assumptions.length > 0) && (
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-[11px] leading-relaxed text-white/45">
              {result.warnings.length > 0 && (
                <div className="mb-2">
                  <span className="font-bold text-amber-300/80">{L('Notes', 'සටහන්')}:</span>
                  <ul className="list-disc space-y-0.5 pl-4">{result.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
                </div>
              )}
              {result.assumptions.length > 0 && (
                <div>
                  <span className="font-bold text-white/50"><Info className="mr-1 inline h-3 w-3" />{L('Assumptions', 'උපකල්පන')}:</span>
                  <ul className="list-disc space-y-0.5 pl-4">{result.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>
                </div>
              )}
              <div className="mt-2 text-white/30">
                {L('General wellness guidance — not medical advice.', 'සාමාන්‍ය සෞඛ්‍ය උපදෙස් පමණි — වෛද්‍ය උපදෙස් නොවේ.')}
              </div>
            </div>
          )}

          {/* actions */}
          <div className="god-panel space-y-3 rounded-2xl p-4">
            <div className="flex gap-2">
              <input
                value={saveName} onChange={(e) => setSaveName(e.target.value)}
                placeholder={L('Name this plate (optional)', 'පිටට නමක් දෙන්න (ඉබේ)')}
                className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-base text-white/85 placeholder:text-white/30 focus:border-[#C8F169]/50 focus:outline-none"
              />
              <Button onClick={savePlate} disabled={busy} variant="outline"
                className="god-touch border-white/15 font-bold text-white/80">
                <Save className="mr-1.5 h-4 w-4" />{L('Save', 'සුරකින්න')}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5">
                <select
                  value={replaceDay} onChange={(e) => setReplaceDay(Number(e.target.value))}
                  className="god-touch min-h-[44px] rounded-md bg-transparent px-2 text-xs font-bold text-white/75 focus:outline-none"
                >
                  {plan.days.map((d) => (
                    <option key={d.day} value={d.day} className="bg-[#0C2115]">
                      {L(`Day ${d.day}`, `දින ${d.day}`)}
                    </option>
                  ))}
                </select>
              </div>
              <Button onClick={replaceMeal} disabled={busy}
                className="god-touch flex-1 bg-[#C8F169] font-bold text-black hover:bg-[#A9D94A]">
                <ArrowLeftRight className="mr-1.5 h-4 w-4" />
                {L(`Replace ${slot}`, `${SLOTS.find((s) => s.id === slot)?.si} මාරු කරන්න`)}
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Button onClick={logEaten} disabled={busy} variant="outline"
                className="god-touch flex-1 border-white/15 font-bold text-white/80">
                <Clock3 className="mr-1.5 h-4 w-4" />{L('Log as eaten today', 'අද කෑ ලෙස සටහන් කරන්න')}
              </Button>
            <Button onClick={undoLast} disabled={busy} variant="outline"
                className="god-touch w-full border-white/15 text-white/60">
                <Undo2 className="mr-1.5 h-4 w-4" />{L('Undo last meal change', 'අවසාන කෑම වෙනස අහෝසි කරන්න')}
              </Button>
            </div>
            <p className="text-[10px] leading-relaxed text-white/30">
              {L(
                '“Replace” swaps the PLANNED meal and re-audits the week. “Log as eaten” records what you actually ate — plans and logs are kept separate.',
                '“මාරු කරන්න” සැලසුම් කළ කෑම මාරු කර සතිය නැවත විභාග කරයි. “කෑ ලෙස සටහන්” ඔබ ඇත්තටම කෑ දේ වාර්තා කරයි — සැලසුම සහ සටහන වෙන් වෙන්ව තබයි.',
              )}
            </p>
          </div>
        </motion.div>
      )}

      {/* saved plates */}
      {saves.length > 0 && (
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
            {L('Saved plates', 'සුරැකි පිට්')}
          </div>
          <div className="flex flex-wrap gap-2">
            {saves.map((sv) => (
              <button key={sv.id}
                onClick={() => {
                  setSelected(sv.components.map((c: Selected) => ({ ...c, locked: false })));
                  setSlot(SLOTS.some((s) => s.id === sv.slot) ? sv.slot : 'lunch');
                  setResult(null);
                  toast(L('Loaded — recalculate for today\'s targets.', 'ලෑඩ් වුණා — අද ඉලක්ක සඳහා නැවත ගණනය කරන්න.'));
                }}
                className="god-touch rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white/65">
                <Plus className="mr-1 inline h-3 w-3" />{sv.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
