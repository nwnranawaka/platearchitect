import { NextResponse } from 'next/server';
import { LAUNCH } from '@/lib/pricing';
import { launchOfferState } from '@/lib/scarcity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/launch-offer — server truth for the 48-hour launch flash.
 * The client renders the countdown/seats from THIS response only (never
 * client-trusts a deadline). Checkout re-verifies the [start, end) window
 * + seat cap before minting a session — this endpoint is display-only.
 */
export async function GET() {
  const state = await launchOfferState();
  const reason = state.live
    ? null
    : state.scheduled
      ? 'scheduled'
      : !state.endsAt || Date.now() >= state.endsAt
        ? 'expired'
        : state.seatsLeft <= 0
          ? 'sold_out'
          : null;
  return NextResponse.json({
    active: state.live,
    reason,
    startsAt: state.startsAt,
    endsAt: state.endsAt,
    seatsLeft: state.seatsLeft,
    spots: LAUNCH.spots,
    lkr: LAUNCH.lkr,
    usd: LAUNCH.usd,
  });
}
