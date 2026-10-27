// V3.1 — UNDO the last plan mutation (swap / Smart Plate replace).
// Restores the snapshotted plan verbatim (it was the audited, shipped
// state at snapshot time) and is ownership-guarded.
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { popPlanRevision } from '@/lib/plan-revisions';
import { sessionOwnsProfile } from '@/lib/social-auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { profileId?: string };
    if (!(await sessionOwnsProfile(req, String(body.profileId ?? '')))) {
      return NextResponse.json({ error: 'Not your profile' }, { status: 403 });
    }
    if (!body.profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
    const existing = await db.mealPlan.findUnique({ where: { profileId: body.profileId } });
    if (!existing) return NextResponse.json({ error: 'No plan' }, { status: 404 });
    const restored = await popPlanRevision(body.profileId);
    if (!restored) return NextResponse.json({ error: 'Nothing to undo' }, { status: 404 });
    await db.mealPlan.update({
      where: { profileId: body.profileId },
      data: { planJson: restored },
    });
    return NextResponse.json({ ok: true, plan: JSON.parse(restored) });
  } catch (e) {
    console.error('[plan/undo] error', e);
    return NextResponse.json({ error: 'Undo failed' }, { status: 500 });
  }
}
