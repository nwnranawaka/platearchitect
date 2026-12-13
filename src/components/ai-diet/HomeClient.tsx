'use client';

// ═══════════════════════════════════════════════════════════════
// AI DIET ARCHITECT — app shell / view-state machine
// landing → onboarding (24 steps incl. Deep Scan) → generating
// → paywall → dashboard (Daily Coach · Plan · Signals · …)
// ═══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import Landing from '@/components/ai-diet/Landing';
import AccountGate from '@/components/ai-diet/AccountGate';
import OnboardingQuestionnaire from '@/components/ai-diet/OnboardingQuestionnaire';
import GeneratingScreen from '@/components/ai-diet/GeneratingScreen';
import StripePaywall from '@/components/ai-diet/StripePaywall';
import Dashboard from '@/components/ai-diet/Dashboard';
import FreeDashboard from '@/components/ai-diet/FreeDashboard';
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

async function fetchPlanJson(pid: string): Promise<Record<string, unknown> | null> {
  try {
    return await fetch(`/api/plan?profileId=${pid}`, { cache: 'no-store' }).then((r) => r.json());
  } catch {
    return null;
  }
}

export default function HomeClient({ skipSsrLanding = false }: { skipSsrLanding?: boolean }) {
  const { view, setView, profile, setProfile, plan, setPlan, weather, setWeather, engine, setEngine, reset } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);
  const [preview, setPreview] = useState<PlanPreviewPayload | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [bootDone, setBootDone] = useState(false);
  const [genDone, setGenDone] = useState(false); // generating screen → "plan ready" reveal beat
  const startedGeneration = useRef(false);

  // zustand persist hydration guard (deferred so the effect never sets state synchronously)
  useEffect(() => {
    const t = setTimeout(() => setHydrated(true), 0);
    return () => clearTimeout(t);
  }, []);

  // ── 0a. /?start=lk → preset the assessment to Sri Lanka (from the /lk landing) ──
  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search.includes('start=lk')) return;
    window.localStorage.setItem('pa-country-preset', 'Sri Lanka');
    // preserve ?login=1 through this cleanup — the session-restore effect
    // reads the URL AFTER this line and must still see it to open the
    // account gate (2026-09-22: /?login=1&start=lk landed on the landing).
    const keepLogin = new URLSearchParams(window.location.search).get('login') === '1';
    // /lk pricing buttons carry ?plan= — preserve it like the homepage
    // pricing buttons (localStorage pa_selected_plan + query) so the
    // paywall opens on the plan the visitor actually chose.
    const planParam = new URLSearchParams(window.location.search).get('plan');
    const keepPlan = planParam && ['annual', 'lifetime', 'monthly'].includes(planParam) ? planParam : null;
    if (keepPlan) { try { window.localStorage.setItem('pa_selected_plan', keepPlan); } catch { /* private mode */ } }
    // start=lk must ALSO survive the cleanup — the restore effect reads it
    // to route Sinhala-landing visitors straight to the account gate
    // (2026-11-24 device-audit fix: /lk CTA no longer bounces to EN landing).
    window.history.replaceState({}, '', `/?${keepLogin ? 'login=1&' : ''}start=lk${keepPlan ? `&plan=${keepPlan}` : ''}`);
  }, []);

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
        fullName: answers.fullName ?? null,
        email: answers.email ?? null,
        isPaid: false,
      } satisfies ProfileSummary) : null);
      setWeather(j.weather ?? null);
      startedGeneration.current = false;
      setGenDone(false);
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

      // "plan ready" beat — progress snaps to 100, then the reveal unlocks
      if (!cancelled) {
        setGenDone(true);
        await new Promise((r) => setTimeout(r, 1_700));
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
  // Polls up to ~15s: the webhook can land seconds after the checkout
  // confirmation (client-lag is normal); we never bounce the paying
  // user back to the landing while entitlement settles.
  const handlePaid = async () => {
    const pid = profile?.id ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!pid) { setView('landing'); return; }
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const r = await fetch(`/api/plan?profileId=${pid}`);
        const j = await r.json();
        if (j.profile) setProfile({ ...j.profile } satisfies ProfileSummary);
        if (j.weather) setWeather(j.weather satisfies WeatherSnapshot);
        if (j.plan) {
          setPlan(j.plan satisfies PlanResult);
          setView('dashboard');
          return;
        }
      } catch { /* retry */ }
      await new Promise((r) => setTimeout(r, 2500));
    }
    // entitlement not visible yet — stay on a preparing state, not landing
    setView('dashboard');
  };

  // ── 3b. Stripe hosted-checkout return (?session_id=…) → verify → app ──
  useEffect(() => {
    if (!hydrated) return;
    const sid = new URLSearchParams(window.location.search).get('session_id');
    if (!sid) return;
    window.history.replaceState({}, '', '/');
    (async () => {
      await fetch(`/api/checkout/verify?session_id=${encodeURIComponent(sid)}`).catch(() => {});
      await new Promise((r) => setTimeout(r, 1500)); // webhook settle beat
      await handlePaid();
    })();
  }, [hydrated]);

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
    else { setPreview(j); setView('free'); }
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
    window.localStorage.removeItem('pa-pending-contact');
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    startedGeneration.current = false;
    watchedUpgrade.current = false;
    watchedDashboardUpgrade.current = false;
    reset();
    setPreview(null);
  };

  // ── 0. session restore — the SERVER session always wins over local state ──
  // Order: bound cookie → dashboard/paywall/assessment; pending cookie →
  // assessment with prefilled contact; no cookie → anonymous resume from
  // localStorage; nothing → stay on the landing. A stale localStorage pid
  // must NEVER block reading the cookie session (that looped registered
  // users back into the login screen).
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      try {
      // surface OAuth callback failures (/?auth=error|state|unconfigured)
      const params = new URLSearchParams(window.location.search);
      const authParam = params.get('auth');
      const wantLogin = params.get('login') === '1';
      // /?start=lk (the Sinhala landing CTA): a visitor must land on the
      // account gate — never bounced back to the English marketing page
      // (2026-11-24 device-audit fix).
      const wantStart = params.get('start') === 'lk';
      if (authParam || wantLogin) window.history.replaceState({}, '', '/');
      if (['error', 'state', 'unconfigured'].includes(authParam ?? '')) {
        toast.error('Sign-in failed — please try again.');
      }

      let me: { session?: { kind: string; email?: string; name?: string; profile?: NonNullable<typeof profile> & { hasPlan: boolean; engine: string | null } } | null } | null = null;
      // retry — a transient 5xx/parse blip (or OAuth return) must never
      // strand a signed-in user; stop immediately once a clean 200 null resolves
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await fetch('/api/auth/me', { cache: 'no-store' });
          if (r.ok) me = await r.json();
        } catch { me = null; }
        if (me?.session || (me !== null && authParam !== 'ok')) break;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 700));
      }
      if (cancelled) return;
      const localPid = window.localStorage.getItem('ai-diet-architect-profile');
      if (authParam === 'ok' && !me?.session) {
        toast.error('Sign-in could not complete — click Continue with Google again.');
      }

      if (me?.session?.kind === 'bound') {
        const p = me.session.profile;
        if (!p) return;
        window.localStorage.setItem('ai-diet-architect-profile', p.id);
        setProfile(p);
        setEngine(p.engine);
        let planRes: Awaited<ReturnType<typeof fetchPlanJson>> | null = null;
        for (let attempt = 0; attempt < 3 && !planRes?.profile; attempt++) {
          planRes = await fetchPlanJson(p.id);
          if (attempt < 2 && !planRes?.profile) await new Promise((r) => setTimeout(r, 700));
        }
        if (cancelled) return;
        if (planRes?.weather) setWeather(planRes.weather as WeatherSnapshot);
        if (planRes?.engine) setEngine(planRes.engine as string);
        if (p.isPaid && planRes?.plan) {
          setPlan(planRes.plan as PlanResult);
          setView('dashboard');
        } else if (planRes?.blurredPreview || planRes?.plan) {
          setPreview(planRes);
          setView('free'); // unpaid with a plan → their numbers + pitch
        } else {
          setView('onboarding'); // registered but never assessed
        }
        return;
      }

      if (me?.session?.kind === 'pending') {
        window.localStorage.setItem('pa-pending-contact', JSON.stringify({ name: me.session.name, email: me.session.email }));
        // registered but no profile yet → straight into the assessment
        setView('onboarding');
        return;
      }

      // no cookie session — anonymous resume from a previous assessment here
      let routed = false;
      if (localPid) {
        const r = await fetch(`/api/plan?profileId=${localPid}`).then((r) => r.json()).catch(() => null);
        if (cancelled) return;
        if (r?.profile) {
          routed = true;
          setProfile(r.profile);
          if (r.weather) setWeather(r.weather);
          if (r.profile.isPaid && r.plan) { setPlan(r.plan); setView('dashboard'); }
          else if (r.blurredPreview || r.plan) { setPreview(r); setView('free'); }
          else { setView('generating'); } // registered, plan not built yet → re-kick (idempotent)
        } else {
          window.localStorage.removeItem('ai-diet-architect-profile'); // dead pid
        }
      }

      // nothing restored and no cookie session: drop any persisted leftovers
      // (a stale profile/engine from an old device state must never strand a
      // visitor on a ghost paywall/dashboard — V3 P0-1) and land on the
      // marketing page (or the login gate for ?login=1).
      if (!routed) {
        reset();
        setView((wantLogin || wantStart) ? 'account' : 'landing');
      }
      } finally {
        if (!cancelled) setBootDone(true);
      }
    })();
    return () => { cancelled = true; };
  }, [hydrated]);

  if (!hydrated || (skipSsrLanding && !bootDone && view === 'landing')) {
    if (skipSsrLanding) {
      return (
        <div className="god-root min-h-screen flex flex-col justify-end">
          <footer className="py-6 text-center text-[11px] text-white/25 space-y-1">
            <div>© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
            <div>{'Geniuzlab, "Sampath", Hanegama, Akuressa'}</div>
          </footer>
        </div>
      );
    }
    return <Landing onStart={() => setView('account')} hasPaidSession={false} />;
  }

  // registration gate → route by what the user already has (a paid user who
  // ends up on the gate must never be sent back into the assessment)
  const gateComplete = () => {
    if (profile?.isPaid && plan) setView('dashboard');
    else if (profile) setView('free');
    else setView('onboarding');
  };

  switch (view) {
    case 'account':
      return (
        <AccountGate
          onComplete={gateComplete}
          onExit={() => setView('landing')}
          preset={null}
        />
      );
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
      return (
        <GeneratingScreen
          done={genDone}
          stats={profile ? { kcal: profile.targetCalories, protein: profile.proteinTarget, tdee: profile.tdee, water: profile.waterTarget } : null}
        />
      );
    case 'paywall':
      return (
        <StripePaywall
          preview={preview?.blurredPreview ?? null}
          scarcity={scarcity}
          onPaid={handlePaid}
          onExit={() => setView('free')}
          profileId={profile?.id ?? null}
          firstName={profile?.fullName?.split(' ')[0] ?? null}
          country={profile?.country ?? null}
          email={profile?.email ?? null}
        />
      );
    case 'free':
      return profile ? (
        <FreeDashboard
          profile={profile}
          weather={weather}
          teaser={preview?.blurredPreview ?? null}
          scarcity={scarcity}
          onUpgrade={() => setView('paywall')}
          onSignOut={handleSignOut}
        />
      ) : (
        <Landing onStart={() => setView('account')} hasPaidSession={false} />
      );
    case 'dashboard':
      return profile && plan ? (
        <Dashboard profile={profile} plan={plan} weather={weather} onSignOut={handleSignOut} onPlanUpdate={setPlan} onProfileUpdate={(p) => setProfile({ ...(profile ?? {}), ...p })} />
      ) : (
        <Landing onStart={() => setView('account')} hasPaidSession={false} />
      );
    default:
      return (
        <Landing
          onStart={() => setView('account')}
          onResume={profile ? handleResume : undefined}
          hasPaidSession={!!profile?.isPaid && !!plan}
        />
      );
  }
}
