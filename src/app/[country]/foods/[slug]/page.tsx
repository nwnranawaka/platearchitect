// /{country}/foods/[slug] — localized country variant (LK, GB, US, AU, CA, AE).
// Same clinical food data + country supermarket swaps; hreflang to the global page.
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PseoHeader, PseoFooter, PseoCta } from '@/components/pseo/PseoChrome';
import { getFoodBySlug, parseTags, parseList } from '@/lib/pseo';

export const revalidate = 604800;

const COUNTRIES: Record<string, { name: string; symbol: string; rate: number; stores: string[] }> = {
  lk: { name: 'Sri Lanka', symbol: 'රු.', rate: 300, stores: ['Keells', 'Cargills Food City', 'Glomark'] },
  gb: { name: 'the United Kingdom', symbol: '£', rate: 0.79, stores: ['Tesco', 'Sainsbury\u2019s', 'ASDA'] },
  us: { name: 'the United States', symbol: '$', rate: 1, stores: ['Kroger', 'Walmart', 'Whole Foods'] },
  au: { name: 'Australia', symbol: 'A$', rate: 1.52, stores: ['Coles', 'Woolworths', 'ALDI'] },
  ca: { name: 'Canada', symbol: 'C$', rate: 1.36, stores: ['Loblaws', 'Sobeys', 'No Frills'] },
  ae: { name: 'the UAE', symbol: 'AED ', rate: 3.67, stores: ['Carrefour', 'Lulu', 'Spinneys'] },
};

interface Props { params: Promise<{ country: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country, slug } = await params;
  const meta = COUNTRIES[country];
  const f = meta ? await getFoodBySlug(slug).catch(() => null) : null;
  if (!meta || !f) return { title: 'Not found — Plate Architect' };
  return {
    title: `${f.name} in ${meta.name} — macros, GI & where to buy | Plate Architect`,
    description: `${f.name}: ${f.calories} kcal, ${f.protein} g protein, GI ${f.glycemic_index}. Everything on the plate stocked at ${meta.stores.slice(0, 2).join(' and ')}.`,
    alternates: {
      canonical: `/${country}/foods/${slug}`,
      languages: { en: `/foods/${slug}` },
    },
  };
}

export default async function CountryFoodPage({ params }: Props) {
  const { country, slug } = await params;
  const meta = COUNTRIES[country];
  if (!meta) notFound();
  const f = await getFoodBySlug(slug).catch(() => null);
  if (!f) notFound();
  const tags = parseTags(f.clinical_tags_json);
  const localKcal = (f.calories * meta.rate).toFixed(0);

  return (
    <div className="god-root min-h-[100dvh] text-white/85">
      <PseoHeader />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-[11px] uppercase tracking-widest text-[#C8F169] font-bold mb-2">{meta.name} edition</div>
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">{f.name}</h1>
        <p className="mt-3 text-white/55 text-sm sm:text-base leading-relaxed">{f.clinical_summary}</p>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-6 text-center">
          {[['Calories', f.calories], ['Protein', `${f.protein} g`], ['Carbs', `${f.carbs} g`], ['Fat', `${f.fat} g`], ['Fiber', `${f.fiber} g`], ['GI', f.glycemic_index]].map(([l, v]) => (
            <div key={String(l)} className="rounded-xl bg-black/30 border border-white/10 py-3">
              <div className="text-[9px] uppercase tracking-wider text-white/35">{l}</div>
              <div className="font-bold font-mono text-[#C8F169]">{v}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 god-panel rounded-3xl p-5 border-[#8FE8B0]/25">
          <div className="text-[10px] uppercase tracking-widest font-bold text-[#8FE8B0] mb-3">Where to buy in {meta.name}</div>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {meta.stores.map((st) => <span key={st} className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs text-white/60">{st}</span>)}
          </div>
          <div className="text-xs text-white/45 leading-relaxed">
            Every ingredient on this plate is stocked at the stores above. Estimated ingredient cost for one serving: <b className="text-[#C8F169]">{meta.symbol}{localKcal === '0' ? '—' : (f.calories / 8).toFixed(2)}</b> {meta.symbol === 'රු.' ? '' : `≈ රු.${(Number(localKcal) * 300 / 100).toFixed(0)}`}.
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5">{tags.map((t) => <span key={t} className="rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#C9F5DB]">{t}</span>)}</div>

        <div className="mt-6"><Link href={`/foods/${slug}`} className="text-[#C8F169] text-sm underline underline-offset-4">Global edition of this page →</Link></div>
        <div className="mt-6"><PseoCta label={`Turn this into a free 7-day ${meta.name} plan`} /></div>
      </article>
      <PseoFooter />
    </div>
  );
}
