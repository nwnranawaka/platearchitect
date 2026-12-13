import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { isCheckoutPlan } from '@/lib/stripe';
import { amountCentsFor, type CheckoutPlan } from '@/lib/pricing';
import { claimSpot, claimLifetimeSeat } from '@/lib/scarcity';
import { emitFounderActivationOnce, sendReceiptForPlan } from '@/lib/stripe-webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/users/[id] — full operator drill-down. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const p = await db.profile.findUnique({
    where: { id },
    include: {
      plan: true,
      payment: true,
      checkIns: { orderBy: { date: 'desc' }, take: 14 },
      photoLogs: { orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, calories: true, protein: true, verdict: true, createdAt: true } },
    },
  });
  if (!p) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  let planSummary: Record<string, unknown> | null = null;
  let audit: Record<string, unknown> | null = null;
  try {
    const plan = JSON.parse(p.plan?.planJson ?? 'null');
    if (plan) {
      planSummary = {
        engine: plan.engine,
        targets: plan.targets,
        days: plan.days?.map((d: { day: number; totals: { calories: number; protein: number; carbs: number; fat: number } }) => ({
          day: d.day, kcal: d.totals.calories, p: d.totals.protein, c: d.totals.carbs, f: d.totals.fat,
        })),
        insight: plan.insight ?? null,
        strategySignals: plan.strategy?.signalsDetected ?? [],
      };
    }
    audit = JSON.parse(p.plan?.auditJson ?? 'null');
  } catch { /* skip */ }

  return NextResponse.json({
    ok: true,
    profile: {
      id: p.id, goal: p.goal, country: p.country, city: p.city, diet: p.diet,
      allergies: JSON.parse(p.allergies || '[]'), age: p.age, gender: p.gender,
      weightKg: p.weightKg, heightCm: p.heightCm, workoutFreq: p.workoutFreq,
      bmr: p.bmr, tdee: p.tdee, targetCalories: p.targetCalories,
      proteinTarget: p.proteinTarget, carbTarget: p.carbTarget, fatTarget: p.fatTarget,
      isPaid: p.isPaid, createdAt: p.createdAt.toISOString(),
      deepScan: JSON.parse(p.deepScan || '{}'), likedRecipes: JSON.parse(p.likedRecipes || '[]'),
    },
    planSummary, audit,
    payment: p.payment ? { provider: p.payment.provider, status: p.payment.status, amountCents: p.payment.amountCents, sessionRef: p.payment.sessionRef } : null,
    checkIns: p.checkIns.map(c => ({ date: c.date, energy: c.energy, mood: c.mood, weightKg: c.weightKg })),
    photoLogs: p.photoLogs,
  }, { headers: { 'Cache-Control': 'no-store' } });
}

/** POST /api/admin/users/[id] { action, plan? } — payment lifecycle (audit P1-4):
 *  grant_paid (legacy alias of bank_approve) · bank_pending · bank_approve ·
 *  bank_reject · refund_paid · revoke_paid · delete.
 *
 *  Bank transfers arrive via WhatsApp slips (no in-app upload). The admin
 *  records the outcome HERE so bank-paid founders get a REAL Payment row:
 *  the 4543¢/302¢/999¢/29900¢ pool caps, revenue KPIs and receipt emails
 *  all count them. Idempotent: re-approval never double-claims (the isPaid
 *  guard + profileId-unique row). Reject/refund revoke entitlement. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const body = await req.json().catch(() => ({} as { action?: string; plan?: string }));
  const action = body.action;

  try {
    const BANK_STATUS: Record<string, string> = {
      bank_pending: 'pending',
      bank_approve: 'paid',
      grant_paid: 'paid',
      bank_reject: 'rejected',
    };
    if (action && BANK_STATUS[action]) {
      const plan: CheckoutPlan = isCheckoutPlan(body.plan) ? body.plan : 'lifetime';
      const p = await db.profile.findUnique({ where: { id }, select: { isPaid: true, country: true } });
      if (!p) return NextResponse.json({ error: 'Not found' }, { status: 404 });

      const existing = await db.payment.findUnique({ where: { profileId: id } });
      // Never overwrite a real card payment with a bank record.
      if (existing && existing.method !== 'bank' && existing.status === 'paid') {
        return NextResponse.json({ error: 'Profile already paid by card — use refund_paid instead' }, { status: 409 });
      }

      const amountCents = amountCentsFor(plan, 'global');
      const status = BANK_STATUS[action]!;
      await db.payment.upsert({
        where: { profileId: id },
        create: {
          profileId: id, provider: 'bank', method: 'bank', amountCents, status,
          sessionRef: `bank:${plan}`,
          currency: 'lkr',
        },
        update: { provider: 'bank', method: 'bank', amountCents, status, sessionRef: `bank:${plan}` },
      });

      if (status === 'paid' && !p.isPaid) {
        await db.profile.update({ where: { id }, data: { isPaid: true, planTier: plan, subscriptionStatus: 'active', currentPeriodEnd: plan === 'annual' ? new Date(Date.now() + 365*864e5) : plan === 'monthly' ? new Date(Date.now() + 30*864e5) : null, guaranteeEndsAt: new Date(Date.now() + 30*864e5) } });
        if (plan === 'lifetime') await claimLifetimeSeat().catch(() => {});
        else if (plan === 'monthly') await claimSpot().catch(() => {});
        await emitFounderActivationOnce(id).catch(() => {});
        await sendReceiptForPlan(id, plan);
      }
      if (status !== 'paid' && p.isPaid && (action === 'bank_reject')) {
        // rejecting a transfer revokes (e.g. fake slip) — mirrors webhook policy
        await db.profile.update({ where: { id }, data: { isPaid: false } });
      }
      return NextResponse.json({ ok: true, action, plan, amountCents });
    }

    if (action === 'refund_paid') {
      const res = await db.payment.updateMany({
        where: { profileId: id, status: 'paid' },
        data: { status: 'refunded' },
      });
      await db.profile.update({ where: { id }, data: { isPaid: false } });
      return NextResponse.json({ ok: true, action: 'refund_paid', paymentRowsUpdated: res.count });
    }
    if (action === 'revoke_paid') {
      await db.profile.update({ where: { id }, data: { isPaid: false } });
      return NextResponse.json({ ok: true, action: 'revoke_paid' });
    }
    if (action === 'delete') {
      await db.profile.delete({ where: { id } }); // cascades: plan, payments, check-ins, photo logs
      return NextResponse.json({ ok: true, action: 'delete' });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    console.error('[admin/users/action]', e);
    return NextResponse.json({ error: 'Action failed' }, { status: 500 });
  }
}
