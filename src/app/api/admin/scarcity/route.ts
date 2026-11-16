import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { getScarcity } from '@/lib/scarcity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/scarcity — current campaign state. */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const state = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
  if (!state) return NextResponse.json({ error: 'No scarcity row' }, { status: 404 });
  return NextResponse.json({
    ok: true,
    state: {
      claimed: state.claimed, totalSpots: state.totalSpots,
      lifetimeClaimed: state.lifetimeClaimed, lifetimeSpots: state.lifetimeSpots,
      campaignStart: state.campaignStart.toISOString(),
      launchEndsAt: state.launchEndsAt ?? null,
      launchStartsAt: state.launchStartsAt ?? null,
    },
    view: await getScarcity(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}

/** POST /api/admin/scarcity { claimed?, lifetimeClaimed?, launchEndsAt?, launchStartsAt? } — adjust counters / arm the founder window (start AND end). */
export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}) as { claimed?: number; lifetimeClaimed?: number; launchEndsAt?: string | null; launchStartsAt?: string | null });
  const data: { claimed?: number; lifetimeClaimed?: number; launchEndsAt?: string | null; launchStartsAt?: string | null } = {};
  if (typeof body.claimed === 'number' && body.claimed >= 0 && body.claimed <= 500) data.claimed = Math.round(body.claimed);
  if (typeof body.lifetimeClaimed === 'number' && body.lifetimeClaimed >= 0 && body.lifetimeClaimed <= 100) data.lifetimeClaimed = Math.round(body.lifetimeClaimed);
  // launchEndsAt: ISO deadline for the founder flash — null clears the
  // override (falls back to LAUNCH_ENDS_AT), '' disables the override too.
  if (body.launchEndsAt !== undefined) {
    if (body.launchEndsAt === null || body.launchEndsAt === '') data.launchEndsAt = null;
    else if (typeof body.launchEndsAt === 'string' && Number.isFinite(Date.parse(body.launchEndsAt))) data.launchEndsAt = new Date(body.launchEndsAt).toISOString();
  }
  // AUDIT 2026-11 (P1-9): configurable campaign START — same override rules.
  if (body.launchStartsAt !== undefined) {
    if (body.launchStartsAt === null || body.launchStartsAt === '') data.launchStartsAt = null;
    else if (typeof body.launchStartsAt === 'string' && Number.isFinite(Date.parse(body.launchStartsAt))) data.launchStartsAt = new Date(body.launchStartsAt).toISOString();
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  await db.scarcityState.update({ where: { id: 'singleton' }, data });
  return NextResponse.json({ ok: true, updated: data });
}
