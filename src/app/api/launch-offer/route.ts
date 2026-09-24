import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { LAUNCH, amountCentsFor } from '@/lib/pricing';
import { launchDeadline } from '@/lib/scarcity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/launch-offer — server truth for the 48-hour launch flash.
 * The client renders the countdown/seats from THIS response only (never
 * client-trusts a deadline). Checkout re-verifies deadline + seat cap
 * before minting a session — this endpoint is display-only.
 */
export async function GET() {
  const endsAt = await launchDeadline();
  const active = !!endsAt && Date.now() < endsAt;
  let seatsLeft: number = LAUNCH.spots;
  try {
    const paid = await db.payment.count({
      where: { amountCents: amountCentsFor('launch'), status: 'paid' },
    });
    seatsLeft = Math.max(0, LAUNCH.spots - paid);
  } catch { /* transient DB hiccup — display the full pool; checkout re-checks */ }
  return NextResponse.json({
    active: active && seatsLeft > 0,
    reason: !endsAt || Date.now() >= endsAt ? 'expired' : seatsLeft <= 0 ? 'sold_out' : null,
    endsAt: endsAt ?? null,
    seatsLeft,
    spots: LAUNCH.spots,
    lkr: LAUNCH.lkr,
    usd: LAUNCH.usd,
  });
}
