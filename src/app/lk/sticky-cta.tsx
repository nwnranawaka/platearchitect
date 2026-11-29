'use client';

// ═══════════════════════════════════════════════════════════════
// LK STICKY CTA — stacked mobile conversion bar (<= 640px).
// Price line full width + short CTA "Rs 14,900ට ගන්න →" never clips
// on 390px phone screens. Fixed Year-End Special offer only.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';

export default function LkStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;
  return (
    <div
      data-sticky-cta="1"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C8F169]/30 bg-[#07180F]/95 px-4 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))', paddingTop: '0.65rem' }}
    >
      <div
        className="mx-auto max-w-5xl flex flex-col gap-2"
        style={{ fontFamily: "'Noto Sans Sinhala', 'Nirmala UI', system-ui, sans-serif" }}
      >
        <div className="w-full text-center sm:text-left text-xs font-bold text-[#C8F169] leading-snug">
          රු 14,900/අවුරුද්දට · දිනකට රු 41 · 71% OFF
        </div>
        <a
          href="/?start=lk"
          className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#C8F169] px-4 text-sm font-black text-[#0A2415] shadow-md"
        >
          Rs 14,900ට ගන්න →
        </a>
      </div>
    </div>
  );
}
