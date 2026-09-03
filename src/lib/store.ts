// ─────────────────────────────────────────────────────────────
// APP STORE — view state machine + profile/plan persistence
// ─────────────────────────────────────────────────────────────
'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlanResult, WeatherSnapshot } from './types';

export type View = 'landing' | 'onboarding' | 'generating' | 'paywall' | 'dashboard';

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
  isPaid: boolean;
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
      partialize: (s) => ({ profile: s.profile, plan: s.plan, weather: s.weather, engine: s.engine, view: s.view }),
    },
  ),
);
