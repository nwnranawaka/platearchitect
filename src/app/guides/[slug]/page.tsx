// /guides/[slug] — the 215 pain-point guides (pSEO flagship template).
// Rendered on demand from D1, cached 7 days at the edge.
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PseoHeader, PseoFooter, PseoCta } from '@/components/pseo/PseoChrome';
import PortionCalculator from '@/components/pseo/PortionCalculator';
import { getGuide, parseFaqs, parseLinks, parsePortion, parseTags } from '@/lib/pseo';
import { SITE_URL } from '@/lib/site';

export const revalidate = 604800;

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGuide(slug).catch(() => null);
  if (!g) return { title: 'Guide not found — Plate Architect' };
  return {
    title: g.meta_title || g.title,
    description: g.meta_description,
    alternates: { canonical: `/guides/${slug}` },
    openGraph: {
      title: g.meta_title || g.title, description: g.meta_description,
      url: `/guides/${slug}`, images: ['/og-banner.jpg'], type: 'article',
    },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const g = await getGuide(slug).catch(() => null);
  if (!g) notFound();
  const faqs = parseFaqs(g.faqs_json);
  const links = parseLinks(g.internal_links_json);
  const tags = parseTags(g.secondary_keywords_json).slice(0, 6);
  const portion = parsePortion(g.portion_slider_data_json);

  return (
    <div className="god-root min-h-[100dvh] text-white/85">
      <PseoHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      }) }} />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C8F169]/30 bg-[#C8F169]/10 px-3 py-1 text-[11px] font-bold text-[#C8F169] mb-4">
          {g.category_name}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight leading-tight">
          {g.english_hook || g.title}
        </h1>
        {g.sinhala_hook && (
          <p className="mt-4 rounded-2xl border border-[#C8F169]/25 bg-[#C8F169]/[0.06] p-4 text-base text-[#C9F5DB] leading-relaxed font-medium">
            {g.sinhala_hook}
          </p>
        )}
        <p className="mt-4 text-white/55 text-sm sm:text-base leading-relaxed">
          {g.meta_description}
        </p>
        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {tags.map((t) => <span key={t} className="rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[10px] text-white/45">{t}</span>)}
          </div>
        )}

        {/* the fix — food-first, not gym-first */}
        <div className="mt-8 god-panel rounded-3xl p-6 border-[#C8F169]/20">
          <div className="text-[10px] uppercase tracking-widest font-bold text-[#C8F169] mb-2">The plate that solves this</div>
          <h2 className="font-display text-xl font-bold text-white">{g.recommended_dish}</h2>
          <div className="grid grid-cols-4 gap-2 mt-4 text-center">
            {[
              { l: 'Calories', v: g.base_calories },
              { l: 'Protein', v: `${g.base_protein} g` },
              { l: 'Carbs', v: `${g.base_carbs} g` },
              { l: 'GI', v: g.base_glycemic_index },
            ].map((m) => (
              <div key={m.l} className="rounded-xl bg-black/30 border border-white/10 py-2">
                <div className="text-[9px] uppercase tracking-wider text-white/35">{m.l}</div>
                <div className="font-bold font-mono text-[#C8F169]">{m.v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <PortionCalculator data={portion} dish={g.recommended_dish} />
        </div>

        {g.pain_trigger && (
          <div className="mt-8">
            <h2 className="font-display text-xl font-bold mb-2">Why this happens</h2>
            <p className="text-white/55 text-sm sm:text-base leading-relaxed">{g.pain_trigger}</p>
          </div>
        )}
        <div className="mt-8">
          <h2 className="font-display text-xl font-bold mb-2">What our clinical auditor says</h2>
          <p className="text-white/55 text-sm sm:text-base leading-relaxed rounded-2xl border border-[#8FE8B0]/20 bg-[#8FE8B0]/[0.04] p-4">{g.clinical_verdict}</p>
          <p className="mt-2 text-[11px] text-white/30">Verified against {g.target_persona}.</p>
        </div>

        <div className="mt-8">
          <PseoCta label={`Fix this — free 2-minute assessment`} />
        </div>

        {faqs.length > 0 && (
          <div className="mt-10" id="faq">
            <h2 className="font-display text-xl font-bold mb-4">Questions people ask</h2>
            {faqs.map((f) => (
              <details key={f.question} className="god-panel rounded-2xl mb-2 group">
                <summary className="font-semibold text-sm cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">{f.question}</summary>
                <p className="text-white/50 text-sm leading-relaxed px-4 pb-4">{f.answer}</p>
              </details>
            ))}
          </div>
        )}

        {links.length > 0 && (
          <div className="mt-8">
            <h3 className="font-semibold text-sm text-white/60 mb-2">Keep reading</h3>
            <div className="flex flex-wrap gap-2">
              {links.slice(0, 6).map((l) => (
                <Link key={l.url} href={l.url.startsWith('http') ? '/' : l.url}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/55 hover:text-white hover:border-[#C8F169]/40 transition-colors">
                  {l.title}
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>
      <PseoFooter />
    </div>
  );
}
