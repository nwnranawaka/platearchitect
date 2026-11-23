// ─────────────────────────────────────────────────────────────
// APP STORE — view state machine + profile/plan persistence
// ─────────────────────────────────────────────────────────────
'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlanResult, WeatherSnapshot } from './types';

export type View = 'landing' | 'account' | 'onboarding' | 'generating' | 'paywall' | 'free' | 'dashboard';

export interface ProfileSummary {
  id: string;
  goal: string; country: string; city: string; diet: string;
  allergies: string[];
  age: number; gender: string; weightKg: number; heightCm: number;
  workoutFreq: string; workoutType?: string | null;
  sleepHours: number; stressLevel: string;
  cyclePhase?: string | null; macroPref: string; cookingTime: number;
  targetCalories: number; proteinTarget: number; carbTarget: number;
  fatTarget: number; waterTarget: number;
  bmr?: number | null; tdee?: number | null;
  isPaid: boolean;
  fullName?: string | null;
  email?: string | null;
  profilePic?: string | null;
  engine?: string | null;
  hasPlan?: boolean;
}

interface AppState {
  view: View;
  profile: ProfileSummary | null;
  plan: PlanResult | null;
  weather: WeatherSnapshot | null;
  engine: string | null;
  setView: (v: View) => void;
  setProfile: (p: ProfileSummary | null) => void;
  setPlan: (p: PlanResult | null) => void;
  setWeather: (w: WeatherSnapshot | null) => void;
  setEngine: (e: string | null) => void;
  reset: () => void;
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      view: 'landing',
      profile: null,
      plan: null,
      weather: null,
      engine: null,
      setView: (view) => set({ view }),
      setProfile: (profile) => set({ profile }),
      setPlan: (plan) => set({ plan }),
      setWeather: (weather) => set({ weather }),
      setEngine: (engine) => set({ engine }),
      reset: () => set({ view: 'landing', profile: null, plan: null, weather: null, engine: null }),
    }),
    {
      name: 'ai-diet-architect',
      // NOTE: `view` is deliberately NOT persisted. Persisting it made
      // zustand's async rehydration race the session-restore effect —
      // a `/?login=1` visitor had setView('account') clobbered back to
      // the stored 'landing' (2026-09-22 founder-campaign blocker).
      // The restore effect is the authoritative router on every load;
      // profile/plan stay persisted only as a faster first paint.
      partialize: (s) => ({ profile: s.profile, plan: s.plan, weather: s.weather, engine: s.engine }),
      // Rehydrate ONLY the partialized keys. Blobs written by pre-2026-09-22
      // builds also carried `view` (e.g. 'paywall'), and the default shallow
      // merge restored it verbatim — returning visitors landed on a ghost
      // paywall for a demo profile ("Alex Carter", V3 P0-1, live-verified
      // 2026-10-21). Filtering here makes old blobs safe regardless of the
      // restore effect's outcome.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return {
          ...current,
          ...(p.profile !== undefined ? { profile: p.profile } : {}),
          ...(p.plan !== undefined ? { plan: p.plan } : {}),
          ...(p.weather !== undefined ? { weather: p.weather } : {}),
          ...(p.engine !== undefined ? { engine: p.engine } : {}),
        };
      },
    },
  ),
);
