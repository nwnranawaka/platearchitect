import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { sendEmail, pitchEmail, alreadySent } from '@/lib/email';
import { getScarcity } from '@/lib/scarcity';
import type { PlanResult } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/emails — recent outbound email log. */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const rows = await db.emailLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  return NextResponse.json({
    ok: true,
    emails: rows.map(r => ({
      id: r.id, to: r.to, type: r.type, status: r.status,
      error: r.error, profileId: r.profileId, createdAt: r.createdAt.toISOString(),
    })),
  }, { headers: { 'Cache-Control': 'no-store' } });
}

/**
 * POST /api/admin/emails { action: 'blast' } — send the Pro pitch to every
 * unpaid, non-opted-out profile with an email. Deduped per profile.
 */
export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}) as { action?: string });
  if (body.action !== 'blast') return NextResponse.json({ error: 'Unknown action' }, { status: 400 });

  const scarcity = await getScarcity();
  const profiles = await db.profile.findMany({
    where: { isPaid: false, emailOptOut: false, email: { not: null } },
    include: { plan: true },
  });

  let sent = 0, skipped = 0, failed = 0;
  for (const p of profiles) {
    if (await alreadySent(p.id, 'pitch')) { skipped++; continue; }
    let auditPassed = 0, auditTotal = 27, kcal = p.targetCalories;
    try {
      const plan = JSON.parse(p.plan?.planJson ?? 'null') as PlanResult | null;
      if (plan) {
        kcal = plan.targets.calories;
        auditPassed = plan.audit?.checksPassed ?? 0;
        auditTotal = plan.audit?.checksTotal ?? 27;
      }
    } catch { /* defaults */ }
    const tpl = pitchEmail({
      name: p.fullName?.split(' ')[0] ?? 'there', email: p.email as string,
      goal: p.goal, diet: p.diet, city: p.city,
      kcal, protein: p.proteinTarget, auditPassed, auditTotal,
      seatsLeft: scarcity.spotsLeft, founderPrice: String(scarcity.founderPrice),
    }, 'paywall');
    const r = await sendEmail({ to: p.email as string, ...tpl, type: 'pitch', profileId: p.id });
    if (r.ok) sent++; else failed++;
  }
  return NextResponse.json({ ok: true, sent, skipped, failed, audience: profiles.length });
}
