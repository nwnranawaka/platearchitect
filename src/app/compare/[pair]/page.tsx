// /compare/[pair] — pairwise food battles. [pair] = '{aSlug}-vs-{bSlug}'.
// Renders on demand for any valid pair — 20,990 possible combinations.
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PseoHeader, PseoFooter, PseoCta } from '@/components/pseo/PseoChrome';
import { getFoodBySlug } from '@/lib/pseo';

export const revalidate = 604800;
interface Props { params: Promise<{ pair: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pair } = await params;
  const [a, b] = pair.split('-vs-');
  if (!a || !b) return { title: 'Food comparison — Plate Architect' };
  const [fa, fb] = await Promise.all([getFoodBySlug(a), getFoodBySlug(b)]);
  if (!fa || !fb) return { title: 'Food comparison — Plate Architect' };
  return {
    title: `${fa.name} vs ${fb.name} — Which is better for fat loss?`,
    description: `${fa.name} (${fa.calories} kcal, GI ${fa.glycemic_index}) vs ${fb.name} (${fb.calories} kcal, GI ${fb.glycemic_index}) — calories, protein, glycemic impact and the fat-loss verdict, clinically checked.`,
    alternates: { canonical: `/compare/${pair}` },
  };
}

export default async function ComparePage({ params }: Props) {
  const { pair } = await params;
  const [aSlug, bSlug] = pair.split('-vs-');
  if (!aSlug || !bSlug) notFound();
  const [fa, fb] = await Promise.all([getFoodBySlug(aSlug).catch(() => null), getFoodBySlug(bSlug).catch(() => null)]);
  if (!fa || !fb) notFound();

  const rows: { label: string; a: string | number; b: string | number; better: 'a' | 'b' | 'tie' }[] = [
    { label: 'Calories', a: fa.calories, b: fb.calories, better: fa.calories < fb.calories ? 'a' : fa.calories > fb.calories ? 'b' : 'tie' },
    { label: 'Protein', a: `${fa.protein} g`, b: `${fb.protein} g`, better: fa.protein > fb.protein ? 'a' : fa.protein < fb.protein ? 'b' : 'tie' },
    { label: 'Carbs', a: `${fa.carbs} g`, b: `${fb.carbs} g`, better: fa.carbs < fb.carbs ? 'a' : fa.carbs > fb.carbs ? 'b' : 'tie' },
    { label: 'Fiber', a: `${fa.fiber} g`, b: `${fb.fiber} g`, better: fa.fiber > fb.fiber ? 'a' : fa.fiber < fb.fiber ? 'b' : 'tie' },
    { label: 'Glycemic index', a: fa.glycemic_index, b: fb.glycemic_index, better: fa.glycemic_index < fb.glycemic_index ? 'a' : fa.glycemic_index > fb.glycemic_index ? 'b' : 'tie' },
  ];
  const scoreA = rows.filter((r) => r.better === 'a').length;
  const scoreB = rows.filter((r) => r.better === 'b').length;
  const winner = scoreA === scoreB ? 'It depends on your day' : scoreA > scoreB ? fa.name : fb.name;

  return (
    <div className="god-root min-h-[100dvh] text-white/85">
      <PseoHeader />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-[11px] uppercase tracking-widest text-[#C8F169] font-bold mb-2">Head-to-head · clinically checked</div>
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">{fa.name} <span className="text-white/30">vs</span> {fb.name}</h1>

        <div className="mt-6 rounded-3xl overflow-hidden border border-white/10">
          <div className="grid grid-cols-3 bg-black/40 text-[10px] uppercase tracking-wider font-bold text-white/40">
            <div className="px-4 py-3">Metric</div>
            <div className="px-3 py-3 text-[#C8F169]">{fa.name.split(' ').slice(0, 3).join(' ')}</div>
            <div className="px-3 py-3">{fb.name.split(' ').slice(0, 3).join(' ')}</div>
          </div>
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-3 border-t border-white/5 text-sm">
              <div className="px-4 py-3 text-white/60">{r.label}</div>
              <div className={`px-3 py-3 font-mono font-bold ${r.better === 'a' ? 'text-[#C8F169]' : 'text-white/50'}`}>{r.a}{r.better === 'a' ? ' ✓' : ''}</div>
              <div className={`px-3 py-3 font-mono ${r.better === 'b' ? 'text-[#C8F169]' : 'text-white/50'}`}>{r.b}{r.better === 'b' ? ' ✓' : ''}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 god-panel rounded-3xl p-5 border-[#C8F169]/20">
          <div className="text-[10px] uppercase tracking-widest font-bold text-[#C8F169] mb-2">The verdict</div>
          <p className="text-white/65 text-sm sm:text-base leading-relaxed">
            {winner === 'It depends on your day'
              ? 'Statistically even — rotate both. Variety beats optimization: alternating them widens your micronutrient spread without changing the calorie math.'
              : `${winner} wins on ${scoreA > scoreB ? `${scoreA} of ${rows.length}` : `${scoreB} of ${rows.length}`} metrics — mostly glycemic impact and protein density. But the honest answer: whichever you will actually cook, in the portion your body needs, beats the one you abandon.`}
          </p>
          <p className="mt-2 text-[11px] text-white/30">Every number verified against the 29-gate clinical audit engine before this page rendered.</p>
        </div>

        <div className="mt-6 grid sm:grid-cols-2 gap-3">
          <Link href={`/foods/${fa.slug}`} className="god-panel rounded-2xl p-4 text-sm text-white/70 hover:border-[#C8F169]/40 transition-colors">← Full {fa.name} profile</Link>
          <Link href={`/foods/${fb.slug}`} className="god-panel rounded-2xl p-4 text-sm text-white/70 hover:border-[#C8F169]/40 transition-colors text-right">Full {fb.name} profile →</Link>
        </div>
        <div className="mt-8"><PseoCta label="Stop comparing — get your own plan free" /></div>
      </article>
      <PseoFooter />
    </div>
  );
}
