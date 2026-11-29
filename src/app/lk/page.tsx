// V3: recorded product video (Sinhala) + visitor plate demo
import HowItWorksVideo from '@/components/ai-diet/HowItWorksVideo';
import LandingPlateDemo from '@/components/ai-diet/LandingPlateDemo';
import SiLang from '@/components/ai-diet/SiLang';
import type { Metadata } from 'next';
import { LK_MONTHLY, LK_LIFETIME, LAUNCH, ANNUAL, formatLkr, LKR_PER_USD, colomboStamp } from '@/lib/pricing';
import { launchOfferState } from '@/lib/scarcity';
import { RECIPE_COUNT } from '@/lib/audit-meta';
import { CINEMA, GALLERY } from '@/lib/cinema-images';
import LkScarcityBar from './scarcity-bar';
import LkStickyCta from './sticky-cta';
import LkSocialRow from './social-row';
import LaunchPopup from '@/components/ai-diet/LaunchPopup';
import FounderBrand from '@/components/ai-diet/FounderBrand';

// The founder-flash pricing card reads the SERVER window state per request.
export const dynamic = 'force-dynamic';

const OG_TITLE = 'Plate Architect — බඩගින්නේ ඉන්නේ නැතුව ගෙදර බත් පිඟානෙන්ම බඩ බස්සමු';
const OG_DESC =
  'ඕට්ස් කාලා එපා වෙලාද? ජිම් නොයා, ගෙදර උයන බත්, පරිප්පු සහ මාළු පිඟානෙන්ම බඩේ තෙල් දියකරගන්න. මිනිත්තු 2ක නොමිලේ ඇගයීම ආරම්භ කරන්න.';

export const metadata: Metadata = {
  title: { absolute: OG_TITLE },
  description: OG_DESC,
  alternates: {
    canonical: '/lk',
    languages: { en: '/', 'si-LK': '/lk' },
  },
  // AUDIT 2026-11 (Phase 3.6): /lk previously inherited the ENGLISH root
  // og:* tags (og:locale en_US, og:url /) — now localized for si-LK.
  openGraph: {
    type: 'website',
    url: '/lk',
    siteName: 'Plate Architect',
    locale: 'si_LK',
    alternateLocale: ['en_US'],
    title: OG_TITLE,
    description: OG_DESC,
    images: [{ url: '/og-banner.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: OG_TITLE,
    description: OG_DESC,
    images: ['/og-banner.jpg'],
  },
};

const STEPS = [
  { n: '01', t: 'ප්‍රශ්න 24කට උත්තර දෙන්න', d: 'ඔබේ ඉලක්කය, නගරය, ව්‍යායාම, නින්ද, ආතතිය සහ සෞඛ්‍ය සලකුණු 8ක් — මිනිත්තු 4ක් පමණයි.' },
  { n: '02', t: 'AI ඔබේ වැඩසටහන සකසයි', d: 'NASM ප්‍රමිතියේ ගණිතයෙන් කැලරි සහ මැක්‍රෝ ඉලක්ක, ඔබේ නගරයේ කාලගුණයට සමමුහුර්තව, ඔබේ කැමැත්තට ගැළපෙන ආහාරවලින්.' },
  { n: '03', t: 'පරීක්ෂණ 29කින් තහවුරු කර ඇත', d: 'සෑම දිනකම කැලරි සීමා, ප්‍රෝටීන් ආරක්ෂක පරාස, ඇලර්ජි පරීක්ෂාව සහ ක්‍රම ලේඛන ගණිතය — ඔබට ලැබෙන්නේ තහවුරු කළ වැඩසටහනක් පමණි.' },
];

const PILLARS = [
  { t: 'AI Metabolic Architect', d: 'NASM ප්‍රමිතියේ ගණිතයෙන් ඔබේ BMR → TDEE → ඉලක්ක ගණනය කර, ඔබේ නගරයේම ගන්න පුළුවන් ආහාරවලින් සෑම දිනක්ම සකසයි.' },
  { t: 'ස්වාධීන ආරක්ෂණ පරීක්ෂක (Safety Auditor)', d: 'වෙනම, නිදහස් AI පෝෂණ විභාගකරුවෙක් සෑම දිනක්ම ආරක්ෂක හා නිරවද්‍යතා පරීක්ෂණ 29කින් පරීක්ෂා කරයි — වැඩසටහන ඔබට ලැබෙන්න කලින්.' },
  { t: 'දනික ජීව අනුවර්තකය (Adaptive Bio-Coach)', d: 'සජීවී කාලගුණ සමමුහුර්තය, නින්ද හා ආතති දැනුම, සෞඛ්‍ය සලකුණු 8 — ඔබේ ශරීරය වෙනස් වන විට වැඩසටහනත් ඒ අනුව වෙනස් වේ.' },
];

const SIGNALS = [
  { t: 'ශක්තිය අඩු වීම', d: 'දවසේ මධ්‍යහ්නයේ ඇතිවන මහන්සිය — රුධිර සීනි චලනය අනුව ආහාර සකසයි.' },
  { t: 'මනෝභාවය', d: 'ඔබ කන දේ ඔබේ හැඟීම්වලට රසායනික බලපෑමක් ඇති කරයි.' },
  { t: 'ශරීර උණුසුම', d: 'ඔබ උණුසුම්ද සීතලද? කාලගුණය සමඟ ඒකාබද්ධ කර ආහාර තෝරයි.' },
  { t: 'ආහාර ජීර්ණය', d: 'ඉදිමීම, ගිනි දැවීම — නිශ්ශබ්දව වැඩසටහන නිවැරදි කරයි.' },
  { t: 'විෂ ප්‍රමාණය', d: 'මත්පැන්, දුම්වැටි, ප්‍රතිසාධන අවශ්‍යතාව — ආහාරයෙන්ම ප්‍රතිකාර කරයි.' },
  { t: 'රෝගී තත්ත්ව', d: 'PCOS, කොලෙස්ටරෝල්, තයිරොයිඩ්, රුධිර අඩුබව — වැඩසටහන ඔබේ ශරීරයට ගැළපෙන ලෙස හැඩ ගසයි.' },
  { t: 'ප්‍රතිශක්තිය', d: 'එන්නත් සතියකදී? සුවය ලැබෙන කාලයේ කැලරි අඩු කිරීම නවතයි.' },
  { t: 'ආශාවන්', d: 'රසවත් දේවලට ඇතිවන තණ්හා — දඬුවම් නොමැතිව කලින් කලට සලසයි.' },
];

const AUDIT_CHIPS = [
  'අවම ආරක්ෂිත කැලරි සීමාව (No Starvation Floor)', 'ඇලර්ජි පරීක්ෂාව', 'මැක්‍රෝ ගණිත ඔප්පු කිරීම',
  'ආහාර විලාස පැවරුම', 'කීටෝ කාබෝහයිඩ්‍රේට් සීමාව', 'ප්‍රෝටීන් ආරක්ෂක පරාසය',
  'උයන කාල ගැළපීම', 'AI සමාලෝචනය',
];

const FAQ = [
  { q: 'ලංකාවේදීම ගන්න පුළුවන් ආහාර විතරද?', a: 'ඔබේ කැමැත්ත අනුව — ඇගයීමේදී දේශීය (කොළ කැඳ, කිරිබත්, පරිප්පු, අම්බුල් තියල්), මිශ්‍ර හෝ බටහිර ආහාර විලාසය තෝරාගන්න. වැඩසටහන ලැබුණාට පස්සේත් ඕනෑම ආහාරයක් තව එකකට මාරු කරගන්න පුළුවන්.' },
  { q: 'මාසිකව අත්හැරිය හැකිද?', a: 'ඔව් — එක් ක්ලික් එකකින්, ඕනෑම වෙලාවක. දින 7ක් ඇතුළත මුදල් ආපසු ලැබේ.' },
  { q: 'මේ වෛද්‍ය උපදෙස්ද?', a: 'නැත. සාමාන්‍ය පෝෂණ තොරතුරු පමණි — AI මගින් සකස් කර පරීක්ෂණ 29කින් තහවුරු කර ඇත. රෝගී තත්ත්වයක් ඇත්නම් වෛද්‍යවරයාගෙන් අසන්න.' },
  { q: 'ගෙවීම් කොහොමද?', a: 'ඩෙබිට් හෝ ක්‍රෙඩිට් කාඩ්පතකින් (ඩොලර් වලින් — රු 3,280 ≈ US$9.99), නැත්නම් Sampath Bank බැංකු මාරුවෙන්. Stripe ආරක්ෂිත ගෙවීම් පද්ධතිය භාවිත වේ.' },
];

const MARQUEE = [
  'කොළ කැඳ', 'කිරිබත්', 'පරිප්පු', 'අම්බුල් තියල්', 'පොල් සම්බල්', 'රොටී', 'මුරුංගා කොළ',
  'කුකුල් මස් කරි', 'පිට්ටු', 'කොත්තු', 'දිවුල්', 'සුවඳැල් බත්', 'තිබ්බටු', 'කොස්', 'වටක්කා', 'ලුණු මිරිස්',
];

export default async function LkLanding() {
  // Server-truth founder-flash state — the pricing card below switches to
  // the රු 14,900 campaign price ONLY when the window is genuinely open,
  // and reverts automatically. No client trust, no fake timers.
  const offer = await launchOfferState().catch(() => ({ live: false, scheduled: false, startsAt: null, endsAt: null, seatsLeft: LAUNCH.spots }));
  return (
    <div className="god-root min-h-[100dvh]" lang="si" style={{ fontFamily: "'Noto Sans Sinhala', 'Nirmala UI', 'Iskoola Pota', system-ui, sans-serif" }}>
      <SiLang />
      <LkScarcityBar />

      {/* header */}
      <header className="god-safe-top sticky top-0 z-20 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FounderBrand variant="dark" />
            <div className="text-[10px] text-white/35 hidden sm:block">🇱🇰 ශ්‍රී ලංකාව සඳහා</div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="/?geo=global" className="hidden sm:inline-block text-xs text-white/40 hover:text-white transition-colors py-3.5">English</a>
            <LkSocialRow />
            <a href="/?login=1&start=lk" className="inline-flex min-h-[36px] items-center text-xs text-white/60 hover:text-white transition-colors">පිවිසෙන්න</a>
            <a href="/?start=lk" className="god-btn-gold rounded-lg h-10 px-3 sm:px-4 flex items-center text-sm font-semibold">ආරම්භ කරන්න</a>
          </div>
        </div>
      </header>

      {/* ── cinematic hero — same 2880px art as the EN funnel ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={CINEMA.hero} alt="" aria-hidden className="w-full h-full object-cover god-kenburns" fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#07180F]/78 via-[#07180F]/62 to-[#07180F]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,rgba(7,24,15,0.82),rgba(7,24,15,0.28))]" />
        </div>
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-16 sm:pt-28 sm:pb-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/30 bg-black/40 backdrop-blur-sm px-4 py-1.5 text-xs font-semibold text-[#C8F169] mb-6">
            🇱🇰 ගෙදර උයන බත් සහ වෑංජන වලින්ම බඩේ තෙල් බස්සන AI තාක්ෂණය
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] [text-shadow:0_2px_40px_rgba(0,0,0,0.65)]">
            බඩගින්නේ මැරෙන්නේ නැතුව,<br />
            <span className="god-text-gold">ගෙදර බත් පිඟානෙන්ම</span> බඩ බස්සන්න
          </h1>
          <p className="mt-6 text-white/70 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
            ඩයට් එකට ඕට්ස් සහ තම්බපු එළවළු කාලා එපා වෙලාද? දහවල් 2:00ට එන නිදිමත සහ මහන්සියෙන් හෙම්බත් වෙලාද?
            ජිම් වලට නොයා, ඔබ ගෙදර උයන බත්, පරිප්පු, මාළු සහ එළවළු වල ප්‍රමාණයන් ඔබේ ශරීරයට ගැළපෙන ලෙස AI මගින් සකසා ගන්න.
          </p>
          <div id="assessment-cta" className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="/?start=lk" className="god-btn-gold rounded-2xl h-14 px-10 flex items-center font-bold text-base shadow-[0_0_30px_rgba(200,241,105,0.4)]">
              නොමිලේ මිනිත්තු 2ක ඇගයීම ආරම්භ කරන්න →
            </a>
            <div className="text-xs text-white/50">මිනිත්තු 2යි · කාඩ්පතක් අවශ්‍ය නැත · 100% නොමිලේ</div>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-white/45">
            <span>✓ බඩගින්නේ සිටීමක් නැත</span>
            <span>✓ ජිම් යාම අනිවාර්ය නොවේ</span>
            <span>✓ පෝෂණ විශේෂඥ ප්‍රමිතියෙන් පරීක්ෂා කළ ආහාර ප්‍රමාණ</span>
            <span>✓ වට්ටෝරු {RECIPE_COUNT}ක් — ශ්‍රී ලාංකික සහ බටහිර</span>
          </div>
        </div>
        {/* ඔබේ නගරයම මෙනුවේ — cuisine marquee */}
        <div className="relative border-y border-white/5 bg-black/55 backdrop-blur-sm py-3 overflow-hidden">
          <div className="god-marquee flex w-max items-center gap-8 text-xs text-white/45 whitespace-nowrap">
            {[...MARQUEE, ...MARQUEE].map((dish, i) => (
              <span key={i} className="flex items-center gap-8">
                <span className="font-medium tracking-wide">{dish}</span>
                <span className="h-1 w-1 rounded-full bg-[#C8F169]/50" aria-hidden />
              </span>
            ))}
          </div>
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#07180F] to-transparent" />
          <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#07180F] to-transparent" />
          <div className="absolute inset-x-0 -top-9 text-center">
            <span className="text-[10px] text-white/30 font-bold">ඔබේ නගරයේම ආහාරවලින් සකසයි</span>
          </div>
        </div>
      </section>

      {/* ── පෙර්සනා පේන කාඩ්පත් — office workers / senior parents / gym dropouts ── */}
      <section className="py-14 border-t border-white/5">
        <div className="text-center mb-10">
          <div className="text-[11px] text-[#C8F169] font-bold uppercase tracking-wider mb-2">ඔබට ගැළපෙන විසඳුම</div>
          <h2 className="font-display text-2xl sm:text-4xl font-bold">සාම්ප්‍රදායික ඩයට් ක්‍රම වලින් ඔබව නිදහස් කරන ක්‍රමය</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-6">
          <div className="god-panel rounded-3xl p-6 border-white/10 hover:border-[#C8F169]/40 transition-colors">
            <div className="text-2xl mb-3">👩‍💼</div>
            <h3 className="font-bold text-lg text-white mb-2">කාර්යාල සේවිකාවන් සහ හෝමෝන අසමතුලිතතා (PCOS)</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              ජිම් යන්න ගෙදරින් හෝ සහකරුගෙන් අවසර නැද්ද? පැය 9ක් පුටුවේ ඉඳලා බඩ ඉදිරියට ඇවිත්ද?
              කිසිදු ජිම් එකකට නොයා, ඔබේ කාර්යාල ලන්ච් බොක්ස් එකේ බත් සහ වෑංජන නිවැරදි ප්‍රමාණයට සකසාගෙන හෝමෝන සමතුලිත කරගන්න.
            </p>
            <div className="mt-4 text-xs font-semibold text-[#C8F169]">✓ ජිම් අවශ්‍ය නැත · 100% ගෙදර කෑම</div>
          </div>

          <div className="god-panel rounded-3xl p-6 border-white/10 hover:border-[#C8F169]/40 transition-colors">
            <div className="text-2xl mb-3">❤️</div>
            <h3 className="font-bold text-lg text-white mb-2">වැඩිහිටි දෙමාපියන් සහ සන්ධි/කොලෙස්ටරෝල් ගැටලු</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              අම්මගේ කොලෙස්ටරෝල් සහ සීනි වැඩිවෙලා, දණහිස් අමාරුව නිසා ඇවිදින්නත් බැරිව බඩගින්නේ දුක් විඳිනවද?
              අම්මා ආස පරිප්පු, බත් සහ මාළු හොදි සමඟම කොලෙස්ටරෝල් පාලනය කරන ආරක්ෂිත ආහාර සැලැස්මක් අම්මට තෑගි කරන්න.
            </p>
            <div className="mt-4 text-xs font-semibold text-[#C8F169]">✓ සන්ධි වලට බරක් නැත · හෘද සෞඛ්‍යය සුරකියි</div>
          </div>

          <div className="god-panel rounded-3xl p-6 border-white/10 hover:border-[#C8F169]/40 transition-colors">
            <div className="text-2xl mb-3">📋</div>
            <h3 className="font-bold text-lg text-white mb-2">ජිම් ගිහින් සති 2න් අත්හැරපු අයට</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              ජිම් වල දෙන පොදු කොළ කෑලි වල තියෙන තම්බපු චිකන් සහ ඕට්ස් කාලා එපා වෙලා සන්ධිත් අමාරු කරගත්තද?
              ආහාර ප්‍රතිශත 90%ක් බලපාන සිරුරේ බර අඩු කරගැනීමට, ඔබේ සාමාන්‍ය ගෙදර බත් පිඟාන නිවැරදි කරගන්න.
            </p>
            <div className="mt-4 text-xs font-semibold text-[#C8F169]">✓ තුවාල අවදානම් නැත · රසවත් පෝෂණය</div>
          </div>
        </div>
      </section>

      {/* ── එකම මුට්ටිය — Family Kitchen multiplier ── */}
      <section className="py-14 border-t border-white/5">
        <div className="god-panel rounded-3xl p-8 max-w-4xl mx-auto border-[#C8F169]/30 relative overflow-hidden">
          <div className="text-center mb-6">
            <span className="text-[10px] font-bold text-[#0A2415] bg-[#C8F169] rounded-full px-3 py-1 uppercase tracking-wide">Family Multiplier</span>
            <h3 className="font-display text-2xl sm:text-3xl font-black mt-3">එකම මුට්ටියේ උයලා, මුළු පවුලම නිරෝගී වෙමු</h3>
            <p className="text-sm text-white/60 mt-2 max-w-xl mx-auto">
              ඔබට වෙනම, අම්මට වෙනම, තාත්තට වෙනම උයන්න අවශ්‍ය නැත. ගෙදර උයන එකම පරිප්පු, බත් සහ මාළු හොදි මුට්ටියෙන් එක් එක් කෙනාට අවශ්‍ය ප්‍රමාණය AI මඟින් මැන දෙයි.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4 text-center">
            <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
              <div className="font-bold text-white text-sm">තාත්තා (අවුරුදු 58)</div>
              <div className="text-xs text-[#8FE8B0] mt-1">කොලෙස්ටරෝල් ආරක්ෂාව · අඩු ලුණු</div>
            </div>
            <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
              <div className="font-bold text-white text-sm">අම්මා (අවුරුදු 52)</div>
              <div className="text-xs text-[#8FE8B0] mt-1">හෝමෝන සමතුලිතතාව · බඩේ තෙල් දියකිරීම</div>
            </div>
            <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
              <div className="font-bold text-white text-sm">දියණිය / පුතා</div>
              <div className="text-xs text-[#8FE8B0] mt-1">PCOS පාලනය · දවස පුරා සක්‍රීය ශක්තිය</div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* ── AI board — cinematic portrait ── */}
        <section className="py-14 sm:py-16">
          <div className="text-center mb-10">
            <div className="text-[11px] text-[#8FE8B0]/70 font-bold mb-3">විසඳුම — අනුකෘතියක් නොවෙයි, බුද්ධියක්</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">ඔබේම <span className="god-text-cyan">AI පෝෂණ මණ්ඩලය</span></h2>
          </div>
          <div className="relative rounded-[2rem] overflow-hidden border border-white/10 mb-8 shadow-[0_30px_90px_-25px_rgba(0,0,0,0.85)]">
            <img src={CINEMA.board} alt="ඔබේ AI පෝෂණ මණ්ඩලය — AI Metabolic Architect, Safety Auditor, Adaptive Bio-Coach" className="w-full aspect-[21/9] object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/92 via-[#07180F]/30 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6">
              <div className="text-[10px] text-[#8FE8B0] font-bold mb-1">බුද්ධියන් තිදෙනෙක්, එක් වැඩසටහනක්</div>
              <div className="font-display font-bold text-lg sm:text-xl">එය ඔබේ වැඩසටහන ලියනවා විතරක් නොවෙයි — <span className="god-text-gold">ආරක්ෂා කරයි</span></div>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {PILLARS.map((p) => (
              <div key={p.t} className="god-panel rounded-2xl p-5 text-left">
                <h3 className="font-bold mb-1.5">{p.t}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{p.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* how it works */}
        <section className="py-12 border-t border-white/5" id="how">
          <h2 className="text-center font-display text-2xl sm:text-3xl font-bold mb-10">එය ක්‍රියා කරන ආකාරය</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {STEPS.map((s) => (
              <div key={s.n} className="god-panel rounded-2xl p-5">
                <div className="font-display text-3xl font-black god-text-gold">{s.n}</div>
                <h3 className="font-bold mt-2 mb-1.5">{s.t}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 8 signals — cinematic showcase ── */}
        <section className="py-14 border-t border-white/5">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
              <img src={CINEMA.signals} alt="ඔබේ ශරීරයේ ජීව සලකුණු 8ේ AI දෘශ්‍යකරණය" className="w-full aspect-[16/10] object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07180F]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-5 right-5">
                <div className="text-[10px] text-[#8FE8B0] font-bold mb-1">ගැඹුරු සෞඛ්‍ය පරීක්ෂණය</div>
                <div className="text-sm text-white/75 leading-snug">සලකුණු 8 × සජීවී කාලගුණය → එක් උපාය මාර්ගයක්</div>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8FE8B0]/70 font-bold mb-3">පුහුණුකරුවෙකු ලෙස ශරීරය කියවයි</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">සාමාන්‍ය apps අසන්නේ නැති <span className="god-text-cyan">සලකුණු 8</span></h2>
              <p className="mt-4 text-white/50 text-sm leading-relaxed">
                සෑම සලකුණක්ම ඔබේ වැඩසටහනේ පෝෂක ප්‍රමුඛතා, ආහාර වේලාවන් සහ ක්‍රමෝපායන් වෙනස් කරයි — මනෝභාවයට, පරිවෘත්තීයට, ප්‍රතිශක්තියට ගැළපෙන ආහාර.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 mt-6">
                {SIGNALS.map((s) => (
                  <div key={s.t} className="god-panel rounded-2xl p-3.5">
                    <div className="font-semibold text-sm">{s.t}</div>
                    <div className="text-xs text-white/40 leading-relaxed mt-0.5">{s.d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── audit spotlight — trust anchor ── */}
        <section className="py-14 border-t border-white/5" id="audit">
          <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-10 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/8 px-4 py-1.5 text-xs text-[#C9F5DB] font-semibold mb-5">
                  AI විභාග යන්ත්‍රය — අපේ අනන්‍ය වාසිය
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-black leading-tight">
                  අනෙක් apps <span className="text-white/40">හදනවා</span>.<br />අපේ එක <span className="god-text-gold">ඔප්පු කරයි</span>.
                </h2>
                <p className="mt-5 text-white/50 text-sm leading-relaxed">
                  සෑම වැඩසටහනක්ම කේතයෙන්ම ක්‍රියාත්මක වන පරීක්ෂණ 29කින් සමත් විය යුතුයි — කැලරි සීමා, ආරක්ෂිත බිම්,
                  ප්‍රෝටීන් පරාස, ඇලර්ජි පර්යාය නාම, මැක්‍රෝ ගණිතය — ඉන් පසු නිදහස් AI පෝෂණ සමාලෝචකයෙක්
                  සතිය සමාලෝචනය කරයි. දෝෂ හමු වුවහොත් නිවැරදි කර — නැත්නම් දිනම නැවත සකසයි.
                  විභාග වාර්තාව ඔබටම ලැබේ.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
                  {AUDIT_CHIPS.map((chip) => (
                    <span key={chip} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-white/55">{chip}</span>
                  ))}
                </div>
              </div>
              <div className="relative rounded-3xl overflow-hidden border border-white/10">
                <img src={CINEMA.audit} alt="AI විභාග යන්ත්‍රය — එක් වැඩසටහනක් ඔබට ලැබෙන්න කලින් තහවුරු කරයි" className="w-full aspect-[16/10] object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center gap-2">
                  <span className="text-[#C8F169]">🛡️</span>
                  <span className="text-xs font-semibold text-white/80">ඔබේ තිරයට ලැබෙන්න කලින්ම තහවුරු කර ඇත</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── food gallery — one day, engineered ── */}
        <section className="py-14 border-t border-white/5">
          <div className="text-center mb-10">
            <div className="text-[11px] text-[#C8F169]/80 font-bold mb-3">එක් දිනක්, ඉංජිනේරුමය ලෙස</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">මෙයයි <span className="god-text-gold">වැඩසටහනට අනුකූල</span> ආහාර දිස්වන්නේ</h2>
            <p className="mt-4 text-white/50 text-sm max-w-2xl mx-auto leading-relaxed">
              දුක් විඳින ආහාර නොවේ — ඔබේ මිලදී ගන්නා තැනින්ම, සෑම සංඛ්‍යාවක්ම ඔබේ ඉලක්කවලට ගණනය කර තහවුරු කළ තැටි.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
            {GALLERY.map((g, i) => (
              <div key={g.slot} className="group relative rounded-[1.75rem] overflow-hidden border border-white/10">
                <img src={g.src} alt={['උදේ ආහාරය — ප්‍රෝටීන් බහුල (High Protein) — ', 'දවල් ආහාරය — මධ්‍යහ්න මහන්සියට එරෙහිව', 'රාත්‍රී ආහාරය — නින්දේදී ප්‍රතිසාධනය'][i]} loading="lazy"
                  className="w-full aspect-[4/5] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between">
                  <span className="rounded-full border border-[#C8F169]/40 bg-black/55 backdrop-blur-sm px-3 py-1 text-[11px] font-bold text-[#C8F169] tabular-nums">{g.slot}</span>
                  <span className="rounded-full border border-[#8FE8B0]/35 bg-black/55 backdrop-blur-sm px-3 py-1 text-[10px] font-bold text-[#C9F5DB]">විභාගිතයි</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <h3 className="font-display font-bold text-lg leading-snug">
                    {['උදේ මහන්සිය නැති කරන උදේ ආහාරය', 'දවසේ මහන්සියට එරෙහීව සකසන දවස් ආහාරය', 'නින්දේදී සුවය දෙන රාත්‍රී ආහාරය'][i]}
                  </h3>
                  <p className="text-white/55 text-xs leading-relaxed mt-1.5">
                    {['ප්‍රෝටීන් බහුල (High Protein), ඔබේ ප්‍රාදේශීය කඩේවලින්ම — දවසේ පුරා ශක්තිය රඳා තබයි.',
                      'ව්‍යුහගත කාබෝහයිඩ්‍රේට්, ඇත්ත තන්තු — දවසේ පස්වරුවේ මහන්සියක් නැත.',
                      'රාත්‍රී මාංශපේශී ප්‍රතිසාධනය (Muscle Recovery) — හෝටල් තැටියක් වගේ, ගෙදර කුස්සියේ ලේසියෙන්.'][i]}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── AUDIT Phase 3.14: recorded demo + interactive calculator now sit
           BEFORE pricing (mirrors the EN landing order) instead of trailing
           after the footer ── */}
        <HowItWorksVideo si />
        <LandingPlateDemo si />

        {/* pricing */}
        <section className="py-12 border-t border-white/5" id="pricing">
          <div className="text-center mb-10">
            <div className="text-[11px] text-[#C8F169] font-bold mb-2">ආරම්භක මිල ගණන්</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">ශ්‍රී ලාංකිකයන් සඳහා විශේෂ මිල</h2>
            <p className="text-sm text-white/40 mt-2">ආරම්භක ස්ථාන නිම වූ පසු මෙම මිලෙන් නැවත නොලැබේ — මිල ජීවිත කාලයටම අගුළු කර ඇත.</p>
          </div>
          {offer.scheduled && (
            <div className="god-panel rounded-2xl p-4 max-w-3xl mx-auto mb-4 text-center text-sm text-white/70">
              🎬 ආරම්භක ෆ්ලෑෂ් — ජීවන කාලීන මිල <b className="text-[#C8F169]">{formatLkr(LAUNCH.lkr)}</b> (පළමු {LAUNCH.spots}ට) {offer.startsAt ? colomboStamp(offer.startsAt) : ''} ට ආරම්භ වේ.
            </div>
          )}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            <div className="god-panel rounded-3xl p-6 border-[#8FE8B0]/30">
              <div className="text-xs font-bold text-[#C9F5DB] uppercase">ආරම්භක සාමාජිකත්වය</div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-4xl font-black">{formatLkr(LK_MONTHLY.lkr)}</span>
                <span className="text-white/35 text-sm">/මාසය</span>
                <span className="ml-auto text-white/25 line-through text-sm">{formatLkr(LK_MONTHLY.listLkr)}</span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-white/60">
                <li>✓ දින 7ක සම්පූර්ණ වැඩසටහන + වට්ටෝරු</li>
                <li>✓ පරීක්ෂණ 29ක විභාග සහතිකය</li>
                <li>✓ ආහාර මාරු කිරීම + දෛනික උපදේශක</li>
                <li>✓ ඕනෑම වෙලාවක අත්හැරිය හැක</li>
              </ul>
              <a href="/?start=lk" className="mt-5 block text-center rounded-xl border border-[#8FE8B0]/40 bg-[#8FE8B0]/10 py-3 font-semibold text-[#C9F5DB] hover:bg-[#8FE8B0]/20 transition-colors">ආරම්භ කරන්න</a>
            </div>
            {/* ── චැම්පියන් වාර්ෂික (2026-11) — අවුරුදු 1ක්, එක් ගෙවීමක් ── */}
            <div className="god-panel rounded-3xl p-6 border-[#C8F169]/40 relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
              <div className="text-xs font-bold text-[#C8F169] uppercase">චැම්පියන් වාර්ෂික</div>
              <div className="mt-1 text-[10px] font-bold text-[#0A2415] bg-[#C8F169] rounded-full px-2 py-0.5 inline-block mt-1">වඩාත්ම ජනප්‍රියයි</div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-4xl font-black god-text-gold">{formatLkr(ANNUAL.lkr)}</span>
                <span className="text-white/35 text-sm">/වසරකට</span>
                <span className="ml-auto text-white/25 line-through text-sm">{formatLkr(ANNUAL.listLkr)}</span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-white/60">
                <li>✓ මාසිකව රු {ANNUAL.perMonthLkr.toLocaleString('en-US')} වැනි — මාසික මිලට වඩා {ANNUAL.savingsPct}% අඩුයි</li>
                <li>✓ පරීක්ෂණ 29ක විභාග සහතිකය</li>
                <li>✓ ආහාර මාරු කිරීම + දෛනික උපදේශක</li>
                <li>✓ ඕනෑම වෙලාවක අත්හැරිය හැක</li>
              </ul>
              <a href="/?start=lk" className="god-btn-gold mt-5 block text-center rounded-xl py-3 font-bold">වාර්ෂික මිල අගුලු ගන්න</a>
            </div>
            {offer.live ? (
              // AUDIT Phase 2/3.1: while the founder flash is genuinely open,
              // the lifetime card shows the CAMPAIGN price (රු 14,900) with
              // the real deadline — never the රු 98,150 standard price.
              // 2026-11-23: direct-response reframe — 85% launch discount.
              <div className="god-panel god-panel-gold rounded-3xl p-6 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
                <div className="flex items-center gap-2 text-xs font-bold text-[#C8F169] uppercase">
                  85% Launch Discount · Lifetime Access (එක් වරක් ගෙවීම — දිනකට රු 40ක් වැනි මුදලක්)
                  <span className="ml-auto normal-case tracking-normal text-[10px] font-semibold text-white/50">පළමු {LAUNCH.spots}ට පමණයි</span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-black god-text-gold">{formatLkr(LAUNCH.lkr)}</span>
                  <span className="text-white/35 text-sm">එක් වරක්</span>
                  <span className="ml-auto text-white/25 line-through text-sm">{formatLkr(LK_LIFETIME.lkr)}</span>
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#C8F169]">එකම එක වරක් පමණක් ගෙවන්න — මාසික ගාස්තු නැත (දිනකට රු 40ක් වැනි මුදලක්)</div>
                <ul className="mt-4 space-y-2 text-sm text-white/60">
                  <li>✓ ජීවිත කාලයටම සම්පූර්ණ ප්‍රවේශය (මාසික ගෙවීම් කිසිවිටෙක නැත)</li>
                  <li>✓ වට්ටෝරු 810+ (ශ්‍රී ලාංකික සහ බටහිර)</li>
                  <li>✓ දින 30ක 100% මුදල් ආපසු ගෙවීමේ සහතිකය</li>
                  <li>✓ Sampath Bank බැංකු මාරුවෙන් ගෙවීමේ පහසුකම</li>
                </ul>
                <p className="mt-3 text-[11px] text-white/40 leading-relaxed">
                  ඉතිරි ස්ථාන {offer.seatsLeft}/{LAUNCH.spots} · අවසන්: {offer.endsAt ? colomboStamp(offer.endsAt) : '—'}
                  <br />ෆ්ලෑෂ් අවසන් වූ පසු මිල නැවත {formatLkr(LK_LIFETIME.lkr)} වේ.
                </p>
                <a href="/?start=lk&offer=launch" className="god-btn-gold mt-4 block text-center rounded-xl py-3 font-bold">ආරම්භක මිල අගුළු ගන්න</a>
              </div>
            ) : (
              <div className="god-panel god-panel-gold rounded-3xl p-6 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
                <div className="flex items-center gap-2 text-xs font-bold text-[#C8F169] uppercase">
                  ජීවිත කාලිකය
                  <span className="ml-auto normal-case tracking-normal text-[10px] font-semibold text-white/50">හොඳම අගය</span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-black god-text-gold">{formatLkr(LK_LIFETIME.lkr)}</span>
                  <span className="text-white/35 text-sm">එක් වරක්</span>
                  <span className="ml-auto text-white/25 line-through text-sm">{formatLkr(LK_LIFETIME.listLkr)}</span>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-white/60">
                  <li>✓ සියල්ල ඉහත — සදාකාලිකවම</li>
                  <li>✓ අනාගත සියලු අංග නොමිලේ</li>
                  <li>✓ නැවත ගෙවීම් නැත</li>
                </ul>
                <a href="/?start=lk" className="god-btn-gold mt-5 block text-center rounded-xl py-3 font-bold">ජීවිත කාලික සාමාජිකත්වය ලබා ගන්න</a>
              </div>
            )}
          </div>
          <p className="text-center text-[11px] text-white/30 mt-4">
            * ගෙවීම් ඩොලර් වලින් සිදු වේ (රු 3,280 ≈ US$9.99 · රු 25,900 ≈ US$79 · රු 98,150 ≈ US$299 — 1 USD ≈ රු {LKR_PER_USD}). ඩෙබිට් හෝ ජාත්‍යන්තර කාඩ්පත් භාවිත කළ හැක. දින 30ක මුදල් ආපසු ලබා දේ.
          </p>
          <div className="god-panel rounded-2xl p-5 max-w-3xl mx-auto mt-5 text-sm">
            <div className="flex items-center gap-2 font-semibold mb-2">🏦 කාඩ්පතක් නැතිද? බැංකු මාරුවෙන් ගෙවන්න</div>
            <p className="text-white/55 leading-relaxed">
              Sampath Bank · Geniuzlab · කිරුළපොන ශාඛාව · ගිණුම් අංක <b className="text-white/80 tabular-nums">1117 1400 4889</b> (Business Savings) වෙත
              මුදල මාරු කර, Ref ලෙස ඔබේ email ලියා, receipt screenshot එක
              WhatsApp <b className="text-white/80">+94 72 956 7777</b> අංකයට එවන්න — පැය 24ක් ඇතුළත ඔබේ ගිණුම upgrade වේ.
            </p>
            <a
              href="https://wa.me/94729567777?text=Hi!%20Here's%20my%20bank-transfer%20slip%20for%20Plate%20Architect.%20My%20Ref%20email%3A%20"
              target="_blank" rel="noopener noreferrer"
              data-wa-slip="1"
              className="mt-3 flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 font-bold text-black transition-transform hover:scale-[1.01]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a12 12 0 0 1-4.9-3.1 10 10 0 0 1-2-3.3c-.2-.7 0-1.3.3-1.7l.6-.7c.2-.2.5-.2.7-.2h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1 1.4 1.7 1.9.5.4 1 .7 1.6.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.3.4.5.1.3 0 .8-.1 1Z"/></svg>
              Slip එක WhatsApp අංකයට එවන්න — one click
            </a>
          </div>
        </section>

        {/* faq */}
        <section className="py-12 border-t border-white/5" id="faq">
          <h2 className="text-center font-display text-2xl font-bold mb-8">නිතර අසන්නා ප්‍රශ්න</h2>
          <div className="max-w-3xl mx-auto space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="god-panel rounded-2xl p-4 group">
                <summary className="font-semibold cursor-pointer list-none flex justify-between items-center gap-3 py-3.5">
                  {f.q}<span className="text-white/30 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
                </summary>
                <p className="text-sm text-white/55 leading-relaxed mt-3">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* final cta — app in real life */}
        <section className="relative overflow-hidden rounded-[2rem] my-12">
          <div className="absolute inset-0">
            <img src={CINEMA.appLife} alt="" aria-hidden className="w-full h-full object-cover opacity-30 god-kenburns" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#07180F] via-[#07180F]/72 to-[#07180F]/92" />
          </div>
          <div className="relative max-w-3xl mx-auto px-6 py-20 text-center">
            <h2 className="font-display text-2xl sm:text-4xl font-black leading-tight [text-shadow:0_2px_40px_rgba(0,0,0,0.7)]">
              ඔබේ ශරීරය අද්විතීයයි.<br />ඔබේ වැඩසටහනත් <span className="god-text-gold">ඔප්පු කළ</span> එකක් විය යුතුයි.
            </h2>
            <p className="mt-5 text-white/55 text-sm leading-relaxed max-w-xl mx-auto">
              මිනිත්තු හතරක ප්‍රශ්නාවලියකින් පසු — පරීක්ෂණ 29කින් තහවුරු කළ දින 7ක වැඩසටහනක්, ඔබේ නගරයේම ආහාරවලින්,
              දිනපතා උපදේශකයෙක් සමඟ.
            </p>
            <a href="/?start=lk" className="god-btn-gold inline-flex mt-8 rounded-2xl h-14 px-6 sm:px-10 items-center font-bold text-sm sm:text-base text-center max-w-full">ඇගයීම ආරම්භ කරන්න →</a>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-white/40">
              <span>✓ ඇගයීම නොමිලේ</span>
              <span>✓ දින 30ක මුදල් ආපසු ලබා දේ</span>
              <span>✓ එක් ක්ලික් එකකින් අත්හැරිය හැක</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-8 text-center text-[11px] text-white/30 space-y-2">
        <div>Plate Architect — ශ්‍රී ලංකාව සඳහා</div>
        <div>WHO · NASM ප්‍රමිතීන්ට අනුව · උපකාරයට WhatsApp <a href="https://wa.me/94729567777" target="_blank" rel="noopener noreferrer" className="font-bold text-white/50 hover:text-white/80">+94 72 956 7777</a></div>
        <div className="flex justify-center gap-4">
          <a href="/privacy" className="hover:text-white/60 inline-block py-3.5">රහස්‍යතා ප්‍රතිපත්තිය</a>
          <a href="/terms" className="hover:text-white/60 inline-block py-3.5">සේවා කොන්දේසි</a>
          <a href="/disclaimer" className="hover:text-white/60 inline-block py-3.5">වෛද්‍ය හා AI දැනුම්දීම</a>
          <a href="/?geo=global" className="hover:text-white/60 inline-block py-3.5">English</a>
        </div>
        <div>AI මගින් සකස් කරන ලද ආහාර වැඩසටහන් — වෛද්‍ය උපදෙස් නොවේ.</div>
        <div>© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
        <div>Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
      </footer>

      <LaunchPopup region="lk" ctaHref="/?login=1&start=lk" />
      <LkStickyCta />
    </div>
  );
}
