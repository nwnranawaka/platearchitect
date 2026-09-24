import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { LAUNCH, amountCentsFor } from '@/lib/pricing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/campaign-funnel — founder-48 funnel metrics.
 * Event counts (CampaignEvent, grouped) + REAL paid launch payments
 * (4543¢) + top UTM sources. Display only; no writes.
 */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const grouped = await db.campaignEvent.groupBy({
    by: ['name'],
    _count: true,
  });
  const paidLaunch = await db.payment.count({
    where: { amountCents: amountCentsFor('launch'), status: 'paid' },
  });
  const sources = await db.campaignEvent.groupBy({
    by: ['utmSource', 'utmCampaign'],
    _count: true,
    where: { utmSource: { not: null } },
  });
  // top countries — stored inside props JSON (stamped from the edge geo cookie)
  const countries = await db.$queryRaw<{ cc: string | null; n: number }[]>`
    SELECT json_extract(props, '$.country') AS cc, COUNT(*) AS n
    FROM CampaignEvent
    WHERE json_extract(props, '$.country') IS NOT NULL
    GROUP BY cc ORDER BY n DESC LIMIT 10
  `.catch(() => [] as { cc: string | null; n: number }[]);

  return NextResponse.json(
    {
      ok: true,
      events: Object.fromEntries(grouped.map((g) => [g.name, g._count])),
      paidLaunch,
      launchSpots: LAUNCH.spots,
      countries: countries.map((c) => ({ country: c.cc, events: Number(c.n) })),
      sources: sources
        .sort((a, b) => b._count - a._count)
        .slice(0, 10)
        .map((s) => ({ source: s.utmSource, campaign: s.utmCampaign, events: s._count })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
