'use client';

// ═══════════════════════════════════════════════════════════════
// AI DIET ARCHITECT — app shell / view-state machine
// landing → onboarding (15Q) → generating → paywall → dashboard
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

export default function Home() {
  const { view, setView, profile, setProfile, plan, setPlan, weather, setWeather, engine, setEngine, reset } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof loadPreview>> | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const startedGeneration = useRef(false);

  // zustand persist hydration guard
  useEffect(() => { setHydrated(true); }, []);

  // ── fetch plan preview (paywall teaser) + scarcity once generation starts ──
  async function loadPreview(pid: string) {
    const r = await fetch(`/api/plan?profileId=${pid}`);
    if (!r.ok) return null;
    return r.json();
  }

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

  // ── 2. generating screen: kick off AI generation once, then reveal paywall ──
  useEffect(() => {
    if (view !== 'generating' || startedGeneration.current) return;
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) { setView('landing'); return; }
    startedGeneration.current = true;

    let cancelled = false;
    (async () => {
      try {
        await fetch('/api/generate-plan', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId: pid }),
        });
        const [planData, sc] = await Promise.all([
          loadPreview(pid),
          fetch('/api/scarcity').then((r) => r.json()).catch(() => null),
        ]);
        if (cancelled) return;
        setPreview(planData);
        setScarcity(sc);
        setEngine(planData?.engine ?? null);
        // minimum theater time so the reveal lands
        await new Promise((r) => setTimeout(r, 1400));
        if (!cancelled) setView('paywall');
      } catch {
        if (!cancelled) setView('paywall');
      }
    })();
    return () => { cancelled = true; };
  }, [view, profile, setView, setEngine]);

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

  const handleSignOut = () => {
    window.localStorage.removeItem('ai-diet-architect-profile');
    startedGeneration.current = false;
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
