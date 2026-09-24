import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { getScarcity } from '@/lib/scarcity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/overview — cockpit KPIs (single round of queries).
 * 2026-09-22 (Error 1102 fix): plan aggregates are computed INSIDE D1 with
 * json_extract/json_each — the previous version selected every plan's full
 * planJson (100-300KB each) and parsed every auditJson in the Worker, which
 * blew the 128MB limit once real traffic arrived. No plan bodies leave D1 now.
 */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const [profiles, payments, checkIns, photoLogs, recipes, scarcity, supportNew, supportTotal] = await Promise.all([
      db.profile.findMany({ select: { id: true, isPaid: true, country: true, goal: true, createdAt: true } }),
      db.payment.findMany({ select: { provider: true, status: true, amountCents: true, createdAt: true } }),
      db.checkIn.count(),
      db.photoLog.count(),
      db.recipe.count(),
      getScarcity(),
      db.supportMessage.count({ where: { status: 'new' } }),
      db.supportMessage.count(),
    ]);

    // plan aggregates — computed entirely inside D1 (auditJson stays there)
    const [planAgg] = await db.$queryRaw<{ n: number; ai: number; avgScore: number | null }[]>`
      SELECT COUNT(*) AS n,
             SUM(CASE WHEN engine = 'ai' THEN 1 ELSE 0 END) AS ai,
             AVG(CAST(json_extract(auditJson, '$.score') AS REAL)) AS avgScore
      FROM MealPlan
    `;
    const codeRows = await db.$queryRaw<{ code: string | null; n: number }[]>`
      SELECT json_extract(i.value, '$.code') AS code, COUNT(*) AS n
      FROM MealPlan m, json_each(m.auditJson, '$.deterministic.issues') i
      GROUP BY code ORDER BY n DESC LIMIT 8
    `;

    // signups per day (last 14 days)
    const days: { d: string; n: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
      days.push({ d, n: profiles.filter(p => p.createdAt.toISOString().slice(0, 10) === d).length });
    }

    // countries top-6
    const byCountry = new Map<string, number>();
    for (const p of profiles) byCountry.set(p.country, (byCountry.get(p.country) ?? 0) + 1);
    const countries = [...byCountry.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

    // revenue: live vs demo (paid only); MRR = active monthly (999¢) live payments
    const livePaid = payments.filter(p => p.status === 'paid' && p.provider === 'live');
    const demoPaid = payments.filter(p => p.status === 'paid' && p.provider === 'demo');
    const revenueCents = livePaid.reduce((a, p) => a + p.amountCents, 0);
    const mrrCents = livePaid.filter(p => p.amountCents === 999).reduce((a, p) => a + 999, 0);
    const lifetimeCount = livePaid.filter(p => p.amountCents === 29900).length;

    return NextResponse.json({
      ok: true,
      kpis: {
        profiles: profiles.length,
        paid: profiles.filter(p => p.isPaid).length,
        conversion: profiles.length ? +(profiles.filter(p => p.isPaid).length / profiles.length * 100).toFixed(1) : 0,
        plans: Number(planAgg?.n ?? 0),
        engine: { ai: Number(planAgg?.ai ?? 0), database: Number(planAgg?.n ?? 0) - Number(planAgg?.ai ?? 0) },
        avgAuditScore: planAgg?.avgScore != null ? Math.round(Number(planAgg.avgScore)) : null,
        checkIns: checkIns,
        photoLogs: photoLogs,
        recipes: recipes,
        revenueCents, mrrCents, lifetimeCount,
        livePaidCount: livePaid.length, demoPaidCount: demoPaid.length,
        supportNew, supportTotal,
      },
      signupsPerDay: days,
      countries,
      topAuditCodes: codeRows.filter((c) => c.code).map((c) => [c.code, Number(c.n)] as [string, number]),
      scarcity,
      generatedAt: new Date().toISOString(),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[admin/overview]', e);
    return NextResponse.json({ error: 'Overview failed' }, { status: 500 });
  }
}
