'use client';

// ═══════════════════════════════════════════════════════════════
// YEAR-END SHARED BLOCKS — countdown to 31 Dec 2026, 23:59
// Colombo time (zero seat counters) + vertical 10s Year-End Reels.
// ═══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { Timer, Play } from 'lucide-react';
import { LANDING_ASSETS, YEAR_END_DEADLINE_ISO, YEAR_END_OFFER } from '@/lib/year-end-offer';

function useYearEndCountdown() {
  const [left, setLeft] = useState<{ d: string; h: string; m: string; s: string } | null>(null);
  useEffect(() => {
    const target = new Date(YEAR_END_DEADLINE_ISO).getTime();
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const pad = (n: number) => String(n).padStart(2, '0');
      setLeft({
        d: String(Math.floor(diff / 86_400_000)),
        h: pad(Math.floor((diff % 86_400_000) / 3_600_000)),
        m: pad(Math.floor((diff % 3_600_000) / 60_000)),
        s: pad(Math.floor((diff % 60_000) / 1000)),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return left;
}

export function YearEndCountdownBar({ si = false }: { si?: boolean }) {
  const c = useYearEndCountdown();
  return (
    <div className="border-b border-[#C8F169]/20 bg-gradient-to-r from-[#C8F169]/[0.08] via-[#C8F169]/[0.14] to-[#8FE8B0]/[0.08]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-center">
        <span className="inline-flex items-center gap-1.5 text-[#C8F169] font-bold">
          <Timer className="h-3.5 w-3.5 shrink-0" />
          {si
            ? `${YEAR_END_OFFER.campaignName} · 71% OFF`
            : `${YEAR_END_OFFER.campaignName} · Founder Annual Rs 14,900 (71% OFF)`}
        </span>
        {c && (
          <span className="inline-flex items-center gap-1 font-display font-bold tabular-nums text-white" suppressHydrationWarning>
            <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.5 text-[12px]">{c.d}{si ? 'දි' : 'd'}</span>
            <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.5 text-[12px]">{c.h}{si ? 'පැ' : 'h'}</span>
            <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.5 text-[12px]">{c.m}{si ? 'මි' : 'm'}</span>
            <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.5 text-[12px]">{c.s}{si ? 'ත' : 's'}</span>
          </span>
        )}
        <span className="text-white/65">
          {si
            ? `${YEAR_END_OFFER.deadlineLabelSi} (31 Dec 2026)`
            : `Ends ${YEAR_END_OFFER.deadlineLabelEn}`}
        </span>
      </div>
    </div>
  );
}

interface ReelCardProps {
  videoSrc: string;
  posterSrc: string;
  title: string;
  caption: string;
  durationBadge: string;
}

function ReelPlayerCard({ videoSrc, posterSrc, title, caption, durationBadge }: ReelCardProps) {
  const [playing, setPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className="god-panel rounded-3xl p-4 sm:p-5 flex flex-col items-center">
      <div className="relative w-full max-w-[300px] aspect-[9/16] rounded-2xl overflow-hidden border border-white/10 bg-black">
        {!videoFailed ? (
          <video
            poster={posterSrc}
            controls={playing}
            autoPlay={playing}
            playsInline
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover"
          >
            <source src={videoSrc} type="video/mp4" />
            <img src={posterSrc} alt={title} className="w-full h-full object-cover" />
          </video>
        ) : (
          <img
            src={posterSrc}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}
        {!playing && !videoFailed && (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${title}`}
            className="group absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/15 transition-colors"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C8F169] bg-[#07180F]/85 shadow-[0_0_30px_rgba(200,241,105,0.35)] transition-transform group-hover:scale-105">
              <Play className="ml-1 h-7 w-7 fill-[#C8F169] text-[#C8F169]" />
            </span>
          </button>
        )}
        <span className="pointer-events-none absolute top-3 left-3 rounded-full border border-[#C8F169]/40 bg-black/70 px-2.5 py-1 text-[10px] font-bold text-[#C8F169]">
          {durationBadge}
        </span>
      </div>
      <div className="mt-4 text-center max-w-[300px]">
        <h3 className="font-display font-bold text-base text-white">{title}</h3>
        <p className="mt-1 text-xs text-white/50 leading-relaxed">{caption}</p>
      </div>
    </div>
  );
}

export function YearEndReels({ si = false, ctaNode }: { si?: boolean; ctaNode?: React.ReactNode }) {
  const L = (en: string, siT: string) => (si ? siT : en);
  return (
    <section id="reels" className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-t border-white/5">
      <div className="text-center mb-10">
        <div className="text-[11px] uppercase tracking-[0.22em] text-[#C8F169] font-bold mb-2">
          {L('Quick 10-second reels', 'තත්පර 10න් බලන්න')}
        </div>
        <h2 className="font-display text-2xl sm:text-4xl font-black tracking-tight">
          {L('See the Year-End Special and how your plate is built', 'Year-End Special එක සහ පිඟාන හැදෙන විදිහ')}
        </h2>
      </div>
      <div className="grid sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
        <ReelPlayerCard
          videoSrc={LANDING_ASSETS.reelOfferVideo}
          posterSrc={LANDING_ASSETS.reelOfferPoster}
          durationBadge={L('10 s · Offer Reel', 'තත්පර 10 · Offer Reel')}
          title={L('Founder Year-End Special', 'Founder Year-End Special')}
          caption={L(
            'Founder Annual Rs 14,900/year (71% OFF Rs 51,800) until 31 Dec 2026, 23:59 Colombo time.',
            'රු 14,900/අවුරුද්දට (71% OFF) — දෙසැම්බර් 31 රාත්‍රී 11:59ට අවසන් වේ.',
          )}
        />
        <ReelPlayerCard
          videoSrc={LANDING_ASSETS.reelBuildVideo}
          posterSrc={LANDING_ASSETS.reelBuildPoster}
          durationBadge={L('10 s · Plate Reel', 'තත්පර 10 · Build Plate')}
          title={L('Build My Plate', 'ගෙදර පිඟාන හදන හැටි')}
          caption={L(
            'Portion rice, curries and sambols in serving spoons — calibrated in minutes.',
            'බත්, පරිප්පු, මාළු සහ සම්බෝල හැඳි මිනුම්වලින්ම ගණනය වන විදිහ.',
          )}
        />
      </div>
      {ctaNode && <div className="mt-10 text-center">{ctaNode}</div>}
    </section>
  );
}
