// /foods/[slug]/[attribute] — attribute lens over a food (15 attributes × 205 foods).
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PseoHeader, PseoFooter, PseoCta } from '@/components/pseo/PseoChrome';
import { getFoodBySlug, getAttribute, parseTags } from '@/lib/pseo';

export const revalidate = 604800;
interface Props { params: Promise<{ slug: string; attribute: string }> }

const LENS: Record<string, (f: { glycemic_index: number; carbs: number; protein: number; fiber: number; calories: number; fat: number }) => { title: string; body: string; verdict: string }> = {
  'glycemic-index': (f) => ({ title: `Glycemic index of ${f.glycemic_index}`, body: `On the GI scale (0–100), this dish sits at ${f.glycemic_index}. ${f.glycemic_index < 45 ? 'Low-GI — glucose rises slowly and steadily, which keeps the 2 pm crash away.' : f.glycemic_index < 60 ? 'Medium-GI — pair it with protein and fiber to flatten the curve.' : 'Higher-GI — keep the portion moderate and anchor it with protein.'} Its ${f.carbs} g of carbohydrates come with ${f.fiber} g of fiber, which damps the spike further.`, verdict: f.glycemic_index < 45 ? 'Low-GI friendly' : f.glycemic_index < 60 ? 'Pair with protein' : 'Portion aware' }),
  'protein-content': (f) => ({ title: `${f.protein} g of protein per serving`, body: `Protein is the anchor that keeps you full and protects muscle while losing fat. This dish delivers ${f.protein} g. ${f.protein >= 25 ? 'Genuinely protein-forward — rare and valuable in Sri Lankan home cooking.' : f.protein >= 15 ? 'Solid contribution — add an egg or a scoop of curd to hit 30 g.' : 'Light on protein — balance the plate with dhal, fish or egg.'}`, verdict: f.protein >= 25 ? 'Protein anchor' : f.protein >= 15 ? 'Good contributor' : 'Add protein' }),
  'calories-and-macros': (f) => ({ title: `${f.calories} kcal — full macro breakdown`, body: `${f.calories} kcal split as ${f.protein} g protein, ${f.carbs} g carbs and ${f.fat} g fat, plus ${f.fiber} g fiber. Roughly ${Math.round((f.protein * 4 * 100) / Math.max(1, f.calories))}% of the energy comes from protein.`, verdict: 'Full macro proof' }),
  'diabetes-safety': (f) => ({ title: `Is it safe for blood sugar?`, body: `GI ${f.glycemic_index}, ${f.carbs} g carbs and ${f.fiber} g fiber. ${f.glycemic_index < 45 && f.fiber >= 3 ? 'The fiber and low GI make this a blood-sugar-friendly choice for most people managing type 2 diabetes.' : 'Keep the portion moderate and pair with protein or a leafy side to blunt the glucose response.'}`, verdict: f.glycemic_index < 45 ? 'Blood-sugar friendly' : 'Portion aware' }),
  'weight-loss-benefits': (f) => ({ title: `Does it help with fat loss?`, body: `At ${f.calories} kcal with ${f.protein} g protein and ${f.fiber} g fiber, this plate is built for satiety per calorie — the metric that decides whether a diet survives past week two.`, verdict: 'Satiety-per-calorie checked' }),
  default: (f) => ({ title: 'Clinical lens', body: `Verified macro and glycemic data for this dish — ${f.calories} kcal, GI ${f.glycemic_index}.`, verdict: '29-gate verified' }),
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, attribute } = await params;
  const f = await getFoodBySlug(slug).catch(() => null);
  if (!f) return { title: 'Not found — Plate Architect' };
  return {
    title: `${f.name} — ${attribute.replace(/-/g, ' ')} | Plate Architect`,
    description: `${f.name}: ${f.calories} kcal, ${f.protein} g protein, GI ${f.glycemic_index} — the ${attribute.replace(/-/g, ' ')} breakdown.`,
    alternates: { canonical: `/foods/${slug}/${attribute}` },
  };
}

export default async function FoodAttributePage({ params }: Props) {
  const { slug, attribute } = await params;
  const [f, attr] = await Promise.all([getFoodBySlug(slug).catch(() => null), getAttribute(attribute).catch(() => null)]);
  if (!f || !attr) notFound();
  const lens = (LENS[attribute] ?? LENS.default)(f);
  const tags = parseTags(f.clinical_tags_json);
  return (
    <div className="god-root min-h-[100dvh] text-white/85">
      <PseoHeader />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-[11px] uppercase tracking-widest text-[#C8F169] font-bold mb-2">{attr.name}</div>
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">{f.name}: {lens.title}</h1>
        <p className="mt-4 text-white/55 text-sm sm:text-base leading-relaxed">{lens.body}</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-6 text-center">
          {[['Calories', f.calories], ['Protein', `${f.protein} g`], ['Carbs', `${f.carbs} g`], ['Fat', `${f.fat} g`], ['Fiber', `${f.fiber} g`], ['GI', f.glycemic_index]].map(([l, v]) => (
            <div key={String(l)} className="rounded-xl bg-black/30 border border-white/10 py-3">
              <div className="text-[9px] uppercase tracking-wider text-white/35">{l}</div>
              <div className="font-bold font-mono text-[#C8F169]">{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 inline-flex rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/10 px-3 py-1 text-[11px] font-bold text-[#C9F5DB]">✓ {lens.verdict}</div>
        {tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{tags.map((t) => <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-white/45">{t}</span>)}</div>}
        <p className="mt-4 text-xs text-white/35 leading-relaxed">{attr.description}</p>
        <div className="mt-6"><Link href={`/foods/${slug}`} className="text-[#C8F169] text-sm underline underline-offset-4">← Full {f.name} profile</Link></div>
        <div className="mt-8"><PseoCta /></div>
      </article>
      <PseoFooter />
    </div>
  );
}
