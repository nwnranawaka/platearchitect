import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/payments — full ledger (paginated). */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') ?? 1));
  const PAGE = 30;
  const [total, rows] = await Promise.all([
    db.payment.count(),
    db.payment.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: { profile: { select: { city: true, country: true, goal: true } } },
    }),
  ]);
  return NextResponse.json({
    ok: true, total, page, pages: Math.max(1, Math.ceil(total / PAGE)),
    payments: rows.map(r => ({
      id: r.id, profileId: r.profileId, provider: r.provider, status: r.status,
      amountCents: r.amountCents, currency: r.currency, sessionRef: r.sessionRef,
      createdAt: r.createdAt.toISOString(), where: r.profile ? `${r.profile.city}, ${r.profile.country}` : '?',
    })),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
