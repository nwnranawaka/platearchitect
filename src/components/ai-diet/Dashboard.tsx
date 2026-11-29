'use client';

// ═══════════════════════════════════════════════════════════════
// DASHBOARD — paid experience (God Mode UI)
// 1) 7-day swipable meal plan  2) macro tracker
// 3) weather-based suggestions  4) local recipe instructions
// ═══════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  ChevronLeft, ChevronRight, CloudSun, Droplets, Flame, UtensilsCrossed,
  BookOpen, Check, Sparkles, Star, LogOut, Trophy, Gauge, BadgeCheck, Footprints,
  Activity, AlertTriangle, ArrowUpRight, MinusCircle, Clock3, ShieldAlert,
  RefreshCw, Heart, X, MessageCircle, Send, ChefHat, Users,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Meal, PlanResult, WeatherSnapshot } from '@/lib/types';
import type { ProfileSummary } from '@/lib/store';
import { useApp } from '@/lib/store';
import { foodImage, HERO_IMAGE } from '@/lib/food-images';
import { GOAL_LABEL, DIET_LABEL } from '@/lib/nasm';
import { COUNTRIES } from '@/lib/countries';
import CoachTab from './CoachTab';
import { Input } from '@/components/ui/input';
import SmartPlate from './SmartPlate';
import FamilyKitchen from './FamilyKitchen';
import AuditStatusBanner from './AuditStatusBanner';
import NotificationBell from './NotificationBell';
import ProfileEditor from './ProfileEditor';
import FounderBrand from './FounderBrand';

interface Props {
  profile: ProfileSummary;
  plan: PlanResult;
  weather: WeatherSnapshot | null;
  onSignOut: () => void;
  onPlanUpdate?: (p: PlanResult) => void;
  onProfileUpdate?: (p: Partial<ProfileSummary>) => void;
}

const SLOT_META: Record<string, { label: string; icon: string }> = {
  breakfast: { label: 'Breakfast', icon: '🌅' },
  lunch: { label: 'Lunch', icon: '☀️' },
  dinner: { label: 'Dinner', icon: '🌙' },
  snack: { label: 'Snack', icon: '🥤' },
};

// warm, human copy — no tech words (owner brief: this app is for everyone)
const GOAL_LINE: Record<string, string> = {
  fat_loss: 'Losing fat without losing the food you love',
  muscle_gain: 'Building muscle with food that actually fills you up',
  maintain: 'Staying strong, steady and full of energy',
  energy: 'Getting your energy back, meal by meal',
};
const hourGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const DASH_TABS = [
  ['coach', 'My Day', Activity],
  ['plan', 'My Meals', UtensilsCrossed],
  ['plate', 'Build Plate', ChefHat],
  ['signals', 'My Body', Sparkles],
  ['macros', 'My Numbers', Gauge],
  ['weather', "Today's Weather", CloudSun],
  ['recipes', 'Recipes', BookOpen],
] as const;

// Family Kitchen (V3 Phase 4) — appended ONLY when the server flag is on;
// a hidden feature never ships a dead button.
const FAMILY_TAB: [string, string, typeof Activity] = ['family', 'Family', Users];
type DashTab = (typeof DASH_TABS)[number] | typeof FAMILY_TAB;

export default function Dashboard({ profile, plan, weather, onSignOut, onPlanUpdate, onProfileUpdate }: Props) {
  const setProfile = useApp((s) => s.setProfile);
  const [emblaRef, embla] = useEmblaCarousel({ align: 'start', loop: false });
  const [selectedDay, setSelectedDay] = useState(0);
  const [familyOn, setFamilyOn] = useState(false);
  useEffect(() => {
    fetch(`/api/family?profileId=${profile.id}`)
      .then((r) => r.json())
      .then((j) => setFamilyOn(!!j.enabled))
      .catch(() => setFamilyOn(false));
  }, [profile.id]);
  const TABS: DashTab[] = familyOn ? [...DASH_TABS, FAMILY_TAB] : [...DASH_TABS];
  const firstName = profile.fullName?.split(' ')[0]?.trim() || 'there';
  const greeting = hourGreeting;
  const [recipeMeal, setRecipeMeal] = useState<Meal | null>(null);
  // meal swap — fetch compliant candidates, apply server-side, re-audited
  const [swapTarget, setSwapTarget] = useState<{ day: number; slot: string; meal: Meal } | null>(null);
  const [swapOptions, setSwapOptions] = useState<SwapOption[] | null>(null);
  const [swapBusy, setSwapBusy] = useState(false);
  const [swapError, setSwapError] = useState<string | null>(null);

  // ── support: user → admin message ──
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportMsg, setSupportMsg] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);

  // ── Stitch desktop rails: adherence + NEAT steps + hydration (V3 grid) ──
  const [streakInfo, setStreakInfo] = useState<{ streak: number; days: Set<string> }>({ streak: 0, days: new Set() });
  const today = new Date().toISOString().slice(0, 10);
  const waterGoal = Math.max(4, Math.ceil((profile.waterTarget || 2) / 0.25)); // 250ml glasses
  const [glasses, setGlasses] = useState(0);
  const [steps, setSteps] = useState(0);
  useEffect(() => {
    fetch(`/api/checkin?profileId=${profile.id}`)
      .then((r) => r.json())
      .then((j) => {
        const days = new Set<string>((j.recent ?? []).map((row: { date: string }) => row.date));
        setStreakInfo({ streak: j.streak ?? 0, days });
      })
      .catch(() => {});
    // deferred one frame — sync setState in an effect cascades renders
    const t = setTimeout(() => {
      try { setSteps(Number(localStorage.getItem(`coach-steps-${today}`) ?? 0)); } catch { /* private mode */ }
    }, 0);
  }, [profile.id, today]);
  const addGlass = () => {
    const v = Math.min(waterGoal, glasses + 1);
    setGlasses(v);
    try { localStorage.setItem(`coach-water-${today}`, String(v)); } catch { /* private mode */ }
  };
  const setStepsLogged = (v: number) => {
    const clamped = Math.max(0, Math.min(60000, v));
    setSteps(clamped);
    try { localStorage.setItem(`coach-steps-${today}`, String(clamped)); } catch { /* private mode */ }
  };
  // plan-vs-target week match (real plan totals, never a fake percentage)
  const weekKcal = plan.days.reduce((a, d) => a + d.totals.calories, 0);
  const weekProtein = plan.days.reduce((a, d) => a + d.totals.protein, 0);
  const kcalPct = Math.min(100, Math.round((weekKcal / Math.max(1, (profile.targetCalories || 2000) * 7)) * 100));
  const protPct = Math.min(100, Math.round((weekProtein / Math.max(1, (profile.proteinTarget || 100) * 7)) * 100));
  const sendSupport = async () => {
    if (supportBusy) return;
    setSupportBusy(true);
    try {
      const r = await fetch('/api/support', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: supportMsg,
          name: profile.fullName ?? undefined,
          email: profile.email ?? undefined,
        }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error ?? 'Could not send');
      setSupportOpen(false);
      setSupportMsg('');
      toast.success('Message sent — we usually reply within 24 hours.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not send — please try again.');
    } finally {
      setSupportBusy(false);
    }
  };

  const openSwap = (day: number, slot: string, meal: Meal) => {
    setSwapTarget({ day, slot, meal });
    setSwapOptions(null);
    setSwapError(null);
    setSwapBusy(false);
    fetch('/api/plan/swap-options', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId: profile.id, day, slot }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Could not load swaps'))))
      .then((j) => setSwapOptions(j.candidates ?? []))
      .catch((e) => setSwapError(e instanceof Error ? e.message : 'Could not load swaps'));
  };

  const applySwap = (recipeId: string) => {
    if (!swapTarget || swapBusy) return;
    setSwapBusy(true);
    setSwapError(null);
    fetch('/api/plan/swap', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId: profile.id, day: swapTarget.day, slot: swapTarget.slot, recipeId }),
    })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error ?? 'Swap could not be verified — try another');
        return j;
      })
      .then((j) => {
        if (j?.plan && onPlanUpdate) onPlanUpdate(j.plan as PlanResult);
        setSwapTarget(null);
        setSwapOptions(null);
      })
      .catch((e) => setSwapError(e instanceof Error ? e.message : 'Swap failed'))
      .finally(() => setSwapBusy(false));
  };

  const onSelect = useCallback(() => {
    if (!embla) return;
    setSelectedDay(embla.selectedScrollSnap());
  }, [embla]);

  const country = COUNTRIES.find((c) => c.name === profile.country);
  const todayPlan = plan.days[selectedDay];
  const t = {
    calories: profile.targetCalories, protein: profile.proteinTarget,
    carbs: profile.carbTarget, fat: profile.fatTarget, water: profile.waterTarget,
  };

  // weather-matched meals across the whole plan
  const weatherMeals = useMemo(() => {
    if (!weather) return [];
    const all = plan.days.flatMap((d) => d.meals);
    const wantFit = weather.band === 'hot' || weather.band === 'warm' ? 'cooling' : weather.band === 'cold' || weather.band === 'freezing' ? 'warming' : 'any';
    const scored = all
      .filter((m) => m.tempFit === wantFit || (wantFit !== 'any' && m.tags?.includes(wantFit)))
      .slice(0, 6);
    return scored.length ? scored : all.filter((m) => m.tempFit !== 'warming' && weather.band === 'hot').slice(0, 6);
  }, [plan, weather]);

  const pct = (v: number, target: number) => Math.min(120, Math.round((v / Math.max(1, target)) * 100));

  return (
    <div className="god-root min-h-[100dvh] flex flex-col">
      {/* ── header ── */}
      <header className="god-safe-top sticky top-0 z-30 border-b border-white/5 bg-black/45 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FounderBrand variant="dark" />
            <div className="min-w-0 hidden sm:block">
              <div className="text-[10px] text-white/35 truncate">
                {GOAL_LABEL[profile.goal] ?? profile.goal} · {DIET_LABEL[profile.diet] ?? profile.diet} · {country?.flag} {profile.city}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {weather && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-[#8FE8B0]/25 bg-[#8FE8B0]/8 px-3 py-1.5 text-xs text-[#C9F5DB]">
                <CloudSun className="h-3.5 w-3.5" /> {weather.temperature}°C · {weather.description}
              </div>
            )}
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#C8F169]/30 bg-[#C8F169]/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#C8F169]">
              <Star className="h-3 w-3 fill-[#C8F169]" /> FOUNDER
            </span>
            <NotificationBell profileId={profile.id} waterL={t.water} />
            <Button variant="ghost" size="icon" onClick={() => setSupportOpen(true)} aria-label="Message the team"
              title="Message the team"
              className="h-11 w-11 text-white/40 hover:text-white hover:bg-white/5">
              <MessageCircle className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onSignOut} aria-label="Start over"
              className="h-11 w-11 text-white/40 hover:text-white hover:bg-white/5">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* ── user → admin support dialog ── */}
      <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
        <DialogContent className="god-panel border-white/10 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-[#C8F169]" /> Message the Plate Architect team</DialogTitle>
            <DialogDescription>
              Questions about your plan, billing or anything else — we reply within 24 hours.
              {profile.email ? ` We'll reach you at ${profile.email}.` : ' Leave your email so we can reply.'}
            </DialogDescription>
          </DialogHeader>
          <textarea
            value={supportMsg}
            onChange={(e) => setSupportMsg(e.target.value)}
            rows={5} maxLength={2000} autoFocus
            placeholder="Type your message…"
            className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-base text-white/85 placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-[#C8F169]/40"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-white/30">{supportMsg.length}/2000</span>
            <Button onClick={sendSupport} disabled={supportBusy || supportMsg.trim().length < 5}
              className="god-btn-gold rounded-xl h-10 px-5 text-sm font-semibold">
              {supportBusy ? 'Sending…' : <>Send <Send className="ml-1.5 h-3.5 w-3.5" /></>}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-3 pb-2 sm:py-8">
        {/* ── Stitch desktop grid: left rail · center stage · right rail ── */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">

        {/* ══ LEFT RAIL (desktop) — profile · rings · adherence ══ */}
        <aside className="hidden lg:block lg:col-span-3 space-y-5 lg:sticky lg:top-20">
          <div className="god-panel rounded-3xl p-5 border border-white/10 bg-[#0B2416]/70 backdrop-blur-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="relative w-12 h-12 rounded-full border-2 border-[#C8F169] p-0.5 shrink-0">
                {profile.profilePic ? (
                            <img src={profile.profilePic} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <div className="w-full h-full rounded-full bg-stone-800 flex items-center justify-center font-bold text-sm text-[#C8F169]">
                    {firstName.charAt(0).toUpperCase()}
                  </div>
                )}
                <ProfileEditor profile={profile} onSaved={(p) => { setProfile({ ...profile, ...p }); onProfileUpdate?.(p); }} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white truncate">{greeting()}, {firstName} 👋</div>
                <div className="text-[11px] text-[#8FE8B0] font-mono truncate">{profile.city} · {GOAL_LABEL[profile.goal] ?? profile.goal}</div>
              </div>
            </div>
            <div className="py-4 flex flex-col items-center justify-center border-t border-b border-white/5">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#C8F169" strokeWidth="8" strokeDasharray="264" strokeDashoffset={264 - (264 * kcalPct) / 100} strokeLinecap="round" />
                  <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                  <circle cx="50" cy="50" r="30" fill="none" stroke="#8FE8B0" strokeWidth="6" strokeDasharray="188" strokeDashoffset={188 - (188 * protPct) / 100} strokeLinecap="round" />
                </svg>
                <div className="absolute flex flex-col items-center text-center">
                  <span className="font-bold text-2xl font-mono text-white">{kcalPct}%</span>
                  <span className="text-[9px] uppercase tracking-wider text-[#C8F169] font-bold">Plan match</span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-center gap-4 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-white/70"><span className="w-2 h-2 rounded-full bg-[#C8F169]" /> Calorie Floor</span>
                <span className="flex items-center gap-1.5 text-white/70"><span className="w-2 h-2 rounded-full bg-[#8FE8B0]" /> Protein Anchor</span>
              </div>
              <div className="mt-2 text-[10px] text-white/30">week 1 plan vs your targets — real totals</div>
            </div>
            <div className="pt-3 border-t border-white/5">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-white/45 font-semibold">7-day adherence</span>
                <span className="font-mono text-[#C8F169]">🔥 {streakInfo.streak}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                {Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(); d.setDate(d.getDate() - (6 - i));
                  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  const done = streakInfo.days.has(key);
                  return (
                    <div key={key} className="flex flex-col items-center gap-1">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${done ? 'bg-[#C8F169]/20 border border-[#C8F169]/50 text-[#C8F169]' : 'bg-white/5 border border-white/10 text-white/25'}`}>
                        {done ? '✓' : '·'}
                      </span>
                      <span className="text-[8px] text-white/25 uppercase">{['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* ══ CENTER STAGE ══ */}
        <div className="min-w-0 lg:col-span-6">
        {/* ── personalized greeting ── */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="god-panel god-panel-gold rounded-2xl p-4 sm:p-6 mb-3 sm:mb-4 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight">
                {greeting()}, <span className="god-text-gold">{firstName}</span> 👋
              </h1>
              <p className="text-white/55 text-sm mt-1.5 max-w-xl leading-relaxed">
                {GOAL_LINE[profile.goal] ?? 'Your plan'} — made from the food you know, {profile.city ? `right there in ${profile.city}` : 'in your country'}
                {weather ? `, and matched to today's ${weather.temperature}°C` : ''}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#C8F169]/30 bg-[#C8F169]/10 px-3 py-1.5 text-[11px] font-bold text-[#C8F169] flex items-center gap-1.5">
                <Star className="h-3 w-3 fill-[#C8F169]" /> MEMBER
              </span>
            </div>
          </div>
        </motion.div>

        {/* ── MEAL PLAN FIRST: the safety banner, coach note and targets
            strip live BELOW the tabs so the plan is the first content
            after the greeting (owner directive 2026-09-22) ── */}

        <Tabs defaultValue="plan" className="w-full">
          <TabsList className="hidden sm:flex bg-white/5 border border-white/10 rounded-2xl p-1 h-auto w-full justify-start overflow-x-auto god-scrollbar">
            {TABS.map(([v, label, Icon]) => (
              <TabsTrigger key={v} value={v}
                className="text-white/55 hover:text-white data-[state=active]:bg-gradient-to-b data-[state=active]:from-[#C8F169] data-[state=active]:to-[#A9D94A] data-[state=active]:text-black data-[state=active]:hover:text-black god-touch-min rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold gap-1.5 data-[state=active]:shadow-[0_0_20px_rgba(169,217,74,0.3)] whitespace-nowrap">
                <Icon className="h-4 w-4" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── mobile app-style bottom tab bar (meal plan first) ── */}
          <TabsList
            className="fixed inset-x-0 bottom-0 z-40 grid rounded-none border-t border-white/10 bg-[#07180F]/95 backdrop-blur-md sm:hidden"
            style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))`, paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            {TABS.map(([v, label, Icon]) => (
              <TabsTrigger key={v} value={v}
                className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-none px-1 py-2.5 text-[11px] font-bold leading-tight text-white/75 data-[state=active]:bg-[#C8F169]/15 data-[state=active]:text-[#C8F169] data-[state=active]:shadow-none border-t-2 border-transparent data-[state=active]:border-[#C8F169] [&>svg]:h-7 [&>svg]:w-7">
                <Icon className="h-7 w-7" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ═══ DAILY COACH TAB ═══ */}
          <TabsContent value="coach" className="mt-6">
            <CoachTab profile={profile} plan={plan} weather={weather} />
          </TabsContent>

          {/* ═══ MEAL PLAN TAB ═══ */}
          <TabsContent value="plan" className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold">7-Day Plan · <span className="god-text-gold">swipe</span></h2>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" onClick={() => embla?.scrollPrev()} disabled={selectedDay === 0}
                  className="god-btn-ghost rounded-full h-11 w-11" aria-label="Previous day"><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => embla?.scrollNext()} disabled={selectedDay === plan.days.length - 1}
                  className="god-btn-ghost rounded-full h-11 w-11" aria-label="Next day"><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>

            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex gap-4">
                {plan.days.map((d, di) => (
                  <div key={d.day} className="flex-[0_0_100%] min-w-0">
                    <div className="flex items-baseline justify-between mb-3">
                      <h3 className="font-semibold text-lg">{d.label}</h3>
                      <div className="text-xs text-white/40">
                        <span className="text-[#C8F169] font-bold">{d.totals.calories}</span> kcal ·
                        P {d.totals.protein}g · C {d.totals.carbs}g · F {d.totals.fat}g
                      </div>
                    </div>
                    <div className="space-y-3">
                      {d.meals.map((m, mi) => (
                        <MealCard key={m.id} meal={m} index={mi} onOpen={() => setRecipeMeal(m)}
                          onSwap={() => openSwap(d.day, m.slot, m)} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* day dots — 36px hit areas, small visual dots */}
            <div className="flex justify-center gap-0.5 mt-3">
              {plan.days.map((d, i) => (
                <button key={i} onClick={() => embla?.scrollTo(i)} aria-label={`Go to day ${i + 1}`}
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center">
                  <span className={`block h-1.5 rounded-full transition-all ${i === selectedDay ? 'w-7 bg-[#C8F169]' : 'w-1.5 bg-white/20 hover:bg-white/40'}`} />
                </button>
              ))}
            </div>
          </TabsContent>

          {/* ═══ VITAL SIGNALS REPORT TAB ═══ */}
          <TabsContent value="signals" className="mt-6">
            {plan.strategy && plan.strategy.signalsDetected.length > 0 ? (
              <div className="space-y-4">
                {/* coach summary */}
                <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-7 relative overflow-hidden">
                  <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="h-5 w-5 text-[#C8F169]" />
                    <h3 className="font-display text-lg font-bold">Vital Signals Report</h3>
                    <span className="ml-auto rounded-full border border-[#C8F169]/30 bg-[#C8F169]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#C8F169]">
                      {plan.strategy.signalsDetected.length} SIGNAL{plan.strategy.signalsDetected.length > 1 ? 'S' : ''} FUSED
                    </span>
                  </div>
                  <p className="text-white/60 text-sm leading-relaxed">{plan.strategy.coachSummary}</p>
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {plan.strategy.signalsDetected.map((s) => (
                      <span key={s} className="rounded-full border border-[#8FE8B0]/25 bg-[#8FE8B0]/8 px-3 py-1 text-[11px] text-[#C9F5DB]">{s}</span>
                    ))}
                  </div>
                </div>

                {/* thermal fusion */}
                {plan.strategy.thermalScore !== 0 && (
                  <div className="god-panel rounded-3xl p-5 sm:p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold flex items-center gap-2"><CloudSun className="h-4 w-4 text-[#8FE8B0]" /> Thermal architecture</h4>
                      <div className="flex items-center gap-1">
                        {[-3, -2, -1, 0, 1, 2, 3].map((n) => (
                          <span key={n} className={`h-2.5 w-6 rounded-sm ${plan.strategy!.thermalScore === n ? (n > 0 ? 'bg-[#8FE8B0]' : n < 0 ? 'bg-[#C8F169]' : 'bg-white/40') : 'bg-white/10'}`} />
                        ))}
                      </div>
                    </div>
                    <p className="text-white/50 text-sm">{plan.strategy.thermalNote}</p>
                    <div className="mt-2 text-[11px] text-white/35">Gold = warming direction · Cyan = cooling direction · fused from your body-heat signal + live weather</div>
                  </div>
                )}

                <div className="grid lg:grid-cols-2 gap-4">
                  {/* nutrient priorities */}
                  <div className="god-panel rounded-3xl p-5 sm:p-6">
                    <h4 className="font-semibold mb-1 flex items-center gap-2"><ArrowUpRight className="h-4 w-4 text-[#C8F169]" /> Nutrient priorities</h4>
                    <p className="text-xs text-white/35 mb-4">Food-first, built from your local markets — never pills first.</p>
                    <div className="space-y-3">
                      {plan.strategy.emphasize.map((e) => (
                        <div key={e.nutrient} className="rounded-2xl border border-[#C8F169]/15 bg-[#C8F169]/[0.04] p-4">
                          <div className="font-semibold text-sm text-[#C8F169]">{e.nutrient}</div>
                          <p className="text-white/55 text-xs leading-relaxed mt-1">{e.why}</p>
                          {e.foods.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {e.foods.map((f) => (
                                <span key={f} className="rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] text-white/55">{f}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      {plan.strategy.emphasize.length === 0 && <p className="text-white/35 text-sm">No special priorities — your baseline is already strong.</p>}
                    </div>
                  </div>

                  {/* timing + reduce */}
                  <div className="space-y-4">
                    <div className="god-panel rounded-3xl p-5 sm:p-6">
                      <h4 className="font-semibold mb-3 flex items-center gap-2"><Clock3 className="h-4 w-4 text-[#8FE8B0]" /> Timing architecture</h4>
                      <ul className="space-y-2">
                        {plan.strategy.mealTiming.map((t) => (
                          <li key={t} className="flex gap-2.5 text-sm text-white/55 leading-relaxed">
                            <Check className="h-4 w-4 text-[#8FE8B0] shrink-0 mt-0.5" /> {t}
                          </li>
                        ))}
                        {plan.strategy.mealTiming.length === 0 && <li className="text-white/35 text-sm">Your existing rhythm works — no special timing rules.</li>}
                      </ul>
                    </div>
                    {plan.strategy.reduce.length > 0 && (
                      <div className="god-panel rounded-3xl p-5 sm:p-6">
                        <h4 className="font-semibold mb-3 flex items-center gap-2"><MinusCircle className="h-4 w-4 text-red-400/80" /> Smart limits</h4>
                        <ul className="space-y-2.5">
                          {plan.strategy.reduce.map((r) => (
                            <li key={r.nutrient} className="text-sm leading-relaxed">
                              <span className="text-white/75 font-medium">{r.nutrient}</span>
                              <span className="text-white/45"> — {r.why}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* protocols */}
                {(['mood', 'gut', 'detox', 'recovery'] as const).map((k) =>
                  plan.strategy!.protocols[k].length > 0 ? (
                    <div key={k} className="god-panel rounded-3xl p-5 sm:p-6">
                      <h4 className="font-semibold mb-3 capitalize flex items-center gap-2">
                        {k === 'mood' ? <Sparkles className="h-4 w-4 text-[#8FE8B0]" /> :
                         k === 'gut' ? <UtensilsCrossed className="h-4 w-4 text-[#8FE8B0]" /> :
                         k === 'detox' ? <ShieldAlert className="h-4 w-4 text-[#8FE8B0]" /> :
                         <BadgeCheck className="h-4 w-4 text-[#8FE8B0]" />}
                        {k === 'detox' ? 'Clean-eating reset support' : k === 'gut' ? 'Gut comfort plan' : k === 'mood' ? 'Mood & mind care' : 'Recovery care'}
                      </h4>
                      <ul className="space-y-2">
                        {plan.strategy!.protocols[k].map((p) => (
                          <li key={p} className="flex gap-2.5 text-sm text-white/55 leading-relaxed">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#C8F169] shrink-0 mt-2" /> {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null,
                )}

                {/* target adjustments */}
                {plan.strategy.targetAdjust.length > 0 && (
                  <div className="god-panel rounded-3xl p-5 sm:p-6">
                    <h4 className="font-semibold mb-3 flex items-center gap-2"><Gauge className="h-4 w-4 text-[#C8F169]" /> Target adjustments applied</h4>
                    <ul className="space-y-2">
                      {plan.strategy.targetAdjust.map((ta, i) => (
                        <li key={i} className="flex gap-2.5 text-sm text-white/55 leading-relaxed">
                          <Check className="h-4 w-4 text-[#C8F169] shrink-0 mt-0.5" /> {ta.note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* red flags — medical safety */}
                {plan.strategy.redFlags.length > 0 && (
                  <div className="rounded-3xl border border-amber-400/25 bg-amber-400/[0.05] p-5 sm:p-6">
                    <h4 className="font-semibold mb-3 flex items-center gap-2 text-amber-300">
                      <AlertTriangle className="h-4 w-4" /> Partner with your doctor
                    </h4>
                    <ul className="space-y-2">
                      {plan.strategy.redFlags.map((r) => (
                        <li key={r} className="flex gap-2.5 text-sm text-amber-100/70 leading-relaxed">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shrink-0 mt-2" /> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-center text-[10px] text-white/25 leading-relaxed max-w-xl mx-auto">
                  Vital Signals are wellness indicators interpreted by AI from your self-reported answers. They inform
                  general nutrition guidance — they are not diagnoses and never replace lab work or a clinician.
                </p>
              </div>
            ) : (
              <div className="god-panel rounded-3xl p-10 text-center">
                <Activity className="h-8 w-8 text-white/20 mx-auto mb-3" />
                <div className="font-semibold mb-1.5">No Deep Scan signals on file</div>
                <p className="text-white/40 text-sm max-w-md mx-auto">
                  This profile was created before the Deep Health Scan. Your next monthly check-in will map your
                  energy, mood, thermal and recovery signals — and re-architect the plan around them.
                </p>
              </div>
            )}
          </TabsContent>

          {/* ═══ MACRO TRACKER TAB ═══ */}
          <TabsContent value="macros" className="mt-6">
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="god-panel rounded-3xl p-6">
                <h3 className="font-semibold mb-1">Today vs Target</h3>
                <p className="text-xs text-white/35 mb-5">{todayPlan?.label} — follow the plan and you land within ±5% of every target.</p>
                <div className="space-y-4">
                  {[
                    { label: 'Calories', v: todayPlan?.totals.calories ?? 0, target: t.calories, color: 'from-[#7CB23D] to-[#C8F169]', unit: 'kcal' },
                    { label: 'Protein', v: todayPlan?.totals.protein ?? 0, target: t.protein, color: 'from-[#0891b2] to-[#8FE8B0]', unit: 'g' },
                    { label: 'Carbs', v: todayPlan?.totals.carbs ?? 0, target: t.carbs, color: 'from-[#059669] to-[#34d399]', unit: 'g' },
                    { label: 'Fat', v: todayPlan?.totals.fat ?? 0, target: t.fat, color: 'from-[#b45309] to-[#fbbf24]', unit: 'g' },
                  ].map((r) => (
                    <div key={r.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-white/60 font-medium">{r.label}</span>
                        <span className="text-white/45 tabular-nums">{Math.round(r.v)} / {Math.round(r.target)} {r.unit}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/8 overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, pct(r.v, r.target))}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className={`h-full rounded-full bg-gradient-to-r ${r.color}`} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2 text-xs text-[#C9F5DB] bg-[#8FE8B0]/8 border border-[#8FE8B0]/25 rounded-xl px-3.5 py-2.5">
                  <Droplets className="h-4 w-4 shrink-0" /> Hydration goal: {t.water} L/day — add a glass with every meal.
                </div>
              </div>

              <div className="god-panel rounded-3xl p-6">
                <h3 className="font-semibold mb-1">Weekly energy curve</h3>
                <p className="text-xs text-white/35 mb-5">Planned intake vs your {Math.round(t.calories)} kcal target</p>
                <div className="flex items-end gap-2 h-44">
                  {plan.days.map((d) => {
                    const ratio = Math.min(1.15, d.totals.calories / Math.max(1, t.calories));
                    const hPx = Math.max(6, Math.round(ratio * 118));
                    const over = d.totals.calories > t.calories * 1.05;
                    const under = d.totals.calories < t.calories * 0.95;
                    return (
                      <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 group min-w-0">
                        <div className="w-full flex justify-center text-[10px] text-white/40 tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                          {d.totals.calories}
                        </div>
                        <motion.div initial={{ height: 0 }} animate={{ height: hPx }} transition={{ duration: 0.7, delay: d.day * 0.05 }}
                          className={`w-full max-w-[34px] rounded-t-lg bg-gradient-to-t ${over ? 'from-[#7f1d1d] to-[#f87171]' : under ? 'from-[#78350f] to-[#fbbf24]' : 'from-[#7CB23D] to-[#C8F169]'}`} />
                        <div className="text-[10px] text-white/35">D{d.day}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs text-white/40">
                  <Trophy className="h-4 w-4 text-[#C8F169]" />
                  Consistency beats perfection — stay within the gold band 5 of 7 days.
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ═══ WEATHER TAB ═══ */}
          <TabsContent value="weather" className="mt-6">
            {weather ? (
              <>
                <div className="god-panel rounded-3xl p-6 sm:p-8 mb-5 relative overflow-hidden">
                  <img src={HERO_IMAGE} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover opacity-10" />
                  <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="text-6xl god-float" aria-hidden>{weather.temperature >= 24 ? '☀️' : weather.temperature >= 15 ? '⛅' : '🌧️'}</div>
                    <div className="flex-1">
                      <div className="text-xs uppercase tracking-[0.2em] text-[#8FE8B0]/80 font-bold mb-1">{profile.city} · Live</div>
                      <div className="font-display text-3xl font-black">{weather.temperature}°C <span className="text-lg text-white/50 font-medium">{weather.description}</span></div>
                      <p className="text-white/50 text-sm mt-1.5 max-w-lg">
                        {weather.band === 'hot' || weather.band === 'warm'
                          ? 'Heat strategy: cooling, hydrating meals — raw vegetables, citrus, yogurt, smoothies. Heavy stews are off the menu today.'
                          : weather.band === 'cold' || weather.band === 'freezing'
                            ? 'Cold strategy: warming, thermogenic meals — slow-cooked stews, soups and spice-forward dishes that keep digestion happy.'
                            : 'Mild conditions: balanced seasonal meals with a mix of fresh and cooked preparations.'}
                      </p>
                    </div>
                  </div>
                </div>
                <h3 className="font-semibold text-lg mb-3">
                  Today&apos;s <span className="god-text-cyan">{weather.foodStrategy}</span> picks from your plan
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {weatherMeals.map((m) => (
                    <MealCard key={m.id} meal={m} index={0} compact onOpen={() => setRecipeMeal(m)} />
                  ))}
                  {weatherMeals.length === 0 && (
                    <div className="col-span-full text-center text-white/35 text-sm py-10">No weather-tagged meals — any day from your plan works today.</div>
                  )}
                </div>
              </>
            ) : (
              <div className="god-panel rounded-3xl p-10 text-center text-white/40">Weather data unavailable — your plan remains fully usable.</div>
            )}
          </TabsContent>

          {/* ═══ SMART PLATE TAB (V3 flagship) ═══ */}
          <TabsContent value="plate" className="mt-6">
            <SmartPlate profile={profile} plan={plan} onPlanUpdate={onPlanUpdate} />
          </TabsContent>

          {/* ═══ FAMILY KITCHEN TAB (flag-gated, Phase 4) ═══ */}
          <TabsContent value="family" className="mt-6">
            <FamilyKitchen profile={profile} />
          </TabsContent>

          {/* ═══ RECIPES TAB ═══ */}
          <TabsContent value="recipes" className="mt-6">
            <h3 className="font-semibold text-lg mb-1">Local recipe library</h3>
            <p className="text-xs text-white/35 mb-4">Every dish in your plan with chef steps — tap any meal to open full instructions.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {plan.days.flatMap((d) => d.meals).map((m, i) => (
                <button key={`${m.id}-${i}`} onClick={() => setRecipeMeal(m)}
                  className="god-option rounded-2xl p-4 text-left flex items-center gap-3">
                  <img src={foodImage(m.name, m.slot as 'breakfast').url} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{m.name}</div>
                    <div className="text-[11px] text-white/40">{m.prepMinutes} min · {m.calories} kcal · {m.protein}g P</div>
                  </div>
                  <BookOpen className="ml-auto h-4 w-4 text-white/25 shrink-0" />
                </button>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* ── below the plan: honest audit status (V3.1: three states — a plan
            with failed checks is never presented as fully verified; quality
            warnings are disclosed with a concrete next action) ── */}
        {plan.audit && <AuditStatusBanner audit={plan.audit} />}
        {plan.insight && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className="god-panel rounded-2xl p-4 sm:p-5 mt-4 flex gap-3 items-start">
            <Sparkles className="h-5 w-5 text-[#C8F169] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold mb-0.5">A note from your coach</div>
              <p className="text-white/55 text-sm leading-relaxed">{plan.insight}</p>
            </div>
          </motion.div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <StatTile icon={<Flame className="h-4 w-4" />} label="Daily calories" value={Math.round(t.calories)} unit="kcal" />
          <StatTile icon={<Gauge className="h-4 w-4" />} label="Protein" value={Math.round(t.protein)} unit="g" cyan />
          <StatTile icon={<Gauge className="h-4 w-4" />} label="Carbs / Fat" value={`${Math.round(t.carbs)} / ${Math.round(t.fat)}`} unit="g" cyan />
          <StatTile icon={<Droplets className="h-4 w-4" />} label="Water" value={t.water} unit="L" />
        </div>

        </div>

        {/* ══ RIGHT RAIL (desktop) — hydration · NEAT steps · weather · Dr. Architect ══ */}
        <aside className="hidden lg:block lg:col-span-3 space-y-5 lg:sticky lg:top-20">
          {/* hydration */}
          <div className="god-panel rounded-3xl p-5 border border-white/10 bg-[#0B2416]/70 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-sm flex items-center gap-1.5"><Droplets className="h-4 w-4 text-[#8FE8B0]" /> Hydration</h4>
              <span className="text-[10px] font-mono text-white/40">{glasses}/{waterGoal}</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {Array.from({ length: Math.min(waterGoal, 10) }, (_, i) => (
                <span key={i} className={`w-6 h-8 rounded-md border ${i < glasses ? 'bg-[#8FE8B0]/30 border-[#8FE8B0]/60' : 'bg-white/5 border-white/10'}`} />
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={addGlass}
              className="mt-3 w-full h-9 rounded-xl border-[#8FE8B0]/40 text-[#C9F5DB] hover:bg-[#8FE8B0]/10 god-touch">
              + 250 ml glass
            </Button>
          </div>

          {/* NEAT steps — honest manual log */}
          <div className="god-panel rounded-3xl p-5 border border-white/10 bg-[#0B2416]/70 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-semibold text-sm flex items-center gap-1.5"><Footprints className="h-4 w-4 text-[#C8F169]" /> NEAT steps</h4>
              <span className="text-[10px] font-mono text-white/40">manual log</span>
            </div>
            <div className="font-display text-2xl font-black font-mono text-white tabular-nums">{steps.toLocaleString('en-US')}</div>
            <div className="mt-2 h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7CB23D] to-[#C8F169]"
                style={{ width: `${Math.min(100, Math.round((steps / 8000) * 100))}%` }} />
            </div>
            <div className="mt-1 text-[9px] text-white/30">8,000-step daily target — NEAT is the fat loss you burn without a gym</div>
            <Input type="number" inputMode="numeric" min={0} max={60000} value={steps || ''}
              onChange={(e) => setStepsLogged(Number(e.target.value) || 0)}
              placeholder="Log today's steps"
              className="mt-3 bg-white/5 border-white/10 rounded-xl h-10 font-mono text-sm" />
          </div>

          {/* weather sync */}
          {weather && (
            <div className="god-panel rounded-3xl p-5 border border-white/10 bg-[#0B2416]/70 backdrop-blur-xl">
              <div className="flex items-center gap-2 mb-2">
                <CloudSun className="h-4 w-4 text-[#C8F169]" />
                <h4 className="font-semibold text-sm">Weather sync</h4>
                <span className="ml-auto font-mono text-sm font-bold text-[#C8F169]">{weather.temperature}°C</span>
              </div>
              <div className="text-xs text-white/50">{weather.description} · plan is {weather.foodStrategy}</div>
            </div>
          )}

          {/* Dr. Architect — deterministic clinical notes */}
          <div className="god-panel rounded-3xl p-5 border border-[#8FE8B0]/25 bg-[#0B2416]/70 backdrop-blur-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#8FE8B0]/40 to-transparent" />
            <div className="flex items-center gap-2 mb-3">
              <span className="h-8 w-8 rounded-full bg-[#8FE8B0]/15 border border-[#8FE8B0]/30 flex items-center justify-center text-[#C8F169] font-bold text-xs">Dr</span>
              <div>
                <div className="font-bold text-sm text-white">Dr. Architect</div>
                <div className="text-[9px] font-mono text-white/35 uppercase tracking-wider">clinical notes · deterministic</div>
              </div>
            </div>
            <div className="space-y-2">
              {(plan.strategy?.redFlags ?? []).slice(0, 2).map((r, i) => (
                <div key={i} className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-2.5 text-[11px] text-amber-200/80 leading-relaxed">⚕ {r}</div>
              ))}
              {(plan.strategy?.emphasize ?? []).slice(0, 2).map((e) => (
                <div key={e.nutrient} className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-[11px] text-white/60 leading-relaxed">
                  <b className="text-[#8FE8B0]">Prioritize {e.nutrient}:</b> {e.foods.slice(0, 3).join(', ')}
                </div>
              ))}
              {plan.strategy?.thermalNote && (
                <div className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-[11px] text-white/55 leading-relaxed">🌡 {plan.strategy.thermalNote}</div>
              )}
            </div>
            <div className="mt-3 text-[9px] text-white/25 leading-relaxed">
              Generated from your 29-gate audit + vital signals — guidance, not a live chat. Not medical advice.
            </div>
          </div>
        </aside>

        </div>

        {/* spacer so the fixed mobile tab bar never covers content */}
        <div className="h-24 sm:hidden" aria-hidden />

        {/* ── compliance footer ── */}
        <footer className="mt-10 text-center text-[10px] text-white/25 leading-relaxed max-w-xl mx-auto space-y-1.5">
          <p>
            Your plan is prepared by AI and double-checked by our safety system before it reaches you. It provides general
            nutrition information only — it is not medical advice, diagnosis or treatment. Consult a qualified
            healthcare professional before changing your diet.{' '}
            <a href="/disclaimer" className="underline underline-offset-2 hover:text-white/50 inline-block py-3.5">Full disclaimer</a>
          </p>
          <p className="text-white/35">© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</p>
          <p className="text-white/30">Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</p>
        </footer>
      </main>

      {/* ── recipe dialog ── */}
      <Dialog open={!!recipeMeal} onOpenChange={(o) => !o && setRecipeMeal(null)}>
        <DialogContent className="god-panel bg-[#0b0c10] border-white/10 max-w-lg rounded-3xl max-h-[85vh] overflow-y-auto god-scrollbar">
          {recipeMeal && (
            <>
              <div className="relative -mx-6 -mt-6 mb-5 h-44 overflow-hidden rounded-t-3xl">
                <img src={foodImage(recipeMeal.name, recipeMeal.slot as 'breakfast').url} alt={recipeMeal.name}
                  className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10] via-transparent to-transparent" />
                <div className="absolute bottom-3 left-6 right-6">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#8FE8B0] font-bold">{SLOT_META[recipeMeal.slot]?.label ?? recipeMeal.slot}</div>
                  <DialogHeader className="mt-0.5">
                    <DialogTitle className="font-display text-xl text-left">{recipeMeal.name}</DialogTitle>
                  </DialogHeader>
                </div>
              </div>
              <DialogDescription className="sr-only">Recipe and macro details for {recipeMeal.name}</DialogDescription>

              {recipeMeal.why && (
                <div className="mb-4 text-sm text-[#C8F169]/90 bg-[#C8F169]/8 border border-[#C8F169]/25 rounded-xl px-3.5 py-2.5">
                  ✦ {recipeMeal.why}
                </div>
              )}

              <div className="grid grid-cols-4 gap-2 mb-5 text-center">
                {[
                  [recipeMeal.calories, 'kcal'], [`${recipeMeal.protein}g`, 'protein'],
                  [`${recipeMeal.carbs}g`, 'carbs'], [`${recipeMeal.fat}g`, 'fat'],
                ].map(([v, l]) => (
                  <div key={l as string} className="rounded-xl bg-white/5 border border-white/10 py-2.5">
                    <div className="font-display font-bold text-[#C8F169]">{v}</div>
                    <div className="text-[10px] text-white/40 uppercase tracking-wider">{l}</div>
                  </div>
                ))}
              </div>

              <h4 className="text-sm font-bold mb-2 flex items-center gap-1.5"><UtensilsCrossed className="h-4 w-4 text-[#C8F169]" /> Ingredients · ~{recipeMeal.prepMinutes} min</h4>
              <ul className="space-y-1.5 mb-5">
                {recipeMeal.ingredients.map((ing, i) => (
                  <li key={i} className="flex justify-between text-sm border-b border-white/5 pb-1.5">
                    <span className="text-white/70">{ing.item}</span>
                    <span className="text-white/40 tabular-nums">{ing.amount}</span>
                  </li>
                ))}
              </ul>

              <h4 className="text-sm font-bold mb-2">Instructions</h4>
              <ol className="space-y-2.5 mb-2">
                {recipeMeal.instructions.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-white/65 leading-relaxed">
                    <span className="h-5.5 w-5.5 h-6 w-6 shrink-0 rounded-full bg-[#8FE8B0]/10 border border-[#8FE8B0]/35 text-[#C9F5DB] text-[11px] font-bold flex items-center justify-center">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* meal swap sheet — server-filtered options, fail-closed on audit findings */}
      <SwapSheet
        target={swapTarget}
        options={swapOptions}
        busy={swapBusy}
        error={swapError}
        onApply={applySwap}
        onClose={() => { setSwapTarget(null); setSwapOptions(null); }}
      />
    </div>
  );
}

function StatTile({ icon, label, value, unit, cyan }: { icon: React.ReactNode; label: string; value: string | number; unit: string; cyan?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="god-panel rounded-2xl p-4">
      <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold mb-1.5 ${cyan ? 'text-[#C9F5DB]' : 'text-[#C8F169]'}`}>
        {icon} {label}
      </div>
      <div className="font-display text-2xl font-black tabular-nums">
        <CountUp value={value} /> <span className="text-xs text-white/35 font-normal">{unit}</span>
      </div>
    </motion.div>
  );
}

/** Animated number count-up — pure rAF, no deps. Handles numeric or "a / b" strings. */
function CountUp({ value, duration = 900 }: { value: string | number; duration?: number }) {
  const str = String(value);
  const animatable = /\d/.test(str);
  const [display, setDisplay] = useState<string>(str);
  const started = useRef(false);
  useEffect(() => {
    if (!animatable) return;
    if (started.current) {
      // prop changed after mount — snap to the new value one frame later
      const rafSnap = requestAnimationFrame(() => setDisplay(str));
      return () => cancelAnimationFrame(rafSnap);
    }
    started.current = true;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      const out = str.replace(/\d+(\.\d+)?/g, (m) => String(Math.round(parseFloat(m) * ease)));
      setDisplay(out);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [str, animatable, duration]);
  return <>{display}</>;
}

function MealCard({ meal: m, index, onOpen, onSwap, compact }: { meal: Meal; index: number; onOpen: () => void; onSwap?: () => void; compact?: boolean }) {
  const img = foodImage(m.name, m.slot as 'breakfast');
  return (
    <motion.button initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      onClick={onOpen}
      className={`god-option rounded-3xl overflow-hidden text-left w-full ${compact ? 'p-3' : ''}`}>
      <div className={compact ? 'flex items-center gap-3' : 'flex items-stretch gap-4 p-3'}>
        <img src={img.url} alt={m.name} className={compact ? 'h-16 w-16 rounded-2xl object-cover shrink-0' : 'h-20 sm:h-24 w-20 sm:w-24 rounded-2xl object-cover shrink-0'} />
        <div className="min-w-0 flex-1 py-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#8FE8B0]/85 font-bold">{SLOT_META[m.slot]?.icon} {SLOT_META[m.slot]?.label ?? m.slot}</span>
            {m.localName && <span className="text-[10px] text-white/30 truncate">{m.localName}</span>}
          </div>
          <div className="font-semibold text-sm sm:text-base truncate">{m.name}</div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-white/45">
            <span className="text-[#C8F169] font-bold">{m.calories} kcal</span>
            <span>P {m.protein}g</span><span>C {m.carbs}g</span><span>F {m.fat}g</span>
            <span className="flex items-center gap-0.5"><Clock10 /> {m.prepMinutes}m</span>
          </div>
          {m.why && !compact && <div className="text-[11px] text-white/35 mt-1.5 line-clamp-1">✦ {m.why}</div>}
        </div>
        <div className="self-center shrink-0 pr-1 flex items-center gap-2">
          {onSwap && (
            <span
              role="button" tabIndex={0}
              onClick={(e) => { e.stopPropagation(); onSwap(); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onSwap(); } }}
              aria-label={`Swap ${m.name}`}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#C8F169]/30 bg-[#C8F169]/8 px-3.5 text-[11px] font-semibold text-[#C8F169] gap-1 hover:bg-[#C8F169]/15 transition-colors cursor-pointer">
              <RefreshCw className="h-3 w-3" /> Swap
            </span>
          )}
          <span className="hidden sm:flex h-8 items-center rounded-full border border-white/12 px-3 text-[11px] text-white/55 gap-1">
            <BookOpen className="h-3 w-3" /> Recipe
          </span>
          <span className="text-2xl" aria-hidden>{m.emoji}</span>
        </div>
      </div>
    </motion.button>
  );
}

/** Swap options for one meal slot — server-filtered, macro-fit ranked, favorites first. */
interface SwapOption {
  id: string; name: string; emoji: string; mealType: string;
  calories: number; protein: number; carbs: number; fat: number;
  prepMinutes: number; liked: boolean;
}

function SwapSheet({ target, options, busy, error, onApply, onClose }: {
  target: { day: number; slot: string; meal: Meal } | null;
  options: SwapOption[] | null;
  busy: boolean;
  error: string | null;
  onApply: (recipeId: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!target} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="god-panel rounded-3xl max-w-lg border-[#C8F169]/20 max-h-[85vh] overflow-y-auto god-scrollbar">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[#C8F169]" /> Swap {SLOT_META[target?.slot ?? '']?.label ?? target?.slot}
          </DialogTitle>
          <DialogDescription className="text-white/45 text-sm">
            {target?.meal.name} · {target?.meal.calories} kcal — pick a replacement. Every option passes your diet, allergen and food choices and allergies — your day rebalances automatically when you swap.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300 flex items-center gap-2">
            <X className="h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}
        {options === null ? (
          <div className="py-8 text-center text-sm text-white/40">Loading compliant swaps…</div>
        ) : options.length === 0 ? (
          <div className="py-8 text-center text-sm text-white/40">No compliant alternatives for this slot — your plan is already the best fit.</div>
        ) : (
          <div className="space-y-2.5">
            {options.map((o) => (
              <button key={o.id} onClick={() => onApply(o.id)} disabled={busy}
                className="w-full god-option rounded-2xl p-3.5 text-left flex items-center gap-3 disabled:opacity-50 hover:border-[#C8F169]/30 transition-colors">
                <span className="text-2xl shrink-0" aria-hidden>{o.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold text-sm truncate">{o.name}</span>
                    {o.liked && (
                      <span className="shrink-0 rounded-full border border-[#C8F169]/40 bg-[#C8F169]/10 px-2 py-0.5 text-[9px] font-bold text-[#C8F169] flex items-center gap-1">
                        <Heart className="h-2.5 w-2.5" /> LOVED
                      </span>
                    )}
                  </span>
                  <span className="flex flex-wrap gap-x-3 text-[11px] text-white/45 mt-0.5">
                    <span className="text-[#C8F169] font-bold">{o.calories} kcal</span>
                    <span>P {o.protein}g</span><span>C {o.carbs}g</span><span>F {o.fat}g</span>
                    <span>{o.prepMinutes}m</span>
                  </span>
                </span>
                <RefreshCw className={`h-4 w-4 shrink-0 ${busy ? 'text-white/20' : 'text-[#C8F169]'}`} />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Clock10() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3 w-3 inline">
      <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
    </svg>
  );
}
