import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { Prisma } from '@prisma/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/users?search=&page= — paginated user directory. */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const search = (req.nextUrl.searchParams.get('search') ?? '').trim();
    const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') ?? 1));
    const PAGE = 20;

    const where: Prisma.ProfileWhereInput = search
      ? { OR: [
          { id: { contains: search } },
          { city: { contains: search } },
          { country: { contains: search } },
          { goal: { contains: search } },
          { diet: { contains: search } },
          { fullName: { contains: search } },
          { email: { contains: search } },
          { authProvider: { contains: search } },
        ] }
      : {};

    const [total, rows] = await Promise.all([
      db.profile.count({ where }),
      db.profile.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * PAGE,
        take: PAGE,
        select: {
          id: true, goal: true, country: true, city: true, diet: true, gender: true, age: true,
          targetCalories: true, proteinTarget: true, isPaid: true, createdAt: true,
          fullName: true, email: true, whatsapp: true, authProvider: true, cuisinePref: true,
          plan: { select: { engine: true, auditJson: true } },
          payment: { select: { provider: true, status: true, amountCents: true } },
          _count: { select: { checkIns: true, photoLogs: true } },
        },
      }),
    ]);

    const users = rows.map(r => {
      let audit = null as { score: number; checksPassed: number; checksTotal: number } | null;
      try {
        const a = JSON.parse(r.plan?.auditJson ?? 'null');
        if (a) audit = { score: a.score, checksPassed: a.checksPassed, checksTotal: a.checksTotal };
      } catch { /* skip */ }
      return {
        id: r.id, goal: r.goal, country: r.country, city: r.city, diet: r.diet,
        gender: r.gender, age: r.age, targetCalories: r.targetCalories, proteinTarget: r.proteinTarget,
        isPaid: r.isPaid, createdAt: r.createdAt.toISOString(),
        fullName: r.fullName, email: r.email, whatsapp: r.whatsapp,
        authProvider: r.authProvider, cuisinePref: r.cuisinePref,
        engine: r.plan?.engine ?? null, audit,
        payment: r.payment ? { provider: r.payment.provider, status: r.payment.status, amountCents: r.payment.amountCents } : null,
        checkIns: r._count.checkIns, photoLogs: r._count.photoLogs,
      };
    });

    return NextResponse.json({ ok: true, total, page, pages: Math.max(1, Math.ceil(total / PAGE)), users }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[admin/users]', e);
    return NextResponse.json({ error: 'User list failed' }, { status: 500 });
  }
}
