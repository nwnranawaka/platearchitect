import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { AUDIT_GATE_COUNT } from '@/lib/audit-meta';
import { sendEmail, pitchEmail, alreadySent } from '@/lib/email';
import { getScarcity } from '@/lib/scarcity';
import type { PlanResult } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * POST /api/email/event { profileId, event: 'paywall' | 'decline' }
 * Free-user conversion emails. Deduped per profile+type; opted-out and
 * paid users are skipped. Failures never bubble to the client.
 */
export async function POST(req: NextRequest) {
  try {
    const { profileId, event } = (await req.json()) as { profileId?: string; event?: string };
    // AUDIT P0-2: a session may only trigger its own conversion emails.
    if (!(await sessionOwnsProfile(req, String(profileId ?? '')))) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    if (!profileId || (event !== 'paywall' && event !== 'decline')) {
      return NextResponse.json({ error: 'bad request' }, { status: 400 });
    }
    const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
    if (!p || !p.email || p.emailOptOut || p.isPaid) return NextResponse.json({ ok: true, skipped: true });

    const type = event === 'decline' ? 'winback' : 'pitch';
    if (await alreadySent(profileId, type)) return NextResponse.json({ ok: true, skipped: 'dedupe' });

    let auditPassed = 0, auditTotal = AUDIT_GATE_COUNT, kcal = p.targetCalories;
    try {
      const plan = JSON.parse(p.plan?.planJson ?? 'null') as PlanResult | null;
      if (plan) {
        kcal = plan.targets.calories;
        auditPassed = plan.audit?.checksPassed ?? 0;
        auditTotal = plan.audit?.checksTotal ?? AUDIT_GATE_COUNT;
      }
    } catch { /* defaults */ }

    const scarcity = await getScarcity();
    const tpl = pitchEmail({
      name: p.fullName?.split(' ')[0] ?? 'there',
      email: p.email,
      goal: p.goal, diet: p.diet, city: p.city,
      kcal, protein: p.proteinTarget,
      auditPassed, auditTotal,
      seatsLeft: scarcity.spotsLeft,
      founderPrice: String(scarcity.founderPrice),
    }, event === 'decline' ? 'winback' : 'paywall');

    const r = await sendEmail({ to: p.email, ...tpl, type, profileId });
    return NextResponse.json({ ok: r.ok, error: r.error ?? undefined });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 }); // never break the funnel
  }
}
