import FounderBrand from '@/components/ai-diet/FounderBrand';

// ─────────────────────────────────────────────────────────────
// APP LOAD SPLASH — the first paint on every cold load and route
// transition. Renders instantly (no client JS) so mobile users see
// an app-style branded screen instead of a white flash.
// ─────────────────────────────────────────────────────────────
export default function Loading() {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-[#07180F]"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="motion-safe:animate-[appPulse_2.2s_ease-in-out_infinite] motion-reduce:animate-none">
        <FounderBrand variant="dark" />
      </div>
      <div className="flex items-center gap-1.5" aria-label="loading">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-[#C8F169] motion-safe:animate-[appDot_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
            style={{ animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </div>
      <style>{`
        @keyframes appPulse { 0%,100% { opacity: .85; transform: scale(1); } 50% { opacity: 1; transform: scale(1.04); } }
        @keyframes appDot { 0%,100% { opacity: .3; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-4px); } }
      `}</style>
    </div>
  );
}
