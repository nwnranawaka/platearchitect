'use client';

// ═══════════════════════════════════════════════════════════════
// LANDING (/) — Founder Year-End Special (29 Nov 2026 redesign)
// Strict 10-section order (A4):
//   1 Hero · 2 Smart Plate simulator · 3 29-point safety check ·
//   4 Heat ladder · 5 Family Multiplier · 6 Who is this for? ·
//   7 Pricing · 8 Voices from the table · 9 Two reels · 10 Footer.
// Zero popups, zero seat counters, zero jargon above the fold.
// ═══════════════════════════════════════════════════════════════
import { Button } from '@/components/ui/button';
import {
  Check, Droplets, Flame, HeartHandshake, MessageCircle, ShieldCheck, Users,
} from 'lucide-react';
import FounderBrand from './FounderBrand';
import LandingPlateDemo from './LandingPlateDemo';
import LandingPricing from './LandingPricing';
import StickyMobileCta from './StickyMobileCta';
import { ScrollProgress, CinemaHero } from './cinema/CinemaHero';
import { YearEndCountdownBar, YearEndReels } from './YearEndBlocks';
import { BUSINESS_LEGAL, LANDING_ASSETS } from '@/lib/year-end-offer';
import { AUDIT_GATE_COUNT, COUNTRY_COUNT, RECIPE_COUNT, SL_RECIPE_COUNT } from '@/lib/audit-meta';

interface Props {
  onStart: () => void;
  onResume?: () => void;
  hasPaidSession: boolean;
}

const AUDIENCE_CARDS = [
  {
    src: LANDING_ASSETS.audienceOfficeWoman,
    title: 'The busy office woman',
    desc: 'Long desk hours, packed lunchboxes, and afternoon energy slumps — balanced around your home rice and curries without needing a gym.',
    alt: 'Office woman eating a home-cooked lunchbox with rice and curry at her desk',
  },
  {
    src: LANDING_ASSETS.audienceParents,
    title: 'Parents & older adults',
    desc: 'Gentle portion adjustments for red rice, dhal, fish and greens — supporting steady blood sugar, blood pressure and cholesterol without strange foods.',
    alt: 'Sri Lankan parents smiling over a balanced home-cooked rice and curry meal',
  },
  {
    src: LANDING_ASSETS.audienceBusyMan,
    title: 'Anyone who quit the gym',
    desc: 'Tried strict boiled chicken charts and stopped after two weeks? Enjoy regular home cooking in honest serving sizes you can keep for life.',
    alt: 'Man enjoying a portioned home-cooked Sri Lankan rice and fish curry plate',
  },
  {
    src: LANDING_ASSETS.audienceFamily,
    title: 'Whole families',
    desc: 'Cook one shared kitchen pot cleanly for everyone at the table — each person gets their own right-sized spoonfuls.',
    alt: 'Multi-generation family happily sharing a meal around one home dining table',
  },
] as const;

const PAIN_VOICES = [
  '“I eat rice three times a day and I thought that was the problem.”',
  '“Every diet app wants me to buy imported foods and cook separately from my family.”',
  '“I quit the gym after two weeks because rigid meal plans never match a real work week.”',
  '“I want clear numbers on everyday home cooking — not guessing calories all day.”',
] as const;

export default function Landing({ onStart, onResume, hasPaidSession }: Props) {
  return (
    <div className="god-root min-h-[100dvh]">
      <ScrollProgress />

      {/* ── ANNOUNCEMENT — Founder Year-End Special countdown to 31 Dec 2026 (no seat counter) ── */}
      <YearEndCountdownBar si={false} />

      {/* ── NAV ── */}
      <header className="god-safe-top sticky top-0 z-30 border-b border-white/5 bg-black/45 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FounderBrand variant="dark" />
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-white/55">
            <a href="#smart-plate" className="hover:text-white transition-colors py-2">Smart Plate</a>
            <a href="#safety" className="hover:text-white transition-colors py-2">29-Point Check</a>
            <a href="#pricing" className="hover:text-white transition-colors py-2">Pricing</a>
            <a href="#reels" className="hover:text-white transition-colors py-2">Reels</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            {hasPaidSession && onResume && (
              <Button onClick={onResume} size="sm" className="god-btn-ghost rounded-lg h-10">
                Open Dashboard
              </Button>
            )}
            <a href="/lk" className="text-xs text-white/50 hover:text-white transition-colors px-2 py-2">
              Sri Lanka
            </a>
            <a href="/?login=1" className="text-xs font-semibold text-white/70 hover:text-white transition-colors px-2 py-2">
              Log in
            </a>
            <Button onClick={onStart} size="sm" className="god-btn-gold rounded-lg h-10 px-3 sm:px-4 font-semibold">
              Take the free quiz
            </Button>
          </div>
        </div>
      </header>

      {/* ══ 1. HERO ══ */}
      <CinemaHero onStart={onStart} />

      {/* ══ 2. SMART PLATE SIMULATOR ══ */}
      <LandingPlateDemo si={false} />

      {/* ══ 3. THE 29-POINT SAFETY CHECK ══ */}
      <section id="safety" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/5">
        <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-10 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 god-shimmer" />
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/40 bg-[#8FE8B0]/10 px-3.5 py-1 text-xs font-bold text-[#C9F5DB] mb-4">
                <ShieldCheck className="h-3.5 w-3.5" /> {AUDIT_GATE_COUNT}-point safety check
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-black tracking-tight">
                Checked before it ever hits your table
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/70 leading-relaxed">
                Every plan passes a {AUDIT_GATE_COUNT}-point safety check (WHO / NASM / ACSM standards, pace band 0.25–1.0% per week, 7,700 kcal ≈ 1 kg) — verifying allergies, protein minimums, and safe daily targets across {RECIPE_COUNT} dishes ({SL_RECIPE_COUNT} Sri Lankan dishes, {COUNTRY_COUNT} markets, 90+ cuisines) and 8 optional vital signals.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              {[
                { k: 'WHO / NASM / ACSM', d: 'Pace band 0.25–1.0% body weight per week · 7,700 kcal ≈ 1 kg.' },
                { k: 'Allergies & conditions', d: 'Safe filtering across peanuts, dairy, seafood, PCOS & digestive needs.' },
                { k: '8 vital signals', d: 'Sleep, energy slumps, body heat, mood & stress factored in gently.' },
                { k: 'Sri Lanka context', d: 'NCDs cause 83% of deaths (WHO 2018); adult diabetes 23% (SLHAS 2018–19, up from 14.3%), pre-diabetes 30.5%, hypertension ~35% (STEPS 2021).' },
              ].map((row) => (
                <div key={row.k} className="rounded-2xl border border-white/10 bg-black/35 p-4">
                  <div className="font-semibold text-[#C8F169] mb-1">{row.k}</div>
                  <div className="text-white/55 text-xs leading-relaxed">{row.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 4. HEAT LADDER / WEATHER HYDRATION ══ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-white/5">
        <div className="god-panel rounded-3xl p-6 sm:p-10">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8FE8B0] mb-3">
                <Droplets className="h-4 w-4" /> Heat ladder · weather hydration
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight">
                Hot days need extra water — automatically
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/60 leading-relaxed">
                When your local forecast climbs, your daily water target steps up right alongside it (+0.4 L at 29°C, +1.0 L at 33°C) and light cooling home dishes move higher in your menu.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { temp: '29°C', add: '+0.4 L', note: 'Warm day boost' },
                { temp: '31°C', add: '+0.7 L', note: 'Midday heat' },
                { temp: '33°C', add: '+1.0 L', note: 'Peak heat day' },
              ].map((step) => (
                <div key={step.temp} className="rounded-2xl border border-white/12 bg-black/40 p-4">
                  <div className="text-xs font-bold text-white/50">{step.temp}</div>
                  <div className="font-display text-2xl sm:text-3xl font-black text-[#C8F169] my-1 tabular-nums">{step.add}</div>
                  <div className="text-[11px] text-white/45">{step.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 5. FAMILY MULTIPLIER ══ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/5">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="grid grid-cols-2 gap-3">
            <div className="relative rounded-3xl overflow-hidden border border-white/10">
              <img
                src={LANDING_ASSETS.lifestyleWoman}
                alt="Woman smiling while eating a colorful balanced plate of home-cooked Sri Lankan rice and curry"
                className="w-full aspect-[4/5] object-cover"
                loading="lazy"
              />
            </div>
            <div className="relative rounded-3xl overflow-hidden border border-white/10 mt-6">
              <img
                src={LANDING_ASSETS.lifestyleMan}
                alt="Man checking his meal portions on his phone alongside a fresh plate at home"
                className="w-full aspect-[4/5] object-cover"
                loading="lazy"
              />
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8F169] mb-3">
              <Users className="h-4 w-4" /> Family Multiplier
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-black tracking-tight">
              One shared pot that feeds the whole household
            </h2>
            <p className="mt-4 text-sm sm:text-base text-white/60 leading-relaxed">
              Stop cooking separate diet food for yourself while everyone else eats dinner. Cook one family pot of rice, dhal, curry and greens — and serve everyone in simple household units tailored to each person.
            </p>
            <div className="mt-6 grid sm:grid-cols-3 gap-3 text-xs">
              {[
                { who: 'Shared pot', desc: '1 rice, 2 curries, 1 green mallum — cooked once' },
                { who: 'Household units', desc: 'Measured by serving spoon (≈ 90 g cooked rice)' },
                { who: 'Different goals', desc: 'Fat loss, energy or gentle cholesterol balance together' },
              ].map((card) => (
                <div key={card.who} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="font-bold text-white mb-1">{card.who}</div>
                  <div className="text-white/50 leading-relaxed">{card.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 6. WHO IS THIS FOR? ══ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/5">
        <div className="text-center mb-10">
          <div className="text-[11px] uppercase tracking-[0.22em] text-[#8FE8B0] font-bold mb-2">Built for real homes</div>
          <h2 className="font-display text-2xl sm:text-4xl font-black tracking-tight">Who is this for?</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {AUDIENCE_CARDS.map((card) => (
            <div key={card.title} className="god-panel rounded-3xl overflow-hidden flex flex-col border-white/10">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={card.src} alt={card.alt} className="w-full h-full object-cover" loading="lazy" />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display font-bold text-base text-white">{card.title}</h3>
                <p className="mt-2 text-xs text-white/55 leading-relaxed">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══ 7. PRICING (FOUNDER YEAR-END SPECIAL) ══ */}
      <LandingPricing onStart={onStart} />

      {/* ══ 8. VOICES FROM THE TABLE + FOUNDERS' WALL + FOUNDER PROMISE ══ */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/5">
        <div className="text-center mb-10">
          <div className="text-[11px] uppercase tracking-[0.22em] text-[#C8F169] font-bold mb-2">Honest voices · zero fake reviews</div>
          <h2 className="font-display text-2xl sm:text-4xl font-black tracking-tight">Voices from the table</h2>
          <p className="mt-2 text-xs sm:text-sm text-white/50">
            Unattributed words people tell us before joining — why traditional diets broke down for them:
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {PAIN_VOICES.map((quote) => (
            <div key={quote} className="god-panel rounded-2xl p-5 flex flex-col justify-between border-white/10">
              <p className="text-sm text-white/80 leading-relaxed italic">{quote}</p>
              <div className="mt-4 text-[10px] uppercase tracking-wider text-white/35 font-semibold">
                Shared before joining
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* Founders' Wall invitation */}
          <div className="god-panel rounded-3xl p-6 sm:p-7 border-[#8FE8B0]/30 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#8FE8B0] uppercase tracking-wider mb-3">
                <MessageCircle className="h-4 w-4" /> Founders&apos; Wall invitation
              </div>
              <h3 className="font-display text-xl font-bold text-white">Real members, real plates</h3>
              <p className="mt-2 text-sm text-white/60 leading-relaxed">
                We never publish invented names, fake towns, or artificial before-and-after results. As real Year-End members follow their plans, you are warmly invited to share your honest kitchen experience on WhatsApp for our upcoming Founders&apos; Wall.
              </p>
            </div>
            <div className="mt-5">
              <a
                href={`${BUSINESS_LEGAL.whatsappHref}?text=${encodeURIComponent("Hi! I'd like to share my experience for the PlateArchitect Founders' Wall.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#25D366]/10 px-4 text-xs font-bold text-[#7ce6a3] hover:bg-[#25D366]/20 transition-colors"
              >
                <MessageCircle className="h-4 w-4" /> Share on WhatsApp {BUSINESS_LEGAL.whatsappDisplay}
              </a>
            </div>
          </div>

          {/* First-person Founder Promise */}
          <div className="god-panel god-panel-gold rounded-3xl p-6 sm:p-7 relative overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-x-0 top-0 h-0.5 god-shimmer" />
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#C8F169] uppercase tracking-wider mb-3">
                <HeartHandshake className="h-4 w-4" /> My promise as founder
              </div>
              <h3 className="font-display text-xl font-bold text-white">Built around the kitchen you already have</h3>
              <p className="mt-2 text-sm text-white/70 leading-relaxed">
                “I built PlateArchitect in Sri Lanka because good nutrition should never force you out of your family&apos;s dining table. Every plan runs through our {AUDIT_GATE_COUNT}-point safety check before you see a meal — and if you don&apos;t love it within 30 days, message us and we refund you in full.”
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-white/45 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#C8F169]" /> 24 questions · about 4 minutes
              </span>
              <Button onClick={onStart} className="god-btn-gold h-11 px-5 rounded-xl text-sm font-bold">
                Take the free quiz
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 9. THE TWO REELS ══ */}
      <YearEndReels si={false} />

      {/* ══ 10. FOOTER ══ */}
      <footer className="border-t border-white/5 py-12 pb-28 sm:pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-3">
          <div className="flex items-center justify-center mb-3">
            <FounderBrand variant="dark" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/45">
            <a href="/privacy" className="hover:text-white transition-colors py-2">Privacy Policy</a>
            <a href="/terms" className="hover:text-white transition-colors py-2">Terms of Service</a>
            <a href="/disclaimer" className="hover:text-white transition-colors py-2">Medical &amp; AI Disclaimer</a>
            <a href="/lk" className="hover:text-white transition-colors py-2">Sri Lanka (LK)</a>
          </div>
          <p className="text-xs text-white/55">
            WhatsApp:{' '}
            <a href={BUSINESS_LEGAL.whatsappHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#C8F169] hover:underline">
              {BUSINESS_LEGAL.whatsappDisplay}
            </a>{' '}
            · Bank transfer: {BUSINESS_LEGAL.bankName}, {BUSINESS_LEGAL.bankBranchEn} · Account {BUSINESS_LEGAL.bankAccount} · Beneficiary {BUSINESS_LEGAL.bankBeneficiary}
          </p>
          <p className="text-[11px] text-white/30 leading-relaxed max-w-2xl mx-auto">
            Plans are generated and verified by our {AUDIT_GATE_COUNT}-point safety check for general wellness information only — not medical advice, diagnosis, or treatment. Consult a qualified healthcare professional before changing your diet.
          </p>
          <div className="pt-2 text-xs text-white/45">{BUSINESS_LEGAL.copyrightLine}</div>
          <div className="text-xs text-white/40">{BUSINESS_LEGAL.addressLine}</div>
        </div>
      </footer>

      <StickyMobileCta onStart={onStart} />
    </div>
  );
}
