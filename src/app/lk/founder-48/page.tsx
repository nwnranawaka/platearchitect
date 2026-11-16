import type { Metadata } from 'next';
import Founder48 from '@/components/ai-diet/Founder48';
import { LAUNCH, LK_LIFETIME, formatLkr } from '@/lib/pricing';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';

export const metadata: Metadata = {
  title: { absolute: `Plate Architect — Founder Launch · ${formatLkr(LAUNCH.lkr)} Lifetime (48 පැය · පළමු 500)` },
  description:
    `48-hour founder window: lifetime membership for ${formatLkr(LAUNCH.lkr)} (was ${formatLkr(LK_LIFETIME.lkr)}) — first 500 only. ` +
    // AUDIT Phase 3.8: was a hard-coded "27 automated checks" — the gate
    // count now flows from the single source so meta and page copy never
    // diverge again.
    `Free 4-minute assessment first: your calories, macros and a 7-day plan from your own city\u2019s food, proven by ${AUDIT_GATE_COUNT} automated checks before delivery. ඇගයීම නොමිලේ.`,
  alternates: { canonical: '/lk/founder-48', languages: { en: '/', 'si-LK': '/lk' } },
  openGraph: {
    title: 'Plate Architect — Founder Launch (48 Hours)',
    description: `Lifetime for ${formatLkr(LAUNCH.lkr)} — first 500, 48 hours only. Free assessment first.`,
    url: '/lk/founder-48',
    type: 'website',
    images: [{ url: '/marketing/founder-hero.png', width: 1672, height: 941, alt: 'Plate Architect — engineered plate' }],
  },
  twitter: { card: 'summary_large_image', title: 'Plate Architect — Founder Launch (48 Hours)', description: `Lifetime for ${formatLkr(LAUNCH.lkr)} — first 500, 48 hours only.` },
  robots: { index: true, follow: true },
};

export default function Founder48Page() {
  return <Founder48 />;
}
