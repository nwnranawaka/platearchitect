// ═══════════════════════════════════════════════════════════════
// LEGAL SHELL — shared wrapper for policy / trust pages.
// The seller-identity block and legal links live in the root
// layout footer (server-rendered on every page); this shell only
// adds the page header, sections and the health notice.
// ═══════════════════════════════════════════════════════════════
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Optional data table (used by /checks for name / threshold / source). */
  table?: { headers: string[]; rows: string[][] };
}

export default function LegalShell({
  title, subtitle, updated, sections,
}: {
  title: string;
  subtitle: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <div className="god-root min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#C8F169] to-[#7CB23D] flex items-center justify-center font-display font-black text-black text-lg shadow-[0_0_25px_rgba(169,217,74,0.4)]">A</div>
            <span className="font-display font-bold tracking-tight text-sm sm:text-base">Plate <span className="god-text-gold">Architect</span></span>
          </Link>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-white/45 hover:text-white transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to app
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#8FE8B0]/30 bg-[#8FE8B0]/8 px-4 py-1.5 text-xs text-[#C9F5DB] font-medium mb-6">
          <ShieldCheck className="h-3.5 w-3.5" /> Last updated · {updated}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight">{title}</h1>
        <p className="mt-3 text-white/50 text-sm sm:text-base leading-relaxed">{subtitle}</p>

        <div className="mt-10 space-y-9">
          {sections.map((s, i) => (
            <section key={i}>
              <h2 className="font-semibold text-lg mb-3 flex items-baseline gap-2.5">
                <span className="font-display text-[#C8F169]/60 text-sm font-black">{String(i + 1).padStart(2, '0')}</span>
                {s.heading}
              </h2>
              {s.paragraphs?.map((p, j) => (
                <p key={j} className="text-white/50 text-sm leading-relaxed mb-3">{p}</p>
              ))}
              {s.bullets && (
                <ul className="space-y-2 mt-2 mb-1">
                  {s.bullets.map((b, j) => (
                    <li key={j} className="text-white/50 text-sm leading-relaxed flex items-start gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C8F169]/70 mt-2 shrink-0" /> {b}
                    </li>
                  ))}
                </ul>
              )}
              {s.table && (
                <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-white/5">
                        {s.table.headers.map((h, j) => (
                          <th key={j} className="px-3 py-2.5 font-semibold text-white/80 align-top">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.rows.map((row, j) => (
                        <tr key={j} className="border-t border-white/5">
                          {row.map((cell, k) => (
                            <td key={k} className={`px-3 py-2.5 align-top leading-relaxed ${k === 0 ? 'text-white/75 font-medium whitespace-nowrap' : 'text-white/50'}`}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border border-[#C8F169]/25 bg-[#C8F169]/5 p-5">
          <p className="text-xs text-white/55 leading-relaxed">
            <b className="text-[#C8F169]">Quick health notice:</b> meal plans in PlateArchitect are AI-generated and
            automatically checked for internal accuracy (see <Link href="/checks" className="underline underline-offset-2">How your plan is checked</Link>).
            They provide general nutrition information only — not medical advice, diagnosis or treatment.
            Always consult a qualified healthcare professional before changing your diet.
          </p>
        </div>
      </main>
    </div>
  );
}
