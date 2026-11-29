import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { RUNNER, LK_MONTHLY, formatLkr } from '@/lib/pricing';
import { JOG_COOKIE, parseJogValue } from '@/lib/jog-offer';
import JogOfferBar from './JogOfferBar';
import CalorieTeaser from './CalorieTeaser';

export const metadata: Metadata = {
  title: { absolute: 'Runner\'s Plate — දිවීමේ පථයේ විශේෂ මිල · රු 990/මාසය' },
  description:
    'ඔබේ දිවීමට ගැලපෙන AI ආහාර වැඩසටහම — ලංකාවේ ආහාරවලින්ම, පරීක්ෂණ 29කින් තහවුරු කළ. පළමු දිවිගෙන 500ට රු 990/මාසය — ජීවිත කාලයටම.',
  robots: { index: false, follow: false }, // QR campaign page — keep SEO on / and /lk
};

const STEPS = [
  { n: '01', t: 'මිනිත්තු 4ක් පමණයි', d: 'ඔබේ ඉලක්කය, නගරය, දිවීමේ රටාව, නින්ද සහ සෞඛ්‍ය සලකුණු 8කට උත්තර දෙන්න.' },
  { n: '02', t: 'AI දිවිගෙන පිඟාව සකසයි', d: 'NASM ප්‍රමිතියේ ගණිතයෙන් ඔබේ කැලරි හා ප්‍රෝටීන් ඉලක්ක, ඔබේ නගරයේ කාලගුණයට සමමුහුර්තව.' },
  { n: '03', t: 'පරීක්ෂණ 29කින් තහවුරු වේ', d: 'සෑම දිනකම කැලරි සීමා, ප්‍රෝටීන් ආරක්ෂක පරාස, ඇලර්ජි පරීක්ෂාව — වැඩසටහම ඔබට ලැබෙන්නේ තහවුරු කළ පසුව පමණි.' },
];

const FAQ = [
  { q: 'ලංකාවේදීම ගන්න පුළුවන් ආහාර විතරද?', a: 'ඔව් — කොළ කැඳ, කිරිබත්, පරිප්පු වගේ දේශීය ආහාරවලින් හෝ මිශ්‍ර/බටහිර විලාසයකින්. වැඩසටහන ලැබුණාට පස්සේත් ඕනෑම ආහාරයක් වෙනතකට මාරු කරගන්න පුළුවන්.' },
  { q: 'රු 990 මිල ගැලවෙන්නේ කවදාද?', a: 'QR එක scan කළ මොහොතේ සිට පැය 24ක්. ඒ ඇතුළත ගිණුම හදලා ගෙවුවොත් රු 990 මිල ජීවිත කාලයටම අගුළු වේ. පළමු දිවිගෙන 500ට පමණි.' },
  { q: 'ගෙවීම් කොහොමද?', a: 'ඩෙබිට්/ක්‍රෙඩිට් කාඩ්පතකින් (Stripe ආරක්ෂිතව) නැත්නම් Sampath Bank බැංකු මාරුවෙන් රු 990 පිටින්ම — receipt එක WhatsApp +94 72 956 7777 අංකයට යැව්වොත් ප්‍රමාණවත්.' },
  { q: 'මේ වෛද්‍ය උපදෙස්ද?', a: 'නැත — සාමාන්‍ය පෝෂණ තොරතුරු පමණි, AI විසින් සකස් කර පරීක්ෂණ 29කින් තහවුරු කර ඇත. රෝගී තත්ත්වයක් ඇත්නම් වෛද්‍යවරයාගෙන් අසන්න.' },
];

const TRACK_NAMES: Record<string, string> = { KDW: 'කඩවත' };

function trackLabel(track: string): string {
  const base = track.replace(/[0-9]+$/, '');
  return TRACK_NAMES[base] ?? 'දිවීමේ පථය';
}

export default async function JogLanding() {
  const jar = await cookies();
  const jog = parseJogValue(jar.get(JOG_COOKIE)?.value);
  const place = jog ? trackLabel(jog.track) : 'දිවීමේ පථය';
  const startHref = '/?start=lk&src=jog' + (jog ? `&t=${encodeURIComponent(jog.track)}` : '');
  const waText = encodeURIComponent('Runner මිල ගැන අහන්න හදනවා (jog page)');

  return (
    <div
      className="god-root min-h-screen"
      lang="si"
      style={{ fontFamily: "'Noto Sans Sinhala', 'Nirmala UI', 'Iskoola Pota', system-ui, sans-serif" }}
    >
      {/* header */}
      <header className="sticky top-0 z-20 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#C8F169] to-[#7CB23D] flex items-center justify-center font-black text-black">A</div>
            <div>
              <div className="font-bold text-sm">Runner&apos;s <span className="god-text-gold">Plate</span></div>
              <div className="text-[10px] text-white/35">🏃 {place} දිවීමේ පථය සඳහා</div>
            </div>
          </div>
          <a href={startHref} className="god-btn-gold rounded-lg h-9 px-4 flex items-center text-sm font-semibold">
            ආරම්භ කරන්න
          </a>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-[#C8F169]/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 pb-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/40 bg-[#C8F169]/8 px-4 py-1.5 text-xs text-[#C8F169] font-semibold mb-6">
            🏃 {place} දිවිගෙන ඥාතීන්ට විශේෂ මිලක් · පැය 24ක ලොක් එකක්
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight leading-[1.15]">
            පැය 1 මෙහෙ.<br />
            <span className="god-text-gold">ඉතිරි 23 — ඔබේ පිඟාවෙන්.</span>
          </h1>
          <p className="mt-5 text-white/55 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            ඔබේ දිවීමට ගැලපෙන කැලරි සහ ප්‍රෝටීන් ඉලක්ක ගණනය කර, ලංකාවේම ගන්න පුළුවන් ආහාරවලින් —
            කොළ කැඳේ සිට කොත්තු දක්වා — දින 7ක වැඩසටහමක් AI විසින් සකසා, පරීක්ෂණ 29කින් තහවුරු කර ලබා දේ.
          </p>

          {/* price block */}
          <div className="mt-8 god-panel god-panel-gold rounded-3xl p-6 sm:p-8 max-w-xl mx-auto relative overflow-hidden">
            <div className="flex items-baseline justify-center gap-3 flex-wrap">
              <span className="text-white/30 line-through text-xl sm:text-2xl">{formatLkr(LK_MONTHLY.lkr)}</span>
              <span className="font-display text-6xl sm:text-7xl font-black god-text-gold">{formatLkr(RUNNER.lkr)}</span>
              <span className="text-white/45 text-sm">/මාසය</span>
            </div>
            <div className="mt-2 text-sm text-white/60">
              පළමු දිවිගෙන <b className="text-white/85">500</b> දෙනාට — මිල ජීවිත කාලයටම අගුළු කර ඇත
            </div>
            <a href={startHref} className="god-btn-gold rounded-2xl h-14 px-8 mt-6 inline-flex items-center justify-center font-bold text-base">
              නොමිලේ ගිණුමක් හදන්න →
            </a>
            <div className="mt-3 text-[11px] text-white/35">ගිණුම නොමිලේයි · වැඩසටහම ලැබෙන්නේ ගෙවීමෙන් පසුව · ඕනෑම වෙලාවක අත්හැරිය හැක</div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4 flex-wrap text-[11px] text-white/45">
            <span>✓ පරීක්ෂණ 29ක විභාගය</span>
            <span>✓ NASM/WHO ප්‍රමිතිය</span>
            <span>✓ ඔබේ නගරයේ කාලගුණයට සමමුහුර්ත</span>
            <span>✓ දින 30ක මුදල් ආපසු</span>
          </div>
        </div>
      </section>

      {/* ── OFFER BAR: live countdown + honest spots ── */}
      <JogOfferBar locked={!!jog} expiresAt={jog?.exp ?? null} />

      {/* ── CALORIE TEASER — free value before the ask ── */}
      <CalorieTeaser ctaHref={startHref} />

      {/* ── KOTTU MATH ── */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="god-panel rounded-3xl p-6 sm:p-8 text-center">
          <div className="text-xs font-bold tracking-[0.2em] text-[#C9F5DB] uppercase mb-4">ඔබේ දුව්ම දැන්වීමට</div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
              <div className="font-display text-4xl font-black text-[#C9F5DB]">220</div>
              <div className="mt-1 text-sm text-white/60">කි.මී. 3ක් දිව්වාට<br />දැවෙන කැලරි</div>
            </div>
            <div className="rounded-2xl border border-[#C8F169]/30 bg-[#C8F169]/8 p-5">
              <div className="font-display text-4xl font-black god-text-gold">850</div>
              <div className="mt-1 text-sm text-white/60">චීස් කොත්තු පිඟාකක<br />කැලරි ප්‍රමාණය</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
              <div className="font-display text-4xl font-black text-[#C9F5DB]">12<span className="text-lg">km</span></div>
              <div className="mt-1 text-sm text-white/60">ඒ කොත්තු පිඟාව දැවෙන්න<br />දිවිය යුතු දුර</div>
            </div>
          </div>
          <p className="mt-4 text-sm text-white/55">
            දිවීමේ ප්‍රතිඵලය තීරණය වන්නේ පැය 1කින් නෙවෙයි — <b className="text-white/80">ඉතිරි පැය 23න්.</b>
          </p>
          <p className="mt-2 text-[10px] text-white/30">
            ~1 kcal/kg/km (70kg දිවිගෙන); කොත්තු පිඟාවක් 850–1,365 kcal (සේවාදායක ප්‍රමාණය අනුව) — ශ්‍රී ලංකා ආහාර කැලරි දත්ත මත.
          </p>
        </div>
      </section>

      {/* ── 3 STEPS ── */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="font-display text-2xl sm:text-3xl font-black text-center mb-8">මිනිත්තු 4කින් ඔබේ පිඟාව</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {STEPS.map((s) => (
            <div key={s.n} className="god-panel rounded-2xl p-5">
              <div className="font-display text-3xl font-black god-text-gold">{s.n}</div>
              <div className="mt-2 font-bold text-sm">{s.t}</div>
              <div className="mt-1.5 text-xs text-white/45 leading-relaxed">{s.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── PAYMENT ── */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="font-display text-2xl sm:text-3xl font-black text-center mb-3">ගෙවීම් ක්‍රම දෙකක්</h2>
        <p className="text-center text-xs text-white/40 mb-8">ඔබේ රු 990 මිල ලොක් වී ඇත්නම් දෙකෙන්ම රු 990 මිලට ගෙවන්න පුළුවන්</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="god-panel rounded-2xl p-5">
            <div className="text-xs font-bold tracking-widest text-[#C9F5DB] uppercase mb-2">💳 කාඩ්පතකින්</div>
            <div className="text-sm text-white/60 leading-relaxed">
              ඩෙබිට් හෝ ක්‍රෙඩිට් කාඩ්පතකින් — Stripe ආරක්ෂිත ගෙවීම් (Apple Pay · Google Pay).
              ගෙවීම ඩොලර් වලින් සිදු වේ (US$3.02 ≈ රු 990).
            </div>
          </div>
          <div className="god-panel god-panel-gold rounded-2xl p-5">
            <div className="text-xs font-bold tracking-widest text-[#C8F169] uppercase mb-2">🏦 බැංකු මාරුවෙන් — රු 990 පිටින්ම</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-white/60">
              <span className="text-white/35">Account Name</span><b className="text-white/85">Geniuzlab</b>
              <span className="text-white/35">Bank</span><b className="text-white/85">Sampath Bank</b>
              <span className="text-white/35">Account No.</span><b className="text-white/85 tabular-nums">1117 1400 4889</b>
              <span className="text-white/35">Branch</span><b className="text-white/85">Kirulapona</b>
              <span className="text-white/35">Amount</span><b className="text-[#C8F169]">රු 990</b>
              <span className="text-white/35">Ref</span><b className="text-[#C9F5DB]">ඔබේ email</b>
            </div>
            <div className="mt-2 text-[11px] text-white/45">
              Receipt එක WhatsApp <b className="text-white/80">+94 72 956 7777</b> අංකයට යවන්න — පැය 24ක් ඇතුළත upgrade වේ.
            </div>
          </div>
        </div>

        {/* WhatsApp rescue */}
        <div className="mt-6 text-center">
          <a
            href={`https://wa.me/94729567777?text=${waText}`}
            className="inline-flex items-center gap-2 rounded-full border border-[#25D366]/40 bg-[#25D366]/10 px-5 py-2.5 text-sm font-semibold text-[#7ce6a3] hover:bg-[#25D366]/20 transition-colors"
          >
            💬 දැන් වෙලාවක් නැද්ද? WhatsApp කරන්න — මිල ලොක් කරන්න උදව් කරන්නම්
          </a>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="font-display text-2xl font-black text-center mb-6">ගැටලු</h2>
        <div className="space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="god-panel rounded-2xl p-4 group">
              <summary className="text-sm font-semibold cursor-pointer list-none flex items-center justify-between">
                {f.q}
                <span className="text-white/30 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
              </summary>
              <p className="mt-2 text-xs text-white/50 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/5 mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 text-center space-y-2">
          <a href={startHref} className="god-btn-gold rounded-2xl h-14 px-8 inline-flex items-center justify-center font-bold text-base">
            රු 990 මිල ලොක් කරගෙන ආරම්භ කරන්න →
          </a>
          <p className="text-[10px] text-white/30 leading-relaxed max-w-xl mx-auto pt-2">
            වැඩසටහම් AI මගින් සකස් කර පරීක්ෂණ 29කින් තහවුරු කර ඇත — මෙය වෛද්‍ය උපදෙස් නොවේ. නිවැරදි තොරතුරු සඳහා{' '}
            <a href="/disclaimer" className="underline underline-offset-2 hover:text-white/50">වෛද්‍ය නිවේදනය</a> ·{' '}
            <a href="/terms" className="underline underline-offset-2 hover:text-white/50">නියමයන්</a> ·{' '}
            <a href="/privacy" className="underline underline-offset-2 hover:text-white/50">රහස්‍යතාව</a> බලන්න.
          </p>
          <div className="text-[10px] text-white/25">Plate Architect · platearchitect.com · ශ්‍රී ලංකාව සඳහා</div>
          <div className="text-[11px] text-white/35">© 2026 Geniuzlab. PlateArchitect is a product of Geniuzlab, Sri Lanka.</div>
          <div className="text-[11px] text-white/30">Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka</div>
        </div>
      </footer>
    </div>
  );
}
