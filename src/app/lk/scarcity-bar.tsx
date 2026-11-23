'use client';

// Sinhala honest-urgency bar — same server-sourced deadline as the EN landing.
import { useEffect, useState } from 'react';
import type { ScarcityInfo } from '@/lib/types';

function useCountdown(endsAt?: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const t0 = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, [endsAt]);
  if (!endsAt || now === null) return null;
  const diff = Math.max(0, new Date(endsAt).getTime() - now);
  return {
    d: Math.floor(diff / 86_400_000),
    h: Math.floor((diff % 86_400_000) / 3_600_000),
    m: Math.floor((diff % 3_600_000) / 60_000),
    s: Math.floor((diff % 60_000) / 1000),
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export default function LkScarcityBar() {
  const [scarcity, setScarcity] = useState<ScarcityInfo | null>(null);
  useEffect(() => {
    fetch('/api/scarcity').then((r) => r.json()).then(setScarcity).catch(() => {});
  }, []);
  const c = useCountdown(scarcity?.campaignEndsAt);
  if (!scarcity?.campaignEndsAt) return null;
  // 2026-09-22: hide the bar once the 14-day founder window has passed —
  // a zeroed timer over live CTAs reads as broken/dishonest (same fix as
  // the EN landing CountdownBar).
  if (new Date(scarcity.campaignEndsAt).getTime() <= Date.now()) return null;
  return (
    <div className="border-b border-[#C8F169]/15 bg-gradient-to-r from-[#C8F169]/[0.07] via-[#C8F169]/[0.12] to-[#8FE8B0]/[0.07]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
        <span className="text-[#C8F169] font-semibold">⏳ ⏳ 85% Launch Discount අවසන් වීමට</span>
        {c && (
          <span className="flex items-center gap-1 font-display font-bold tabular-nums text-white" suppressHydrationWarning>
            <span className="rounded-md bg-black/50 border border-white/10 px-1.5 py-0.5 min-w-[26px] text-center text-[13px]">{c.d}</span><span className="text-[9px] text-white/40 mr-1">දින</span>
            <span className="rounded-md bg-black/50 border border-white/10 px-1.5 py-0.5 min-w-[26px] text-center text-[13px]">{pad(c.h)}</span><span className="text-[9px] text-white/40 mr-1">පැය</span>
            <span className="rounded-md bg-black/50 border border-white/10 px-1.5 py-0.5 min-w-[26px] text-center text-[13px]">{pad(c.m)}</span><span className="text-[9px] text-white/40 mr-1">මිනි</span>
            <span className="rounded-md bg-black/50 border border-white/10 px-1.5 py-0.5 min-w-[26px] text-center text-[13px]">{pad(c.s)}</span><span className="text-[9px] text-white/40">තත්.</span>
          </span>
        )}
        <span className="text-white/45">
          මාසික අසුන් {scarcity.claimed}/{scarcity.totalSpots} ගතවී ඇත · ජීවිත කාලික ඉතිරි {scarcity.lifetimeSpotsLeft}
        </span>
      </div>
    </div>
  );
}
