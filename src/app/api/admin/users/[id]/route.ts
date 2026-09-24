import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';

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

/** POST /api/admin/users/[id] { action } — grant_paid | revoke_paid | delete. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const body = await req.json().catch(() => ({}) as { action?: string });
  const action = body.action;

  try {
    if (action === 'grant_paid') {
      await db.profile.update({ where: { id }, data: { isPaid: true } });
      return NextResponse.json({ ok: true, action: 'grant_paid' });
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
