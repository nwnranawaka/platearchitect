'use client';

// ═══════════════════════════════════════════════════════════════
// JOG OFFER BAR — the honest urgency strip: a server-anchored
// countdown (the pa_jog cookie's expiry, never extended on
// refresh) + the REAL runner-pool counter from /api/scarcity
// (counted from actual paid runner payments — no drift).
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { RUNNER } from '@/lib/pricing';

interface Props {
  locked: boolean;
  expiresAt: number | null;
}

function useCountdown(exp: number | null): { h: string; m: string; s: string; done: boolean } {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!exp) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [exp]);
  if (!exp) return { h: '--', m: '--', s: '--', done: false };
  const left = Math.max(0, exp - now);
  const done = left === 0;
  const h = String(Math.floor(left / 3_600_000)).padStart(2, '0');
  const m = String(Math.floor((left % 3_600_000) / 60_000)).padStart(2, '0');
  const s = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0');
  return { h, m, s, done };
}

export default function JogOfferBar({ locked, expiresAt }: Props) {
  const { h, m, s, done } = useCountdown(expiresAt);
  const [claimed, setClaimed] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/scarcity')
      .then((r) => r.json())
      .then((j: { runnerClaimed?: number }) => setClaimed(j.runnerClaimed ?? 0))
      .catch(() => setClaimed(0));
  }, []);

  const spotsLeft = Math.max(0, RUNNER.spots - (claimed ?? 0));

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6">
      <div className="rounded-3xl border border-[#C8F169]/35 bg-gradient-to-r from-[#C8F169]/12 via-[#C8F169]/5 to-transparent p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        {locked && !done ? (
          <>
            <div className="text-center sm:text-left">
              <div className="text-xs font-bold tracking-widest text-[#C8F169] uppercase">ඔබේ රු 990 මිල ගැලවෙන්නට තව</div>
              <div className="font-display text-4xl sm:text-5xl font-black tabular-nums mt-1">
                {h}<span className="text-white/30">:</span>{m}<span className="text-white/30">:</span>{s}
              </div>
            </div>
            <div className="text-center sm:text-right">
              <div className="text-xs text-white/50">
                දිවිගෙන ස්ථාන <b className="text-white/85">{RUNNER.spots}</b>න් ඉතුරු
              </div>
              <div className="font-display text-4xl sm:text-5xl font-black god-text-gold mt-1 tabular-nums">
                {claimed === null ? '…' : spotsLeft}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center w-full">
            <div className="text-sm font-semibold text-white/75">
              {done
                ? 'ඔබේ පැය 24ක මිල ලොක් එක කල් ඉකුත් වී ඇත — banner එකේ QR එක නැවත scan කරන්න.'
                : 'මිල ලොක් කර නැත — banner එකේ QR එක scan කළොත් රු 990 මිල පැය 24ක් ඔබට ගැලවෙනවා.'}
            </div>
            <div className="text-[11px] text-white/40 mt-1">
              ඉතිරි දිවිගෙන ස්ථාන: <b className="text-white/70">{claimed === null ? '…' : spotsLeft}</b> / {RUNNER.spots}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
