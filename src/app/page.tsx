'use client';

// ═══════════════════════════════════════════════════════════════
// AI DIET ARCHITECT — app shell / view-state machine
// landing → onboarding (24 steps incl. Deep Scan) → generating
// → paywall → dashboard (Daily Coach · Plan · Signals · …)
// ═══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import Landing from '@/components/ai-diet/Landing';
import OnboardingQuestionnaire from '@/components/ai-diet/OnboardingQuestionnaire';
import GeneratingScreen from '@/components/ai-diet/GeneratingScreen';
import StripePaywall from '@/components/ai-diet/StripePaywall';
import Dashboard from '@/components/ai-diet/Dashboard';
import { useApp } from '@/lib/store';
import type { OnboardingAnswers, PlanResult, ScarcityInfo, WeatherSnapshot } from '@/lib/types';
import type { ProfileSummary } from '@/lib/store';

/** JSON payload shape returned by GET /api/plan */
interface PlanPreviewPayload {
  profile?: ProfileSummary;
  weather?: WeatherSnapshot | null;
  engine?: string | null;
  plan?: PlanResult | null;
  blurredPreview?: {
    engine: string;
    insight: string | null;
    weatherNote: string | null;
    targets?: { calories: number; protein: number; carbs: number; fat: number };
    sampleMeals: { slot: string; name: string; emoji: string; calories: number; protein: number }[];
    lockedDays: number;
  } | null;
}

export default function Home() {
  const { view, setView, profile, setProfile, plan, setPlan, weather, setWeather, engine, setEngine, reset } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);
  const [preview, setPreview] = useState<PlanPreviewPayload | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const startedGeneration = useRef(false);

  // zustand persist hydration guard
  useEffect(() => { setHydrated(true); }, []);

  // ── 1. onboarding complete → persist profile → generate plan ──
  const handleOnboardingComplete = async (answers: OnboardingAnswers) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(answers),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? 'Failed to save assessment');

      const pid = j.profileId as string;
      window.localStorage.setItem('ai-diet-architect-profile', pid);
      setProfile(j.profileId ? ({
        id: pid,
        goal: answers.goal, country: answers.country, city: answers.city, diet: answers.diet,
        allergies: answers.allergies, age: answers.age, gender: answers.gender,
        weightKg: answers.weightKg, heightCm: answers.heightCm,
        workoutFreq: answers.workoutFreq, workoutType: answers.workoutType,
        sleepHours: answers.sleepHours, stressLevel: answers.stressLevel,
        cyclePhase: answers.cyclePhase, macroPref: answers.macroPref, cookingTime: answers.cookingTime,
        targetCalories: j.targets.calories, proteinTarget: j.targets.protein,
        carbTarget: j.targets.carbs, fatTarget: j.targets.fat, waterTarget: j.targets.water,
        isPaid: false,
      } satisfies ProfileSummary) : null);
      setWeather(j.weather ?? null);
      startedGeneration.current = false;
      setView('generating');
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  // ── 2. generating screen: fast baseline → poll until AI upgrade lands ──
  // The server saves a DB baseline in ~2s, then upgrades it to the AI plan
  // in the background (7 parallel per-day calls, ~15-25s). We poll and
  // proceed as soon as the AI plan lands — or with the baseline after a
  // grace window. Hard cap guarantees the screen can never hang forever.
  useEffect(() => {
    if (view !== 'generating' || startedGeneration.current) return;
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) { setView('landing'); return; }
    startedGeneration.current = true;

    let cancelled = false;
    const t0 = Date.now();
    const MIN_THEATER = 11_000; // let the reveal land
    const AI_GRACE = 33_000;    // proceed with baseline if AI hasn't landed by now
    const HARD_CAP = 50_000;    // never hang: proceed with whatever exists

    const fetchJson = async (url: string, init?: RequestInit, ms = 30_000) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), ms);
      try {
        const r = await fetch(url, { ...init, signal: ctrl.signal });
        const data = r.ok ? await r.json().catch(() => null) : null;
        return { ok: r.ok, data };
      } finally {
        clearTimeout(timer);
      }
    };

    (async () => {
      // kick generation (2 attempts) — server persists a baseline fast
      for (let attempt = 0; attempt < 2 && !cancelled; attempt++) {
        try {
          const res = await fetchJson('/api/generate-plan', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileId: pid }),
          }, 30_000);
          if (res.ok) break;
        } catch { /* retry */ }
        await new Promise((r) => setTimeout(r, 2_500));
      }

      // scarcity (independent, best-effort)
      fetchJson('/api/scarcity', undefined, 10_000)
        .then((s) => { if (!cancelled && s.ok && s.data) setScarcity(s.data); })
        .catch(() => {});

      // poll plan state every 2s
      let hasPlan = false;
      let engineSeen: string | null = null;
      while (!cancelled) {
        try {
          const r = await fetchJson(`/api/plan?profileId=${pid}`, undefined, 15_000);
          if (r.ok && r.data) {
            hasPlan = !!(r.data.blurredPreview || r.data.plan);
            engineSeen = r.data.engine ?? null;
            setPreview(r.data);
            setEngine(engineSeen);
          }
        } catch { /* keep polling */ }

        const elapsed = Date.now() - t0;
        const ready = hasPlan && elapsed >= MIN_THEATER && (engineSeen === 'ai' || elapsed >= AI_GRACE);
        if (ready || elapsed >= HARD_CAP) break;
        await new Promise((r) => setTimeout(r, 2_000));
      }

      if (!cancelled) setView('paywall');
    })();
    return () => { cancelled = true; };
  }, [view, profile, setView, setEngine]);

  // ── 2b. paywall: live-upgrade watcher ──
  // The AI pool finishes ~35-50s after generation started. If the user
  // already reached the paywall with the baseline plan, keep polling so
  // the teaser silently upgrades to the AI plan the moment it lands.
  const watchedUpgrade = useRef(false);
  useEffect(() => {
    if (view !== 'paywall' || watchedUpgrade.current) return;
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) return;
    watchedUpgrade.current = true;

    let cancelled = false;
    const t0 = Date.now();
    (async () => {
      while (!cancelled && Date.now() - t0 < 150_000) {
        await new Promise((r) => setTimeout(r, 3_000));
        try {
          const r = await fetch(`/api/plan?profileId=${pid}`);
          if (!r.ok) continue;
          const j = await r.json();
          if (cancelled) return;
          setPreview(j);
          setEngine(j.engine ?? null);
          if (j.engine === 'ai') return; // upgrade landed — teaser now shows the AI plan
        } catch { /* keep watching */ }
      }
    })();
    return () => { cancelled = true; };
  }, [view, profile, setEngine]);

  // ── 3. payment success → load full plan → dashboard ──
  const handlePaid = async () => {
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) { setView('landing'); return; }
    try {
      const r = await fetch(`/api/plan?profileId=${pid}`);
      const j = await r.json();
      if (j.profile) setProfile({ ...j.profile } satisfies ProfileSummary);
      if (j.plan) setPlan(j.plan satisfies PlanResult);
      if (j.weather) setWeather(j.weather satisfies WeatherSnapshot);
      setView('dashboard');
    } catch {
      setView('landing');
    }
  };

  const handleResume = async () => {
    if (profile?.isPaid && plan) { setView('dashboard'); return; }
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) return;
    const r = await fetch(`/api/plan?profileId=${pid}`);
    const j = await r.json().catch(() => null);
    if (!j) return;
    if (j.profile) setProfile({ ...j.profile } satisfies ProfileSummary);
    if (j.weather) setWeather(j.weather);
    if (j.profile?.isPaid && j.plan) { setPlan(j.plan); setView('dashboard'); }
    else { setPreview(j); setView('paywall'); }
  };

  // ── 4. dashboard live-upgrade — if the AI plan lands after the client
  //      entered the dashboard (baseline shown first), silently swap it in.
  const watchedDashboardUpgrade = useRef(false);
  useEffect(() => {
    if (view !== 'dashboard' || watchedDashboardUpgrade.current) return;
    if (plan?.engine === 'ai') return;
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) return;
    watchedDashboardUpgrade.current = true;

    let cancelled = false;
    const t0 = Date.now();
    (async () => {
      while (!cancelled && Date.now() - t0 < 150_000) {
        await new Promise((r) => setTimeout(r, 5_000));
        try {
          const r = await fetch(`/api/plan?profileId=${pid}`);
          if (!r.ok) continue;
          const j = await r.json();
          if (cancelled) return;
          if (j.plan?.engine === 'ai') { setPlan(j.plan satisfies PlanResult); return; }
        } catch { /* keep watching */ }
      }
    })();
    return () => { cancelled = true; };
  }, [view, profile, plan?.engine, setPlan]);

  const handleSignOut = () => {
    window.localStorage.removeItem('ai-diet-architect-profile');
    startedGeneration.current = false;
    watchedUpgrade.current = false;
    watchedDashboardUpgrade.current = false;
    reset();
    setPreview(null);
  };

  if (!hydrated) return <div className="god-root min-h-screen" />;

  switch (view) {
    case 'onboarding':
      return (
        <OnboardingQuestionnaire
          onComplete={handleOnboardingComplete}
          onExit={() => setView('landing')}
          submitting={submitting}
          error={submitError}
        />
      );
    case 'generating':
      return <GeneratingScreen done={false} />;
    case 'paywall':
      return (
        <StripePaywall
          preview={preview?.blurredPreview ?? null}
          scarcity={scarcity}
          onPaid={handlePaid}
          onExit={handleSignOut}
        />
      );
    case 'dashboard':
      return profile && plan ? (
        <Dashboard profile={profile} plan={plan} weather={weather} onSignOut={handleSignOut} />
      ) : (
        <Landing onStart={() => setView('onboarding')} hasPaidSession={false} />
      );
    default:
      return (
        <Landing
          onStart={() => setView('onboarding')}
          onResume={profile ? handleResume : undefined}
          hasPaidSession={!!profile?.isPaid && !!plan}
        />
      );
  }
}
