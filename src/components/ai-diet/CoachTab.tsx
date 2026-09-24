'use client';

// ═══════════════════════════════════════════════════════════════
// COACH TAB — "guide them, motivate them" experience.
// Daily brief · streak flame · today's moves · check-in ·
// water tracker · AI Photo Log. Deterministic + timezone-safe.
// ═══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Flame, Droplets, Camera, CheckCircle2, Circle, Quote, Sparkles,
  Zap, RefreshCcw, TrendingUp, X, Loader2, Check, Sun,
} from 'lucide-react';
import GoalProgress from './GoalProgress';
import type { CoachBrief } from '@/lib/coach';
import { buildCoachBrief, todayLocal } from '@/lib/coach';
import type { PlanResult, WeatherSnapshot } from '@/lib/types';
import type { ProfileSummary } from '@/lib/store';

interface Props {
  profile: ProfileSummary;
  plan: PlanResult;
  weather: WeatherSnapshot | null;
}

interface CheckinState {
  streak: number;
  longest: number;
  checkedInToday: boolean;
  history: { date: string; checked: boolean }[];
  recent: { date: string; energy: number; mood: string; weightKg: number | null }[];
}

interface PhotoLogItem {
  id: string;
  image: string;
  aiSummary: string | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  verdict: string | null;
  createdAt: string;
}

const ENERGY_EMOJI = ['😞', '😕', '😐', '🙂', '⚡'];
const ENERGY_LABEL = ['Running on empty', 'Low', 'Steady', 'Good', 'Charged'];
const MOODS = [
  { id: 'great', label: 'Great', emoji: '😄' },
  { id: 'good', label: 'Good', emoji: '🙂' },
  { id: 'okay', label: 'Okay', emoji: '😐' },
  { id: 'low', label: 'Low', emoji: '😔' },
];

export default function CoachTab({ profile, plan, weather }: Props) {
  const [brief, setBrief] = useState<CoachBrief | null>(null);
  const [checkin, setCheckin] = useState<CheckinState | null>(null);
  const [moves, setMoves] = useState<Record<string, boolean>>({});
  const [glasses, setGlasses] = useState(0);
  const [celebrate, setCelebrate] = useState(0); // increment → burst
  const today = useMemo(() => todayLocal(), []);

  // check-in form
  const [energy, setEnergy] = useState(3);
  const [mood, setMood] = useState('good');
  const [weight, setWeight] = useState('');
  const [savingCheckin, setSavingCheckin] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState<string | null>(null);

  // photo log
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoErr, setPhotoErr] = useState<string | null>(null);
  const [latestPhoto, setLatestPhoto] = useState<PhotoLogItem | null>(null);
  const [recentPhotos, setRecentPhotos] = useState<PhotoLogItem[]>([]);

  const waterGoal = Math.max(4, Math.ceil(profile.waterTarget / 0.25)); // 250ml glasses

  // ── load everything (client-only to avoid SSR date/timezone mismatch) ──
  useEffect(() => {
    // deferred one frame — sync setState in an effect cascades renders
    const t = setTimeout(() => {
      setBrief(buildBrief(profile, plan, weather, checkin?.streak ?? 0));
      const mvKey = `coach-moves-${today}`;
      const wKey = `coach-water-${today}`;
      try {
        setMoves(JSON.parse(localStorage.getItem(mvKey) ?? '{}'));
        setGlasses(Math.min(waterGoal, Number(localStorage.getItem(wKey) ?? 0)));
      } catch { /* fresh day */ }
    }, 0);
    return () => clearTimeout(t);
  }, [profile, plan, weather, today, waterGoal]);

  const loadCheckin = useCallback(async () => {
    try {
      const r = await fetch(`/api/checkin?profileId=${profile.id}&date=${today}`);
      if (r.ok) {
        const j = await r.json();
        setCheckin({ streak: j.streak, longest: j.longest, checkedInToday: j.checkedInToday, history: j.history, recent: j.recent });
        if (j.checkedInToday) setCheckinMsg('Checked in for today — see you tomorrow for the next stamp.');
      }
    } catch { /* coach still works offline */ }
  }, [profile.id, today]);

  useEffect(() => {
    const t = setTimeout(() => { loadCheckin(); }, 0);
    return () => clearTimeout(t);
  }, [loadCheckin]);

  // rebuild the brief once the real streak lands (headline reflects it)
  useEffect(() => {
    if (!checkin) return;
    const t = setTimeout(() => setBrief(buildBrief(profile, plan, weather, checkin.streak)), 0);
    return () => clearTimeout(t);
  }, [checkin?.streak]);

  const loadPhotos = useCallback(async () => {
    try {
      const r = await fetch(`/api/photolog?profileId=${profile.id}`);
      if (r.ok) {
        const j = await r.json();
        setRecentPhotos(j.logs ?? []);
        if (j.logs?.length) setLatestPhoto(j.logs[0]);
      }
    } catch { /* non-critical */ }
  }, [profile.id]);

  useEffect(() => {
    const t = setTimeout(() => { loadPhotos(); }, 0);
    return () => clearTimeout(t);
  }, [loadPhotos]);

  // ── moves toggle ──
  const toggleMove = (id: string) => {
    const next = { ...moves, [id]: !moves[id] };
    setMoves(next);
    try { localStorage.setItem(`coach-moves-${today}`, JSON.stringify(next)); } catch { /* private mode */ }
    const allDone = next.protein && next.water && (next.signal || next.movement);
    const wasDone = moves.protein && moves.water && (moves.signal || moves.movement);
    if (allDone && !wasDone) setCelebrate((c) => c + 1);
  };

  // ── water ──
  const setWater = (n: number) => {
    const v = Math.max(0, Math.min(waterGoal, n));
    setGlasses(v);
    try { localStorage.setItem(`coach-water-${today}`, String(v)); } catch { /* private mode */ }
    if (v >= waterGoal && glasses < waterGoal) setCelebrate((c) => c + 1);
  };

  // ── check-in submit ──
  const submitCheckin = async () => {
    setSavingCheckin(true);
    setCheckinMsg(null);
    try {
      const r = await fetch('/api/checkin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: profile.id, energy, mood, date: today,
          weightKg: weight ? Number(weight) : undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? 'failed');
      setCheckinMsg(j.message);
      setCelebrate((c) => c + 1);
      loadCheckin();
    } catch {
      setCheckinMsg('Could not save right now — your streak is safe, try again in a moment.');
    } finally {
      setSavingCheckin(false);
    }
  };

  // ── photo upload → downscale → POST ──
  const onPickPhoto = (file: File) => {
    setPhotoErr(null);
    setPhotoBusy(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        // downscale to max 640px, JPEG q0.72 → ~50-90KB
        const scale = Math.min(1, 640 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) { setPhotoBusy(false); setPhotoErr('Could not process image'); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        try {
          const r = await fetch('/api/photolog', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: profile.id, image: dataUrl }),
          });
          const j = await r.json();
          if (!r.ok) throw new Error(j.error ?? 'failed');
          setLatestPhoto(j.log);
          setRecentPhotos((p) => [j.log, ...p].slice(0, 8));
          if (j.analyzed) setCelebrate((c) => c + 1);
          else setPhotoErr('Logged! The AI analyst is busy — try again in a minute for the estimate.');
        } catch {
          setPhotoErr('Upload failed — check your connection and try again.');
        } finally {
          setPhotoBusy(false);
        }
      };
      img.onerror = () => { setPhotoBusy(false); setPhotoErr('Could not read that image'); };
      img.src = String(reader.result);
    };
    reader.onerror = () => { setPhotoBusy(false); setPhotoErr('Could not read that file'); };
    reader.readAsDataURL(file);
  };

  const allMovesDone = !!(moves.protein && moves.water && (moves.signal || moves.movement));

  return (
    <div className="space-y-4 relative">
      {/* gold celebration burst */}
      <CelebrationBurst trigger={celebrate} />

      {/* ── DAILY BRIEF — the coach opens the day ── */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="god-panel god-panel-gold rounded-3xl p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            <StreakFlame streak={checkin?.streak ?? 0} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[0.22em] text-[#C8F169]/80 font-bold">
              {brief?.greeting ?? 'Your daily brief'}
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold leading-snug mt-1.5">
              {brief?.headline ?? 'Loading your brief…'}
            </h3>
            <p className="text-white/50 text-sm mt-1.5 leading-relaxed">{brief?.subline}</p>
            {brief?.milestone && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-3 py-1 text-[11px] font-bold text-[#C8F169]">
                <Sparkles className="h-3 w-3" /> MILESTONE
              </div>
            )}
          </div>
        </div>
        {brief && (
          <div className="mt-5 flex gap-2.5 rounded-2xl border border-[#8FE8B0]/15 bg-[#8FE8B0]/[0.04] p-4">
            <Quote className="h-4 w-4 text-[#8FE8B0] shrink-0 mt-0.5" />
            <p className="text-sm text-white/60 italic leading-relaxed">
              {brief.quote} <span className="text-white/40 not-italic">— {brief.closer}</span>
            </p>
          </div>
        )}
      </motion.div>

      {/* ── HEAT PROTOCOL (El Niño / heat-wave days) ── */}
      {weather && weather.temperature >= 31 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-red-400/25 bg-red-400/[0.06] p-5 flex gap-3.5 items-start">
          <Sun className="h-5 w-5 text-red-300 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm text-red-200">Heat day — {Math.round(weather.temperature)}°C in {profile.city}</div>
            <p className="text-white/55 text-sm mt-1 leading-relaxed">
              El Niño conditions: your water goal is already raised for today. Sip steadily (don&apos;t chug), add
              electrolytes — king coconut or lime with a pinch of salt — keep the midday meal light, and move your
              workout before 9 am or after 5 pm.
            </p>
          </div>
        </motion.div>
      )}

      {/* ── GOAL PROGRESS (realistic pace) ── */}
      <GoalProgress profile={profile} plan={plan} recent={checkin?.recent ?? []} />

      {/* ── TODAY'S MOVES + WATER ── */}
      <div className="grid lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className={`god-panel rounded-3xl p-6 ${allMovesDone ? 'border-[#C8F169]/40' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold flex items-center gap-2"><Zap className="h-4 w-4 text-[#C8F169]" /> Today&apos;s 3 moves</h4>
            {allMovesDone && (
              <span className="rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#C8F169]">
                DAY COMPLETE
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {(brief?.moves ?? []).map((m) => {
              const done = !!moves[m.id];
              return (
                <button key={m.id} onClick={() => toggleMove(m.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${done
                    ? 'border-[#C8F169]/50 bg-[#C8F169]/[0.07]'
                    : 'border-white/10 bg-white/[0.03] hover:border-[#C8F169]/30'}`}>
                  <div className="flex items-start gap-3">
                    {done
                      ? <CheckCircle2 className="h-5 w-5 text-[#C8F169] shrink-0 mt-0.5" />
                      : <Circle className="h-5 w-5 text-white/25 shrink-0 mt-0.5" />}
                    <div className="min-w-0">
                      <div className={`text-sm font-semibold ${done ? 'text-[#C8F169]' : 'text-white/85'}`}>{m.label}</div>
                      <div className="text-xs text-white/40 mt-0.5 leading-relaxed">{m.detail}</div>
                    </div>
                  </div>
                </button>
              );
            })}
            {!brief && [0, 1, 2].map((i) => (
              <div key={i} className="h-[68px] rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="god-panel rounded-3xl p-6 flex flex-col">
          <h4 className="font-semibold flex items-center gap-2 mb-1">
            <Droplets className="h-4 w-4 text-[#8FE8B0]" /> Hydration tracker
          </h4>
          <p className="text-xs text-white/35 mb-4">{profile.waterTarget}L target · {waterGoal} glasses · tap as you drink</p>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
            {Array.from({ length: waterGoal }, (_, i) => (
              <motion.button key={i} onClick={() => setWater(i + 1 === glasses ? i : i + 1)}
                whileTap={{ scale: 0.85 }}
                aria-label={`Glass ${i + 1} of ${waterGoal}`}
                className={`aspect-square rounded-xl flex items-center justify-center border transition-all ${
                  i < glasses
                    ? 'border-[#8FE8B0]/60 bg-gradient-to-b from-[#8FE8B0]/25 to-[#8FE8B0]/5 shadow-[0_0_16px_rgba(143,232,176,0.25)]'
                    : 'border-white/10 bg-white/[0.03] hover:border-[#8FE8B0]/30'
                }`}>
                <Droplets className={`h-4 w-4 ${i < glasses ? 'text-[#C9F5DB]' : 'text-white/20'}`} />
              </motion.button>
            ))}
          </div>
          <div className="mt-auto pt-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-white/45">{(glasses * 0.25).toFixed(2)}L of {profile.waterTarget}L</span>
              <span className={glasses >= waterGoal ? 'text-[#8FE8B0] font-bold' : 'text-white/35'}>
                {glasses >= waterGoal ? 'Goal hit — beautifully done' : `${Math.round((glasses / waterGoal) * 100)}%`}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/8 overflow-hidden">
              <motion.div animate={{ width: `${Math.min(100, (glasses / waterGoal) * 100)}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-[#0891b2] to-[#8FE8B0]" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── DAILY CHECK-IN ── */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="god-panel rounded-3xl p-6 sm:p-7">
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-semibold flex items-center gap-2"><RefreshCcw className="h-4 w-4 text-[#C8F169]" /> Daily check-in</h4>
          {checkin && checkin.checkedInToday && (
            <span className="rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/8 px-2.5 py-0.5 text-[10px] font-bold text-[#C9F5DB]">
              LOGGED TODAY
            </span>
          )}
        </div>
        <p className="text-xs text-white/35 mb-5">
          15 seconds. Your check-ins re-architect the plan at the next monthly review and keep the streak alive.
        </p>

        <div className="grid sm:grid-cols-2 gap-6">
          {/* energy */}
          <div>
            <div className="text-xs uppercase tracking-widest font-bold text-white/40 mb-2.5">Energy right now</div>
            <div className="flex gap-2">
              {ENERGY_EMOJI.map((e, i) => (
                <button key={i} onClick={() => setEnergy(i + 1)} aria-label={`${ENERGY_LABEL[i]} (${i + 1}/5)`}
                  className={`flex-1 aspect-square max-w-[56px] rounded-2xl border text-xl flex flex-col items-center justify-center transition-all ${
                    energy === i + 1
                      ? 'border-[#C8F169]/70 bg-[#C8F169]/12 shadow-[0_0_18px_rgba(169,217,74,0.3)] scale-105'
                      : 'border-white/10 bg-white/[0.03] hover:border-[#C8F169]/30 opacity-70 hover:opacity-100'
                  }`}>
                  {e}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-white/40 mt-2">{ENERGY_LABEL[energy - 1]} · {energy}/5</div>
          </div>
          {/* mood + weight */}
          <div>
            <div className="text-xs uppercase tracking-widest font-bold text-white/40 mb-2.5">Mood today</div>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {MOODS.map((m) => (
                <button key={m.id} onClick={() => setMood(m.id)}
                  className={`rounded-xl border py-2 flex flex-col items-center gap-0.5 transition-all ${
                    mood === m.id
                      ? 'border-[#8FE8B0]/60 bg-[#8FE8B0]/10 shadow-[0_0_14px_rgba(143,232,176,0.2)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-[#8FE8B0]/30'
                  }`}>
                  <span className="text-base">{m.emoji}</span>
                  <span className="text-[10px] text-white/55">{m.label}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input type="number" step="0.1" min="20" max="400" inputMode="decimal"
                value={weight} onChange={(e) => setWeight(e.target.value)}
                placeholder={`Weight (kg)${profile.weightKg ? ` · last ${profile.weightKg}` : ''}`}
                className="god-input rounded-xl px-3 py-2.5 text-base w-full outline-none" />
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Button onClick={submitCheckin} disabled={savingCheckin} className="god-btn-gold rounded-xl h-11 px-7 font-bold">
            {savingCheckin ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {checkin?.checkedInToday ? 'Update today\'s check-in' : 'Log my check-in'}
          </Button>
          <AnimatePresence>
            {checkinMsg && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-sm text-[#C8F169]/90 leading-snug">{checkinMsg}</motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* 14-day consistency strip */}
        {checkin && (
          <div className="mt-6 pt-5 border-t border-white/5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs text-white/40 uppercase tracking-widest font-bold">Last 14 days</span>
              <span className="text-xs text-white/45">Current <b className="text-[#C8F169]">{checkin.streak}</b> · Best <b className="text-white/70">{checkin.longest}</b></span>
            </div>
            <div className="flex gap-1.5">
              {checkin.history.map((h, i) => (
                <motion.div key={h.date} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.02 }}
                  title={h.date}
                  className={`h-6 flex-1 rounded-md ${h.checked
                    ? 'bg-gradient-to-t from-[#7CB23D] to-[#C8F169] shadow-[0_0_10px_rgba(169,217,74,0.35)]'
                    : 'bg-white/8'}`} />
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* ── AI PHOTO LOG ── */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="god-panel rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
          <h4 className="font-semibold flex items-center gap-2"><Camera className="h-4 w-4 text-[#8FE8B0]" /> Photo Log — snap your plate</h4>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-white/50">AI VISION</span>
        </div>
        <p className="text-xs text-white/35 mb-5">
          Photograph any meal — the AI vision layer estimates the plate and the coach tells you how it fits today.
        </p>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* upload zone */}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={photoBusy}
            className="relative rounded-2xl border-2 border-dashed border-white/15 hover:border-[#8FE8B0]/40 bg-white/[0.02] hover:bg-[#8FE8B0]/[0.03] transition-all min-h-[180px] flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden">
            {latestPhoto && !photoBusy ? (
              <>
                <img src={latestPhoto.image} alt="Last logged meal" className="absolute inset-0 w-full h-full object-cover opacity-45" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <Camera className="h-6 w-6 text-[#C9F5DB]" />
                  <span className="text-xs font-semibold text-white/85">Snap another plate</span>
                </div>
              </>
            ) : photoBusy ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin text-[#8FE8B0]" />
                <span className="text-xs text-white/60">The AI analyst is reading your plate…</span>
              </>
            ) : (
              <>
                <Camera className="h-7 w-7 text-[#C9F5DB]" />
                <span className="text-xs font-semibold text-white/70">Tap to snap or upload a meal</span>
                <span className="text-[10px] text-white/35">JPG/PNG · stays private on your profile</span>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onPickPhoto(f); e.target.value = ''; }} />
          </button>

          {/* analysis card */}
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 min-h-[180px] flex flex-col">
            {photoBusy ? (
              <div className="m-auto text-center text-white/40 text-xs">
                <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.4, repeat: Infinity }}
                  className="space-y-1.5">
                  <div>Scanning plate…</div>
                  <div>Estimating portions &amp; macros…</div>
                  <div>Consulting your targets…</div>
                </motion.div>
              </div>
            ) : latestPhoto?.aiSummary ? (
              <>
                <div className="text-[10px] uppercase tracking-widest font-bold text-[#8FE8B0] mb-1.5">AI analyst</div>
                <p className="text-sm text-white/75 leading-relaxed">{latestPhoto.aiSummary}</p>
                {latestPhoto.calories != null && (
                  <div className="grid grid-cols-4 gap-1.5 mt-3 text-center">
                    {[[latestPhoto.calories, 'kcal'], [`~${Math.round(latestPhoto.protein ?? 0)}g`, 'protein'], [`~${Math.round(latestPhoto.carbs ?? 0)}g`, 'carbs'], [`~${Math.round(latestPhoto.fat ?? 0)}g`, 'fat']].map(([v, l]) => (
                      <div key={l as string} className="rounded-lg bg-white/5 border border-white/10 py-1.5">
                        <div className="text-xs font-bold text-[#C8F169]">{v}</div>
                        <div className="text-[9px] text-white/35 uppercase">{l}</div>
                      </div>
                    ))}
                  </div>
                )}
                {latestPhoto.verdict && (
                  <p className="mt-auto pt-3 text-xs text-[#C8F169]/90 leading-relaxed flex gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {latestPhoto.verdict}
                  </p>
                )}
              </>
            ) : (
              <div className="m-auto text-center text-white/35 text-xs max-w-[220px]">
                Your analysis appears here — what the AI sees, the estimated macros, and how the plate fits your day.
              </div>
            )}
          </div>
        </div>
        {photoErr && <p className="mt-3 text-xs text-amber-300/80">{photoErr}</p>}

        {recentPhotos.length > 1 && (
          <div className="mt-4">
            <div className="text-[10px] uppercase tracking-widest font-bold text-white/35 mb-2">Recent logs</div>
            <div className="flex gap-2 overflow-x-auto god-scrollbar pb-1">
              {recentPhotos.slice(1, 8).map((p) => (
                <div key={p.id} className="shrink-0 w-14 h-14 rounded-xl overflow-hidden border border-white/10 relative group">
                  <img src={p.image} alt="Logged meal" className="w-full h-full object-cover" />
                  {p.calories != null && (
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 text-[8px] text-center text-[#C8F169] font-bold py-0.5">
                      {p.calories} kcal
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* ── MOMENTUM CARD ── */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="grid sm:grid-cols-3 gap-4">
        <MomentumTile icon={<Flame className="h-4 w-4" />} label="Current streak" value={`${checkin?.streak ?? 0} day${(checkin?.streak ?? 0) === 1 ? '' : 's'}`} note="Check in daily to grow it" gold />
        <MomentumTile icon={<TrendingUp className="h-4 w-4" />} label="Personal best" value={`${checkin?.longest ?? 0} days`} note="Your record to beat" />
        <MomentumTile icon={<Camera className="h-4 w-4" />} label="Plates logged" value={String(recentPhotos.length)} note="Every photo sharpens the loop" />
      </motion.div>

      <p className="text-center text-[10px] text-white/25 leading-relaxed max-w-lg mx-auto">
        Coach guidance is AI-generated wellness information, not medical advice. Photo estimates are approximations.
        Weight entries are optional and stored privately on your profile.
      </p>
    </div>
  );
}

/* ── pieces ── */

function buildBrief(profile: ProfileSummary, plan: PlanResult, weather: WeatherSnapshot | null, streak: number): CoachBrief {
  return buildCoachBrief({
    firstNameHint: (profile as { fullName?: string | null }).fullName ?? null,
    goal: profile.goal,
    targetCalories: profile.targetCalories,
    waterTarget: profile.waterTarget,
    weather,
    strategy: plan.strategy ?? null,
    streak: { current: streak, longest: streak },
    checkedInToday: streak > 0,
    dayOfPlan: 1,
  });
}

function StreakFlame({ streak }: { streak: number }) {
  const lit = streak > 0;
  return (
    <div className="relative">
      <motion.div
        animate={lit ? { scale: [1, 1.06, 1] } : {}}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className={`h-16 w-16 rounded-2xl flex flex-col items-center justify-center border ${
          lit
            ? 'border-[#C8F169]/60 bg-gradient-to-b from-[#C8F169]/20 to-transparent shadow-[0_0_28px_rgba(169,217,74,0.4)]'
            : 'border-white/10 bg-white/[0.03]'
        }`}>
        <Flame className={`h-6 w-6 ${lit ? 'text-[#C8F169] god-float' : 'text-white/20'}`} />
        <span className={`font-display font-black text-lg leading-none mt-0.5 ${lit ? 'text-[#C8F169]' : 'text-white/30'}`}>
          {streak}
        </span>
      </motion.div>
      <div className="text-center text-[9px] uppercase tracking-widest text-white/35 mt-1 font-bold">streak</div>
    </div>
  );
}

function MomentumTile({ icon, label, value, note, gold }: { icon: React.ReactNode; label: string; value: string; note: string; gold?: boolean }) {
  return (
    <div className={`god-panel rounded-3xl p-5 ${gold ? 'border-[#C8F169]/25' : ''}`}>
      <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold mb-1.5 ${gold ? 'text-[#C8F169]' : 'text-[#C9F5DB]'}`}>
        {icon} {label}
      </div>
      <div className="font-display text-2xl font-black">{value}</div>
      <div className="text-[11px] text-white/35 mt-0.5">{note}</div>
    </div>
  );
}

/** Deterministic gold particle burst — remounts per trigger, zero internal state. */
function CelebrationBurst({ trigger }: { trigger: number }) {
  if (trigger === 0) return null;
  // deterministic positions (no Math.random → no hydration risk)
  const seeds = [12, 27, 43, 58, 74, 91, 108, 124, 141, 158, 176, 193, 209, 226, 243, 261, 278, 294, 311, 328, 346, 3, 20, 37];
  return (
    <div key={trigger} className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden>
      {seeds.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const dist = 90 + (i % 5) * 38;
        return (
          <motion.span key={i}
            initial={{ opacity: 1, x: '50vw', y: '38vh', scale: 1 }}
            animate={{ opacity: 0, x: `calc(50vw + ${Math.cos(rad) * dist}px)`, y: `calc(38vh + ${Math.sin(rad) * dist + 60}px)`, scale: 0.2 }}
            transition={{ duration: 1.4, ease: 'easeOut', delay: (i % 6) * 0.04 }}
            className={`absolute h-1.5 w-1.5 rounded-full ${i % 3 === 0 ? 'bg-[#8FE8B0]' : 'bg-[#C8F169]'}`} />
        );
      })}
    </div>
  );
}
