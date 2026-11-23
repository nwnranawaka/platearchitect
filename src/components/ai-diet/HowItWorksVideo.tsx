'use client';

// ═══════════════════════════════════════════════════════════════
// HOW IT WORKS — real screen-recorded product video on the landing
// (V3 Phase 7D). Click-to-play (never autoplay-with-sound), poster
// first frame, lazy preload, burned-in captions + <track> WebVTT,
// EN/SI source switch, transcript fallback for low bandwidth.
// ═══════════════════════════════════════════════════════════════
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Captions, Play, Volume2 } from 'lucide-react';

interface Props { si?: boolean }

// V3.1: versioned media path — the site embeds the CLEAN web cut with
// selectable WebVTT captions (burned social cuts live in the same folder
// but are never embedded, so captions cannot double-render). Rollback =
// point these back at /media/ (v3 files remain in place).
const SOURCES = {
  en: { wide: '/media/v31/how-it-works_16x9_en_v31_web.mp4', vtt: '/media/v31/captions_en_v31.vtt' },
  si: { wide: '/media/v31/how-it-works_16x9_si_v31_web.mp4', vtt: '/media/v31/captions_si_v31.vtt' },
};

const TRANSCRIPT_EN = [
  'Your diet should fit your life — not the other way around.',
  'Answer 24 questions about you, in Sinhala or English, using foods sold in your country. About 4 minutes.',
  '8 health signals most apps never ask.',
  'Your plan is generated — and audited by 29 checks before you see it.',
  'A 7-day plan from local dishes, synced to live weather.',
  'Build your plate: rice, fish curry, dhal, beans, pol sambol — honest portions in household measures.',
  'Save it, swap it into your plan. Planned and actually-eaten meals stay separate — always honest.',
  'Eat the foods you love. Start free at platearchitect.com',
];

const TRANSCRIPT_SI = [
  'ඔබේ ජීවිතයට ආහාර වැඩසටහන ගැලපේ — අනෙක් පැත්තට නොවේ.',
  'ඔබ ගැන ප්‍රශ්න 24ක් — සිංහලෙන් හෝ ඉංග්‍රීසියෙන්. ඔබේ රටේම ආහාරෙන්. මිනිත්තු 4ක්.',
  'බොහෝ යෙදුම් නොඅසන සෞඛ්‍ය සංඥා 8ක්.',
  'වැඩසටහන සැකසෙනවා — ඔබට ලැබෙන්න කලින් පරීක්ෂණ 29කින් තහවුරු කර තිබෙනවා.',
  'දේශීය කෑමෙන් දින 7ක වැඩසටහන — සජීවී කාලගුණයට අනුව.',
  'ඔබේ පිඟාන හදන්න: බත්, මාළු කරි, පරිප්පු, බෝංචි, පොල් සම්බෝල — නිවැරදි ප්‍රමාණ ගෘහ මිනුම්වලින්.',
  'සුරකින්න, සැලසුමට මාරු කරන්න. සැලසුම සහ කෑ දේ වෙන් වෙන්ව — සැමවිටම අවංකව.',
  'ඔබ ආදරේ කරන කෑම කන්න. නොමිලේ පටන් ගන්න — platearchitect.com',
];

export default function HowItWorksVideo({ si = false }: Props) {
  const [lang, setLang] = useState<'en' | 'si'>(si ? 'si' : 'en');
  const [started, setStarted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const src = SOURCES[lang];
  const transcript = lang === 'en' ? TRANSCRIPT_EN : TRANSCRIPT_SI;

  return (
    <section id="how-it-works" className="god-root py-16 sm:py-24" data-section="how-it-works">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/30 bg-[#C8F169]/10 px-4 py-1.5 text-xs font-bold text-[#C8F169]">
            <Play className="h-3.5 w-3.5" />
            {si ? 'වීඩියෝවෙන් බලන්න' : 'SEE IT WORK'}
          </div>
          <h2 className="god-heading mt-4 text-3xl font-black tracking-tight sm:text-4xl">
            {/* AUDIT Phase 3.10: the video is 1:23 (83 s) — the copy now says
               "under 90 seconds" (true) instead of a flat 90-second claim,
               and the caption chip quotes the REAL cut length (1:23). */}
            {si ? 'තත්පර 90ට අඩුවෙන් — මුළු කතාවම' : 'The whole story, in under 90 seconds'}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/50">
            {si
              ? 'ඇත්තටම යෙදුමෙන් ලබාගත් පටිගත කිරීම් — අනුකරණ නොවේ. හඬ නැතිව බලන්න, උපසිරැසි සමඟ.'
              : 'Real screen recordings of the actual app — not mockups. Silent by default, with captions.'}
          </p>
        </div>

        {/* EN/SI source switch */}
        <div className="mt-6 flex justify-center gap-2" role="group" aria-label={si ? 'වීඩියෝ භාෂාව' : 'Video language'}>
          {(['en', 'si'] as const).map((l) => (
            <button
              key={l}
              onClick={() => { setLang(l); setStarted(false); }}
              aria-pressed={lang === l}
              className={`god-touch min-h-[44px] rounded-full border px-5 py-2.5 text-xs font-bold transition ${
                lang === l ? 'border-[#C8F169]/60 bg-[#C8F169]/15 text-[#C8F169]' : 'border-white/10 bg-white/5 text-white/50'
              }`}
            >
              {l === 'en' ? 'English' : 'සිංහල'}
            </button>
          ))}
        </div>

        <div className="relative mx-auto mt-6 max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_0_60px_rgba(200,241,105,0.08)]">
          <video
            ref={videoRef}
            key={lang}
            className="aspect-video w-full"
            controls
            playsInline
            preload="none"
            poster="/media/v31/how-it-works_poster_v31.webp"
            aria-label={si ? 'Plate Architect ක්‍රියා කරන ආකාරය' : 'How Plate Architect works'}
            crossOrigin="anonymous"
          >
            <source src={src.wide} type="video/mp4" />
            <track kind="captions" src={src.vtt} srcLang={lang} label={lang === 'en' ? 'English' : 'සිංහල'} default />
          </video>
          {!started && (
            <button
              onClick={() => { setStarted(true); videoRef.current?.play().catch(() => {}); }}
              className="group absolute inset-0 flex items-center justify-center bg-black/45 transition hover:bg-black/30"
              aria-label={si ? 'වීඩියෝව ධාවනය කරන්න' : 'Play the video'}
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#C8F169] bg-[#07180F]/80 shadow-[0_0_40px_rgba(200,241,105,0.35)] transition group-hover:scale-105">
                <Play className="ml-1 h-8 w-8 fill-[#C8F169] text-[#C8F169]" />
              </span>
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] text-white/35">
          <span className="inline-flex items-center gap-1"><Volume2 className="h-3 w-3" />{si ? 'හඬක් නැත — උපසිරැසි ඇත' : 'No audio track — captioned'}</span>
          <span className="inline-flex items-center gap-1"><Captions className="h-3 w-3" />{si ? 'තෝරාගත හැකි උපසිරැසි' : 'Selectable captions'}</span>
          <span>1:23 · H.264 · {si ? 'සත්‍ය යෙදුම් පටිගත කිරීම්' : 'real app recordings'}</span>
        </div>

        {/* low-bandwidth transcript */}
        <details className="mx-auto mt-4 max-w-2xl rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <summary className="god-touch flex min-h-[44px] cursor-pointer list-none items-center text-xs font-bold text-white/60">
            {si ? 'අඩු වේගය සඳහා පිටපත (උපසිරැසි)' : 'Low bandwidth? Read the transcript instead'}
          </summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-white/50">
            {transcript.map((t, i) => <li key={i}>{t}</li>)}
          </ol>
        </details>

        <div className="mt-6 text-center">
          {/* AUDIT Phase 3.7: "#assessment-cta" had NO target on either page.
             The hero CTA blocks on / and /lk now carry the id, and the SI
             variant keeps the visitor on the Sinhala page. */}
          <a href={si ? '/lk#assessment-cta' : '/#assessment-cta'} className="inline-flex">
            <Button className="bg-[#C8F169] max-w-full px-5 sm:px-8 py-5 sm:py-6 text-sm sm:text-base font-black text-black hover:bg-[#A9D94A] text-center whitespace-normal leading-snug">
              {si ? 'නොමිලේ ඇගයීම ආරම්භ කරන්න' : 'Start Your Free Assessment'}
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
