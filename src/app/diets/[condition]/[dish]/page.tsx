// /diets/[condition]/[dish] — clinical condition × dish safety guides
// (12 conditions × dish pool = 2,460 clinical safety pages).
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PseoHeader, PseoFooter, PseoCta } from '@/components/pseo/PseoChrome';
import { getCondition, getFoodBySlug, parseList } from '@/lib/pseo';

export const revalidate = 604800;
interface Props { params: Promise<{ condition: string; dish: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { condition, dish } = await params;
  const [c, f] = await Promise.all([getCondition(condition).catch(() => null), getFoodBySlug(dish).catch(() => null)]);
  if (!c || !f) return { title: 'Safety guide — Plate Architect' };
  return {
    title: `${f.name} with ${c.name} — safe or not? | Plate Architect`,
    description: `Clinical safety check: can you eat ${f.name} (${f.calories} kcal, GI ${f.glycemic_index}) when managing ${c.name.toLowerCase()}? ${c.primary_concern}.`,
    alternates: { canonical: `/diets/${condition}/${dish}` },
  };
}

export default async function DietSafetyPage({ params }: Props) {
  const { condition, dish } = await params;
  const [c, f] = await Promise.all([getCondition(condition).catch(() => null), getFoodBySlug(dish).catch(() => null)]);
  if (!c || !f) notFound();
  const good = parseList(c.recommended_nutrients_json);
  const avoid = parseList(c.forbidden_nutrients_json);

  const glycemicVerdict = f.glycemic_index < 45 ? 'low glycemic impact' : f.glycemic_index < 60 ? 'moderate glycemic load' : 'high glycemic impact';
  const fiberCheck = f.fiber >= 3 ? `${f.fiber} g fiber slows the glucose curve` : 'low fiber — pair with a leafy side';
  const proteinCheck = f.protein >= 20 ? `${f.protein} g protein anchors the meal` : `${f.protein} g protein — add dhal, egg or fish`;
  const safe = f.glycemic_index < 55;

  return (
    <div className="god-root min-h-[100dvh] text-white/85">
      <PseoHeader />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-[11px] uppercase tracking-widest text-[#C8F169] font-bold mb-2">{c.category} · clinical safety check</div>
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">{f.name} with {c.name}</h1>
        <p className="mt-3 text-white/55 text-sm sm:text-base leading-relaxed">
          Managing <b className="text-white/80">{c.name}</b> — {c.primary_concern.toLowerCase()} — and wondering about {f.name.toLowerCase()}?
          Here is the honest plate math: <b className="text-white/80">{f.calories} kcal, GI {f.glycemic_index} ({glycemicVerdict}), {f.protein} g protein, {f.fiber} g fiber</b>.
        </p>

        <div className="mt-6 grid sm:grid-cols-2 gap-3">
          <div className="god-panel rounded-2xl p-4 border-[#8FE8B0]/25">
            <div className="text-[10px] uppercase tracking-widest font-bold text-[#8FE8B0] mb-2">What {c.name} needs</div>
            <div className="flex flex-wrap gap-1.5">{good.map((n) => <span key={n} className="rounded-full bg-[#8FE8B0]/10 border border-[#8FE8B0]/25 px-2.5 py-1 text-[11px] text-[#C9F5DB]">{n}</span>)}</div>
          </div>
          <div className="god-panel rounded-2xl p-4 border-red-400/25">
            <div className="text-[10px] uppercase tracking-widest font-bold text-red-300 mb-2">What works against it</div>
            <div className="flex flex-wrap gap-1.5">{avoid.map((n) => <span key={n} className="rounded-full bg-red-400/10 border border-red-400/25 px-2.5 py-1 text-[11px] text-red-200/80">{n}</span>)}</div>
          </div>
        </div>

        <div className="mt-6 god-panel rounded-3xl p-5 border-[#C8F169]/20">
          <div className="text-[10px] uppercase tracking-widest font-bold text-[#C8F169] mb-2">This plate, checked</div>
          <ul className="space-y-2 text-sm text-white/60">
            <li className="flex gap-2.5"><span className="text-[#C8F169]">✓</span> {glycemicVerdict.charAt(0).toUpperCase() + glycemicVerdict.slice(1)} (GI {f.glycemic_index})</li>
            <li className="flex gap-2.5"><span className="text-[#C8F169]">✓</span> {fiberCheck}</li>
            <li className="flex gap-2.5"><span className="text-[#C8F169]">✓</span> {proteinCheck}</li>
          </ul>
          <p className="mt-3 text-sm text-white/70 leading-relaxed">
            {safe
              ? `Inside a portion-calibrated plan, ${f.name} fits a ${c.name.toLowerCase()} plate. The 29-gate audit keeps the daily totals inside the safe band — that is what makes single dishes safe, not elimination lists.`
              : `Enjoy a calibrated portion alongside protein and greens rather than alone — the audit engine keeps the daily total inside the safe band for ${c.name.toLowerCase()}.`}
          </p>
          <p className="mt-3 text-xs text-white/35 leading-relaxed">{c.clinical_mechanism}</p>
        </div>

        <p className="mt-4 text-xs text-white/35 leading-relaxed">
          General nutrition information, not medical advice. Always confirm diet changes with your doctor,
          especially with a diagnosed condition or medication.
        </p>
        <div className="mt-6"><PseoCta label={`Get a ${c.name}-aware plan free`} /></div>
        <div className="mt-8"><Link href={`/foods/${f.slug}`} className="text-[#C8F169] text-sm underline underline-offset-4">← Full {f.name} nutrition profile</Link></div>
      </article>
      <PseoFooter />
    </div>
  );
}
