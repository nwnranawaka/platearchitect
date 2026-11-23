// /foods/[slug] — food macro teardown (205 pages).
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PseoHeader, PseoFooter, PseoCta } from '@/components/pseo/PseoChrome';
import { getFoodBySlug, allFoods, parseTags, parseList } from '@/lib/pseo';

export const revalidate = 604800;
interface Props { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = await getFoodBySlug(slug).catch(() => null);
  if (!f) return { title: 'Food not found — Plate Architect' };
  return {
    title: `${f.name} — Calories, Protein, Glycemic Index | Plate Architect`,
    description: `${f.name}: ${f.calories} kcal, ${f.protein} g protein, ${f.carbs} g carbs, GI ${f.glycemic_index} per serving. ${f.clinical_summary.slice(0, 110)}`,
    alternates: { canonical: `/foods/${slug}` },
    openGraph: { title: `${f.name} nutrition profile`, description: `${f.calories} kcal · ${f.protein} g protein · GI ${f.glycemic_index}`, images: ['/og-banner.jpg'], type: 'article' },
  };
}

export default async function FoodPage({ params }: Props) {
  const { slug } = await params;
  const f = await getFoodBySlug(slug).catch(() => null);
  if (!f) notFound();
  const tags = parseTags(f.clinical_tags_json);
  const ingredients = parseList(f.key_ingredients_json);
  const others = (await allFoods().catch(() => [] as never[])).filter((x) => x.slug !== slug).slice(0, 8);
  return (
    <div className="god-root min-h-[100dvh] text-white/85">
      <PseoHeader />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-[11px] uppercase tracking-widest text-[#C8F169] font-bold mb-2">{f.category}</div>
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

        <div className="mt-6 flex flex-wrap gap-1.5">
          {tags.map((t) => <span key={t} className="rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#C9F5DB]">{t}</span>)}
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-white/50">{f.thermal_nature} · {f.heritage_region.replace(/_/g, ' ')}</span>
        </div>

        {ingredients.length > 0 && (
          <div className="mt-6">
            <h2 className="font-display text-lg font-bold mb-2">What goes in it</h2>
            <div className="flex flex-wrap gap-1.5">{ingredients.map((i) => <span key={i} className="rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-xs text-white/55">{i}</span>)}</div>
          </div>
        )}

        <div className="mt-8">
          <h2 className="font-display text-lg font-bold mb-2">Make it your plan</h2>
          <p className="text-white/50 text-sm leading-relaxed">Portions of {f.name} scaled to your exact body numbers — inside a free 7-day plan verified by 29 clinical gates.</p>
        </div>
        <div className="mt-4"><PseoCta /></div>

        <div className="mt-10">
          <h3 className="font-semibold text-sm text-white/60 mb-2">Compare {f.name} with</h3>
          <div className="flex flex-wrap gap-1.5">
            {others.map((o) => (
              <Link key={o.slug} href={`/compare/${slug}-vs-${o.slug}`}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/55 hover:text-white hover:border-[#C8F169]/40 transition-colors">
                {f.name.split(' ')[0]} vs {o.name.split(' ').slice(0, 3).join(' ')}
              </Link>
            ))}
          </div>
        </div>
      </article>
      <PseoFooter />
    </div>
  );
}
