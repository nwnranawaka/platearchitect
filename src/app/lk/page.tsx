// ═══════════════════════════════════════════════════════════════
// /lk — Sri Lanka Sinhala Landing (29 Nov 2026 Year-End Redesign)
// Warm spoken Colombo Sinhala (ඔයා / ඔයාගේ · colloquial form only).
// Same 10-section order as / · Exact A5 assets only · Zero popups ·
// Zero seat counters · All 8 CTAs read "මගේ Founder මිල ගන්න — රු 14,900".
// ═══════════════════════════════════════════════════════════════
import type { Metadata } from 'next';
import LandingPlateDemo from '@/components/ai-diet/LandingPlateDemo';
import SiLang from '@/components/ai-diet/SiLang';
import FounderBrand from '@/components/ai-diet/FounderBrand';
import LkScarcityBar from './scarcity-bar';
import LkStickyCta from './sticky-cta';
import LkSocialRow from './social-row';
import { YearEndReels } from '@/components/ai-diet/YearEndBlocks';
import { AUDIT_GATE_COUNT, COUNTRY_COUNT, RECIPE_COUNT, SL_RECIPE_COUNT } from '@/lib/audit-meta';
import { BUSINESS_LEGAL, LANDING_ASSETS, YEAR_END_OFFER } from '@/lib/year-end-offer';

const OG_TITLE = 'Plate Architect — කෑම වෙනස් කරන්න එපා. පිඟාන වෙනස් කරන්න.';
const OG_DESC =
  'ඔයා දැනටමත් කන ගෙදර බත් සහ වෑංජන වලින්ම ඔයාට ගැළපෙන දින 7ක සැලැස්මක් — ආරක්ෂණ පරීක්ෂණ 29කින් තහවුරු කරලා. ප්‍රශ්න 24යි, විනාඩි 4ක් විතර.';

export const metadata: Metadata = {
  title: { absolute: OG_TITLE },
  description: OG_DESC,
  alternates: {
    canonical: '/lk',
    languages: { en: '/', 'si-LK': '/lk' },
  },
  openGraph: {
    type: 'website',
    url: '/lk',
    siteName: 'Plate Architect',
    locale: 'si_LK',
    alternateLocale: ['en_US'],
    title: OG_TITLE,
    description: OG_DESC,
    images: [{ url: LANDING_ASSETS.heroLk, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: OG_TITLE,
    description: OG_DESC,
    images: [LANDING_ASSETS.heroLk],
  },
};

const CTA_LABEL = 'මගේ Founder මිල ගන්න — රු 14,900';
const QUIZ_LINE = 'ප්‍රශ්න 24යි, විනාඩි 4ක් විතර';

const AUDIENCE_CARDS_SI = [
  {
    src: LANDING_ASSETS.audienceOfficeWoman,
    title: 'ඔෆිස් යන කාර්යබහුල ඔයාට',
    desc: 'පැය 9ක් පුටුවේ ඉඳලා එන නිදිමත සහ ලන්ච් බොක්ස් එකේ බත් වෑංජන වලටම ගැළපෙන සමතුලිත ප්‍රමාණ — ජිම් නොයාම.',
    alt: 'ඔෆිස් ලන්ච් බොක්ස් එකේ ගෙදර බත් සහ වෑංජන කන තරුණියක්',
  },
  {
    src: LANDING_ASSETS.audienceParents,
    title: 'අම්මාට, තාත්තාට සහ වැඩිහිටි දෙමාපියන්ට',
    desc: 'රතු බත්, පරිප්පු, මාළු සහ පලා වර්ග අත්නොහැර, සීනි සහ කොලෙස්ටරෝල් සමතුලිතව තියාගන්න පුළුවන් ආරක්ෂිත පිඟානක්.',
    alt: 'සිනාසෙමින් ගෙදර බත් සහ මාළු කරි කන ශ්‍රී ලාංකික දෙමාපියන් යුවළක්',
  },
  {
    src: LANDING_ASSETS.audienceBusyMan,
    title: 'ජිම් ගිහින් මගදි නවත්තපු අයට',
    desc: 'තම්බපු බිත්තර, ඕට්ස් සහ සැලඩ් කාලා එපා වුණාද? ඔයා ආස ගෙදර බත් පිඟානම හරි හැඳි ගාණට හදාගන්න.',
    alt: 'ප්‍රමාණයට බෙදාගත් ගෙදර බත් සහ මාළු කරි කන තරුණයෙක්',
  },
  {
    src: LANDING_ASSETS.audienceFamily,
    title: 'මුළු පවුලටම එකට',
    desc: 'එක් එක් කෙනාට වෙනම උයන්න ඕනේ නෑ — ගෙදර හැමෝටම එකම මුට්ටියේ කෑමෙන් හරි හැඳි ගාණ බෙදාගන්න.',
    alt: 'පවුලේ හැමෝම එක කෑම මේසයක සතුටින් ආහාර බෙදාගන්නා අවස්ථාවක්',
  },
] as const;

const PAIN_VOICES_SI = [
  '“මම දවසට තුන් වේලම බත් කනවා, මම හිතුවේ ඒක තමයි ලොකුම ප්‍රශ්නේ කියලා.”',
  '“ගොඩක් ඩයට් ඇප් වල කියන්නේ අපේ කුස්සියේ නැති කෑම හදාගෙන කන්න කියලා.”',
  '“ජිම් එකෙන් දුන්න කොළ කෑල්ලේ තිබ්බ තම්බපු කෑම කාලා සති දෙකෙන් එපා වුණා.”',
  '“මට ඕනේ අම්මා උයන බත්, පරිප්පු, මාළු වලින්ම හරි ප්‍රමාණය දැනගන්න.”',
] as const;

const FAQ_SI = [
  {
    q: 'ලංකාවේදීම ගන්න පුළුවන් ගෙදර කෑම විතරද?',
    a: 'ඔයාගේ කැමැත්ත අනුව — ඇගයීමේදී දේශීය (කොළ කැඳ, කිරිබත්, පරිප්පු, අම්බුල් තියල්, පොල් සම්බෝල, මැල්ලුම්), මිශ්‍ර හෝ බටහිර ආහාර විලාසය තෝරාගන්න. සැලැස්ම ලැබුණාට පස්සෙත් ඕනෑම වේලක් තව කෑමකට මාරු කරගන්න පුළුවන්.',
  },
  {
    q: 'ප්‍රශ්නාවලියට කොච්චර වෙලාවක් යනවද?',
    a: 'ඇගයීම නොමිලේ — ප්‍රශ්න 24යි, විනාඩි 4ක් විතර ගතවෙන්නේ. කාඩ්පතක් අවශ්‍ය නෑ.',
  },
  {
    q: 'මේක වෛද්‍ය උපදෙස්ද?',
    a: 'නැත. මේ සාමාන්‍ය පෝෂණ තොරතුරු පමණි — ආරක්ෂණ පරීක්ෂණ 29කින් තහවුරු කර ඇත. රෝගී තත්ත්වයක් තියෙනවා නම් ඔයාගේ වෛද්‍යවරයාගෙන් උපදෙස් ගන්න.',
  },
  {
    q: 'ගෙවීම් කරන්නේ කොහොමද?',
    a: 'කාඩ්පතකින් හෝ Sampath Bank (කිරුළපොන ශාඛාව · Geniuzlab · ගිණුම් අංක 1117 1400 4889) බැංකු මාරුවෙන් ගෙවන්න පුළුවන්. දින 30ක මුදල් ආපසු ගෙවීමේ සහතිකය තියෙනවා.',
  },
] as const;

export default function LkLanding() {
  const { annual, lifetime, monthly } = YEAR_END_OFFER;

  return (
    <div
      className="god-root min-h-[100dvh]"
      lang="si"
      style={{ fontFamily: "'Noto Sans Sinhala', 'Nirmala UI', 'Iskoola Pota', system-ui, sans-serif" }}
    >
      <SiLang />
      <LkScarcityBar />

      {/* ── HEADER (CTA #1) ── */}
      <header className="god-safe-top sticky top-0 z-30 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 shrink-0">
            <FounderBrand variant="dark" />
          </div>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <a href="/?geo=global" className="hidden sm:inline-block text-xs text-white/45 hover:text-white transition-colors py-2">
              English
            </a>
            <LkSocialRow />
            <a
              href="/?login=1&start=lk"
              className="inline-flex min-h-[36px] items-center text-xs text-white/70 hover:text-white transition-colors px-1.5"
            >
              පිවිසෙන්න
            </a>
            <a
              href="/?start=lk"
              className="god-btn-gold rounded-lg min-h-[40px] px-3 py-1.5 inline-flex items-center text-center text-xs sm:text-sm font-bold leading-tight"
            >
              {CTA_LABEL}
            </a>
          </div>
        </div>
      </header>

      {/* ══ 1. HERO (hero-lk-red-rice-plate.webp · CTA #2) ══ */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={LANDING_ASSETS.heroLk}
            alt="රතු බත්, මාළු අම්බුල් තියල්, පරිප්පු, ගොටුකොළ මැල්ලුම් සහ පොල් සම්බෝල සහිත ශ්‍රී ලාංකික පිඟාන"
            className="w-full h-full object-cover"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#07180F]/86 via-[#07180F]/72 to-[#07180F]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_40%,rgba(7,24,15,0.78),rgba(7,24,15,0.35))]" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/35 bg-black/55 backdrop-blur-sm px-4 py-1.5 text-xs font-bold text-[#C8F169]">
            Founder Year-End Special · {YEAR_END_OFFER.deadlineLabelSi} (31 Dec 2026)
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.12] mt-6 [text-shadow:0_2px_36px_rgba(0,0,0,0.75)]">
            කෑම වෙනස් කරන්න එපා.<br />
            <span className="god-text-gold">පිඟාන වෙනස් කරන්න.</span>
          </h1>

          <p className="mt-5 text-white/80 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            ඔයා දැනටමත් කන ගෙදර බත් සහ වෑංජන වලින්ම ඔයාට ගැළපෙන දින 7ක සැලැස්මක් — ආරක්ෂණ පරීක්ෂණ {AUDIT_GATE_COUNT}කින් තහවුරු කරලා.
          </p>

          <div id="assessment-cta" className="mt-8 flex flex-col items-center justify-center gap-3">
            <a
              href="/?start=lk"
              data-cta="hero"
              className="god-btn-gold rounded-2xl min-h-[56px] max-w-full px-6 sm:px-10 py-3 inline-flex items-center justify-center text-center font-bold text-sm sm:text-base shadow-[0_0_30px_rgba(200,241,105,0.35)]"
            >
              {CTA_LABEL}
            </a>
            <div className="text-xs sm:text-sm text-white/65">
              {QUIZ_LINE} · කාඩ්පතක් අවශ්‍ය නෑ · 71% OFF Founder Annual රු 14,900
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-center">
            {[
              { v: `${RECIPE_COUNT}`, l: 'මුළු වට්ටෝරු' },
              { v: `${SL_RECIPE_COUNT}`, l: 'ශ්‍රී ලාංකික කෑම' },
              { v: `රටවල් ${COUNTRY_COUNT}`, l: 'ආහාර ක්‍රම 90+' },
              { v: `පරීක්ෂණ ${AUDIT_GATE_COUNT}`, l: 'ආරක්ෂාව තහවුරුයි' },
            ].map((stat) => (
              <div key={stat.l} className="rounded-2xl border border-white/12 bg-black/50 backdrop-blur-sm px-3 py-3">
                <div className="font-display text-lg sm:text-xl font-black god-text-gold tabular-nums">{stat.v}</div>
                <div className="text-[11px] text-white/60 mt-0.5">{stat.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 2. SMART PLATE SIMULATOR ══ */}
      <LandingPlateDemo si />

      {/* ══ 3. THE 29-POINT SAFETY CHECK (CTA #3) ══ */}
      <section id="safety" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-white/5">
        <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-10 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/10 px-3.5 py-1 text-xs font-bold text-[#C9F5DB] mb-4">
            ආරක්ෂණ පරීක්ෂණ {AUDIT_GATE_COUNT}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-black">
            සැලැස්ම ඔයාට එන්න කලින්ම පරීක්ෂණ {AUDIT_GATE_COUNT}කින් තහවුරු කරනවා
          </h2>
          <p className="mt-3 text-sm sm:text-base text-white/70 leading-relaxed">
            WHO / NASM / ACSM ප්‍රමිතීන්ට අනුව සෑම සැලැස්මක්ම සතියට 0.25–1.0% ආරක්ෂිත වේගයෙන් (7,700 kcal ≈ 1 kg), ඇලර්ජි හා කැලරි සීමා පරීක්ෂා කරලා තහවුරු කරලා තමයි ඔයාගේ අතට එන්නේ. ඔයා කැමති නම් ජීව සලකුණු 8ත් ගලපන්න පුළුවන්.
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 text-xs">
            {[
              { t: 'NCD 83%', d: 'ලංකාවේ මරණ වලින් 83%ක් බෝ නොවන රෝග නිසයි (WHO 2018).' },
              { t: 'දියවැඩියාව 23%', d: 'වැඩිහිටියන් 23%කට දියවැඩියාව — කලින් 14.3% (SLHAS 2018–19).' },
              { t: 'පූර්ව දියවැඩියාව 30.5%', d: 'හැම තුන් දෙනෙක්ගෙන් එක්කෙනෙක් පමණ අවදානමේ.' },
              { t: 'අධි රුධිර පීඩනය ~35%', d: 'වැඩිහිටියන්ගෙන් 35%කට පමණ අධි රුධිර පීඩනය (STEPS 2021).' },
            ].map((item) => (
              <div key={item.t} className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <div className="font-bold text-[#C8F169] mb-1">{item.t}</div>
                <div className="text-white/55 leading-relaxed">{item.d}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-white/50">{QUIZ_LINE}</span>
            <a
              href="/?start=lk"
              className="god-btn-gold rounded-xl min-h-[46px] px-6 py-2.5 inline-flex items-center justify-center font-bold text-sm"
            >
              {CTA_LABEL}
            </a>
          </div>
        </div>
      </section>

      {/* ══ 4. HEAT LADDER / WEATHER HYDRATION ══ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-14 border-t border-white/5">
        <div className="god-panel rounded-3xl p-6 sm:p-8">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="text-xs font-bold text-[#8FE8B0] uppercase tracking-wider mb-2">
                කාලගුණය අනුව වතුර ප්‍රමාණය
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black">
                රස්නේ දවස්වලට ඔයාගේ වතුර ප්‍රමාණයත් ඉබේම වැඩි වෙනවා
              </h2>
              <p className="mt-3 text-sm text-white/60 leading-relaxed">
                ඔයා ඉන්න නගරයේ උෂ්ණත්වය ඉහළ යනකොට, ශරීරයට අවශ්‍ය අමතර වතුර ප්‍රමාණයත් (29°Cදී +0.4 L, 33°Cදී +1.0 L) සිසිල් ගුණැති ගෙදර කෑමත් සැලැස්මට එකතු වෙනවා.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { temp: '29°C', add: '+0.4 L', desc: 'උණුසුම් දවස' },
                { temp: '31°C', add: '+0.7 L', desc: 'තද අව්ව' },
                { temp: '33°C', add: '+1.0 L', desc: 'අධික රස්නය' },
              ].map((h) => (
                <div key={h.temp} className="rounded-2xl border border-white/12 bg-black/40 p-4">
                  <div className="text-xs text-white/50 font-bold">{h.temp}</div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-[#C8F169] my-1 tabular-nums">{h.add}</div>
                  <div className="text-[11px] text-white/50">{h.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 5. FAMILY MULTIPLIER ══ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-white/5">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl overflow-hidden border border-white/10">
              <img
                src={LANDING_ASSETS.lifestyleWoman}
                alt="ගෙදර උයන බත් සහ වෑංජන සිනාසෙමින් රස විඳින කාන්තාවක්"
                className="w-full aspect-[4/5] object-cover"
                loading="lazy"
              />
            </div>
            <div className="rounded-3xl overflow-hidden border border-white/10 mt-6">
              <img
                src={LANDING_ASSETS.lifestyleMan}
                alt="දුරකථනයෙන් තමන්ගේ පිඟානේ ප්‍රමාණ බලන තරුණයෙක්"
                className="w-full aspect-[4/5] object-cover"
                loading="lazy"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-[#C8F169] uppercase tracking-wider mb-2">
              Family Multiplier · එකම මුට්ටියෙන් පවුලටම
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black">
              එකම මුට්ටියේ උයලා, මුළු පවුලම එකට හදාගන්න
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/65 leading-relaxed">
              ඔයාට වෙනම, අම්මාට වෙනම, තාත්තාට වෙනම උයන්න ඕනේ නෑ. ගෙදර උයන එකම බත්, පරිප්පු, මාළු හොදි සහ මැල්ලුම් මුට්ටියෙන් එක් එක් කෙනාට හරි හැඳි ගාණ (බත් හැඳි 1 ≈ ග්‍රෑම් 90) බෙදාගන්න පුළුවන්.
            </p>
            <div className="mt-6 grid sm:grid-cols-3 gap-3 text-xs">
              {[
                { who: 'තාත්තා', d: 'කොලෙස්ටරෝල් හා සීනි සමතුලිතව' },
                { who: 'අම්මා', d: 'දණහිස් වලට බරක් නැතුව ශක්තිය' },
                { who: 'ඔයා', d: 'හෝමෝන බැලන්ස් හා බඩේ තෙල් අඩුවෙන්' },
              ].map((m) => (
                <div key={m.who} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="font-bold text-white mb-1">{m.who}</div>
                  <div className="text-white/55">{m.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 6. WHO IS THIS FOR? (4 Audience Cards · CTA #4) ══ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-white/5">
        <div className="text-center mb-10">
          <div className="text-[11px] text-[#8FE8B0] font-bold uppercase tracking-wider mb-2">මේක කාටද ගැළපෙන්නේ?</div>
          <h2 className="font-display text-2xl sm:text-3xl font-black">සාමාන්‍ය ජීවිතේ ඇතුළෙම ප්‍රතිඵල හොයන ඔයාට</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {AUDIENCE_CARDS_SI.map((card) => (
            <div key={card.title} className="god-panel rounded-3xl overflow-hidden flex flex-col border-white/10">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={card.src} alt={card.alt} className="w-full h-full object-cover" loading="lazy" />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display font-bold text-base text-white">{card.title}</h3>
                <p className="mt-2 text-xs text-white/60 leading-relaxed">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <a
            href="/?start=lk"
            className="god-btn-gold rounded-2xl min-h-[50px] px-7 py-3 inline-flex items-center justify-center font-bold text-sm"
          >
            {CTA_LABEL}
          </a>
          <div className="mt-2 text-xs text-white/45">{QUIZ_LINE}</div>
        </div>
      </section>

      {/* ══ 7. PRICING (FOUNDER YEAR-END SPECIAL · CTAs #5, #6, #7) ══ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-white/5" id="pricing">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/35 bg-[#C8F169]/10 px-4 py-1.5 text-[11px] text-[#C8F169] font-bold mb-3">
            Founder Year-End Special · 71% OFF
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-black">
            වසර අවසාන විශේෂ Founder මිල ගණන්
          </h2>
          <p className="text-xs sm:text-sm text-white/55 mt-2">
            {YEAR_END_OFFER.deadlineLabelSi} (31 Dec 2026) · දින 30ක 100% මුදල් ආපසු ගෙවීමේ සහතිකය
          </p>
        </div>

        {/* Clean stacked mobile grid: zero inner scroll or 390px horizontal clip */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {/* 1. Hero Card: Founder Annual (Rs 14,900/yr) */}
          <div className="god-panel god-panel-gold rounded-3xl p-6 flex flex-col min-w-0 relative overflow-hidden border-[#C8F169]/60 lg:order-2">
            <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#C8F169] uppercase">
              <span>Founder Annual</span>
              <span className="rounded-full bg-[#C8F169] text-[#0A2415] px-2.5 py-0.5 text-[10px] font-black">
                {annual.discountPct}% OFF
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-3xl sm:text-4xl font-black god-text-gold tabular-nums">
                රු {annual.lkr.toLocaleString('en-US')}
              </span>
              <span className="text-white/50 text-xs">/අවුරුද්දට</span>
              <span className="ml-auto text-white/35 line-through text-sm tabular-nums">
                රු {annual.standardLkr.toLocaleString('en-US')}
              </span>
            </div>
            <div className="mt-2 text-xs text-[#C8F169] font-semibold">
              ඉතිරිය රු {annual.saveLkr.toLocaleString('en-US')} · මාසෙට රු {annual.perMonthLkr.toLocaleString('en-US')} · දිනකට රු {annual.perDayLkr}
            </div>
            <ul className="mt-5 space-y-2 text-xs sm:text-sm text-white/75 flex-1">
              <li>✓ දින 7ක සම්පූර්ණ ගෙදර ආහාර වැඩසටහන</li>
              <li>✓ ආරක්ෂණ පරීක්ෂණ {AUDIT_GATE_COUNT}කින් තහවුරු කළ ප්‍රමාණ</li>
              <li>✓ රස්නය අනුව වතුර හා Family Multiplier</li>
              <li>✓ දින 30ක 100% මුදල් ආපසු සහතිකය</li>
            </ul>
            <a
              href="/?start=lk&plan=annual"
              className="god-btn-gold mt-6 w-full min-h-[48px] px-4 py-2.5 rounded-xl inline-flex items-center justify-center text-center font-bold text-sm"
            >
              {CTA_LABEL}
            </a>
            <div className="mt-2.5 text-center text-[11px] text-white/45">
              {YEAR_END_OFFER.deadlineLabelSi}
            </div>
          </div>

          {/* 2. Secondary Card: Lifetime (Rs 68,705) */}
          <div className="god-panel rounded-3xl p-6 flex flex-col min-w-0 border-white/15 lg:order-3">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#8FE8B0] uppercase">
              <span>Lifetime · ජීවිත කාලයටම</span>
              <span className="rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#C9F5DB]">
                {lifetime.discountPct}% OFF
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-3xl font-black text-white tabular-nums">
                රු {lifetime.lkr.toLocaleString('en-US')}
              </span>
              <span className="text-white/50 text-xs">එක් වරක්</span>
              <span className="ml-auto text-white/35 line-through text-sm tabular-nums">
                රු {lifetime.standardLkr.toLocaleString('en-US')}
              </span>
            </div>
            <div className="mt-2 text-xs text-[#C9F5DB] font-semibold">
              ඉතිරිය රු {lifetime.saveLkr.toLocaleString('en-US')} · නැවත ගෙවීම් නෑ
            </div>
            <ul className="mt-5 space-y-2 text-xs sm:text-sm text-white/70 flex-1">
              <li>✓ ජීවිත කාලයටම සම්පූර්ණ ප්‍රවේශය</li>
              <li>✓ වට්ටෝරු {RECIPE_COUNT}ක් (ශ්‍රී ලාංකික {SL_RECIPE_COUNT}ක් ඇතුළුව)</li>
              <li>✓ ඉදිරියේදී එකතු වන සියලු අංග නොමිලේ</li>
              <li>✓ දින 30ක මුදල් ආපසු සහතිකය</li>
            </ul>
            <a
              href="/?start=lk&plan=lifetime"
              className="mt-6 w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[#C8F169]/40 text-[#C8F169] hover:bg-[#C8F169]/10 transition-colors inline-flex items-center justify-center text-center font-bold text-sm"
            >
              Lifetime ගන්න — රු {lifetime.lkr.toLocaleString('en-US')} එක් වරක්
            </a>
            <div className="mt-2.5 text-center text-[11px] text-white/40">
              {YEAR_END_OFFER.deadlineLabelSi}
            </div>
          </div>

          {/* 3. Monthly (Smallest anchor emphasis: Rs 3,280) */}
          <div className="god-panel rounded-3xl p-5 flex flex-col min-w-0 border-white/10 opacity-90 lg:order-1">
            <div className="text-xs font-bold text-white/55 uppercase">Monthly · මාසික</div>
            <div className="mt-4 flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-2xl sm:text-3xl font-black text-white/85 tabular-nums">
                රු {monthly.lkr.toLocaleString('en-US')}
              </span>
              <span className="text-white/45 text-xs">/මාසය</span>
            </div>
            <p className="mt-2 text-xs text-white/50 leading-relaxed flex-1">
              මාසික ගෙවීමට වඩා, Founder Annual මගින් මාසයකට වැය වන්නේ රු 1,242ක් විතරයි (71% ඉතිරියක්).
            </p>
            <a
              href="/?start=lk&plan=monthly"
              className="mt-6 w-full min-h-[44px] px-4 py-2 rounded-xl border border-white/15 text-white/80 hover:bg-white/5 transition-colors inline-flex items-center justify-center text-center font-semibold text-xs sm:text-sm"
            >
              Monthly ගන්න — රු {monthly.lkr.toLocaleString('en-US')}/මාසය
            </a>
            <div className="mt-2 text-center text-[11px] text-white/35">
              {YEAR_END_OFFER.deadlineLabelSi}
            </div>
          </div>
        </div>

        {/* Bank Transfer & WhatsApp panel */}
        <div className="god-panel rounded-2xl p-5 max-w-4xl mx-auto mt-6 text-sm">
          <div className="font-semibold mb-2 text-[#C8F169]">🏦 කාඩ්පතක් නැතිද? බැංකු මාරුවෙන් ගෙවන්න</div>
          <p className="text-white/70 leading-relaxed text-xs sm:text-sm">
            {BUSINESS_LEGAL.bankName} · {BUSINESS_LEGAL.bankBeneficiary} · {BUSINESS_LEGAL.bankBranchSi} · ගිණුම් අංක{' '}
            <b className="text-white tabular-nums">{BUSINESS_LEGAL.bankAccount}</b> (Business Savings) වෙත මුදල මාරු කර, Ref ලෙස ඔයාගේ email ලියා, receipt screenshot එක WhatsApp{' '}
            <b className="text-white">{BUSINESS_LEGAL.whatsappDisplay}</b> අංකයට එවන්න — පැය 24ක් ඇතුළත ගිණුම සක්‍රීය වේ.
          </p>
          <a
            href={`${BUSINESS_LEGAL.whatsappHref}?text=${encodeURIComponent("Hi! Here's my bank-transfer slip for PlateArchitect Founder Year-End Special. My Ref email: ")}`}
            target="_blank"
            rel="noopener noreferrer"
            data-wa-slip="1"
            className="mt-3 inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 font-bold text-black text-sm hover:opacity-95 transition-opacity"
          >
            WhatsApp Slip එක එවන්න ({BUSINESS_LEGAL.whatsappDisplay})
          </a>
        </div>
      </section>

      {/* ══ 8. VOICES FROM THE TABLE + FOUNDERS' WALL + FOUNDER PROMISE (CTA #8) ══ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-white/5">
        <div className="text-center mb-8">
          <div className="text-[11px] text-[#C8F169] font-bold uppercase tracking-wider mb-2">
            බොරු කතා නෑ · සැබෑ අත්දැකීම් විතරයි
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-black">සම්බන්ධ වෙන්න කලින් හැමෝම කියන කතා</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {PAIN_VOICES_SI.map((q) => (
            <div key={q} className="god-panel rounded-2xl p-5 flex flex-col justify-between">
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed italic">{q}</p>
              <div className="mt-4 text-[10px] text-white/40 font-semibold">සම්බන්ධ වෙන්න කලින් කියූ දේ</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* Founders' Wall */}
          <div className="god-panel rounded-3xl p-6 border-[#8FE8B0]/30 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-[#8FE8B0] uppercase tracking-wider mb-2">Founders&apos; Wall ආරාධනාව</div>
              <h3 className="font-display text-lg font-bold text-white mb-2">ඔයාගේ ඇත්ත කතාවත් බෙදාගන්න</h3>
              <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
                අපි කවදාවත් බොරු නම් හෝ මවාපෑම් පළ කරන්නේ නෑ. Year-End කණ්ඩායමේ සැබෑ සාමාජිකයින්ට ඔයාලගේ ගෙදර පිඟානේ වෙනස WhatsApp මගින් අපට එවන්න ආරාධනා කරනවා.
              </p>
            </div>
            <div className="mt-5">
              <a
                href={`${BUSINESS_LEGAL.whatsappHref}?text=${encodeURIComponent("Hi! මගේ PlateArchitect අත්දැකීම Founders' Wall එකට බෙදාගන්න කැමතියි.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#25D366]/10 px-4 text-xs font-bold text-[#7ce6a3]"
              >
                WhatsApp {BUSINESS_LEGAL.whatsappDisplay} වෙත එවන්න
              </a>
            </div>
          </div>

          {/* Founder Promise + CTA #8 */}
          <div className="god-panel god-panel-gold rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div>
              <div className="text-xs font-bold text-[#C8F169] uppercase tracking-wider mb-2">නිර්මාතෘගේ පොරොන්දුව</div>
              <h3 className="font-display text-lg font-bold text-white mb-2">ගෙදර කුස්සියෙන්ම ඔයාගේ සෞඛ්‍යය රකින්න</h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                “මම මේ පද්ධතිය ලංකාවේ හැදුවේ ඔයාගේ පවුලේ කෑම මේසයෙන් ඔයාව ඈත් කරන්න නෙවෙයි. සෑම සැලැස්මක්ම ආරක්ෂණ පරීක්ෂණ {AUDIT_GATE_COUNT}කින් තහවුරු කරලා දෙනවා. දින 30ක් ඇතුළත ඔයා සෑහීමකට පත් නොවුණොත්, සම්පූර්ණ මුදලම ආපසු ලබා දෙනවා.”
              </p>
            </div>
            <div className="mt-5">
              <a
                href="/?start=lk"
                className="god-btn-gold w-full sm:w-auto min-h-[48px] px-6 py-2.5 rounded-xl inline-flex items-center justify-center text-center font-bold text-sm"
              >
                {CTA_LABEL}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 9. THE TWO REELS ══ */}
      <YearEndReels si />

      {/* ── නිතර අසන ප්‍රශ්න ── */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10 border-t border-white/5" id="faq">
        <h2 className="text-center font-display text-xl sm:text-2xl font-bold mb-6">නිතර අසන ප්‍රශ්න</h2>
        <div className="space-y-3">
          {FAQ_SI.map((f) => (
            <details key={f.q} className="god-panel rounded-2xl p-4 group">
              <summary className="font-semibold text-sm cursor-pointer list-none flex justify-between items-center gap-3 py-1">
                {f.q}<span className="text-white/30 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
              </summary>
              <p className="text-xs sm:text-sm text-white/60 leading-relaxed mt-2.5">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ══ 10. FOOTER ══ */}
      <footer className="border-t border-white/5 py-10 pb-28 lg:pb-10 text-center text-[11px] text-white/40 space-y-2 px-4">
        <div className="flex justify-center mb-3"><FounderBrand variant="dark" /></div>
        <div>Plate Architect — ශ්‍රී ලංකාව සඳහා</div>
        <div>
          WHO · NASM ප්‍රමිතීන්ට අනුව · WhatsApp{' '}
          <a href={BUSINESS_LEGAL.whatsappHref} target="_blank" rel="noopener noreferrer" className="font-bold text-[#C8F169] hover:underline">
            {BUSINESS_LEGAL.whatsappDisplay}
          </a>
        </div>
        <div className="text-white/45">
          {BUSINESS_LEGAL.bankName} · {BUSINESS_LEGAL.bankBranchSi} · ගිණුම් අංක {BUSINESS_LEGAL.bankAccount} · {BUSINESS_LEGAL.bankBeneficiary}
        </div>
        <div className="flex flex-wrap justify-center gap-4 pt-1">
          <a href="/privacy" className="hover:text-white/75 inline-block py-2">රහස්‍යතා ප්‍රතිපත්තිය</a>
          <a href="/terms" className="hover:text-white/75 inline-block py-2">සේවා කොන්දේසි</a>
          <a href="/disclaimer" className="hover:text-white/75 inline-block py-2">වෛද්‍ය හා AI දැනුම්දීම</a>
          <a href="/?geo=global" className="hover:text-white/75 inline-block py-2">English</a>
        </div>
        <div>AI මගින් සකස් කරන ලද ආහාර වැඩසටහන් — වෛද්‍ය උපදෙස් නොවේ.</div>
        <div className="text-white/50">{BUSINESS_LEGAL.copyrightLine}</div>
        <div className="text-white/45">{BUSINESS_LEGAL.addressLine}</div>
      </footer>

      <LkStickyCta />
    </div>
  );
}
