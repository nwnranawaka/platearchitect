'use client';

// ═══════════════════════════════════════════════════════════════
// LK STICKY CTA — mobile-only conversion bar for the Sinhala
// landing (audit Phase 7). Slides in after the hero, links to the
// free assessment; founder-flash price shown ONLY when the server
// says the window is genuinely live (fetched from /api/launch-offer,
// never client-invented). Reduced-motion + safe-area respected.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { LAUNCH, formatLkr } from '@/lib/pricing';

export default function LkStickyCta() {
  const [visible, setVisible] = useState(false);
  const [livePrice, setLivePrice] = useState<number | null>(null);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 560);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/launch-offer').then((r) => r.json()).then((j) => {
      if (cancelled) return;
      if (j?.active) setLivePrice(Number(j.lkr) || LAUNCH.lkr);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!visible) return null;
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C8F169]/25 bg-[#0B2E1F]/95 px-4 backdrop-blur-md transition-transform duration-300 lg:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))', paddingTop: '0.75rem' }}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <div className="min-w-0 text-[#FAF6EC]" style={{ fontFamily: "'Noto Sans Sinhala', 'Nirmala UI', system-ui, sans-serif" }}>
          <div className="truncate text-sm font-black text-[#C8F169] tabular-nums">
            {livePrice ? `${formatLkr(livePrice)} · පැය 48` : 'ඇගයීම නොමිලේ'}
          </div>
          <div className="truncate text-[10px] text-[#FAF6EC]/50">මිනිත්තු 4ක් · කාඩ්පතක් අවශ්‍ය නැත</div>
        </div>
        <a
          href="/?start=lk"
          className="inline-flex min-h-[48px] shrink-0 items-center rounded-xl bg-[#C8F169] px-5 text-sm font-black text-[#0A2415]"
        >
          ආරම්භ කරන්න
        </a>
      </div>
    </div>
  );
}
