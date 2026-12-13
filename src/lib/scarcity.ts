// ─────────────────────────────────────────────────────────────
// SCARCITY — retired. The Founder Year-End Special has no seat
// counters: the only limit is the enrolment deadline in pricing.ts.
// These exports remain so existing routes keep compiling; they
// report no counters and claim nothing. The legacy runner pool is
// still counted from real paid runner payments at checkout.
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { ScarcityInfo } from './types';
import { OFFER, amountMinorFor } from './pricing';

/** @deprecated No campaign window gates checkout any more. */
export async function launchDeadline(): Promise<number | null> {
  return null;
}

/** @deprecated No campaign window gates checkout any more. */
export async function launchWindow(): Promise<{ startsAt: number | null; endsAt: number | null }> {
  return { startsAt: null, endsAt: null };
}

export interface LaunchOfferState {
  live: boolean;
  scheduled: boolean;
  startsAt: number | null;
  endsAt: number | null;
  seatsLeft: number;
}

/** @deprecated Always inactive — there is no flash offer. */
export async function launchOfferState(): Promise<LaunchOfferState> {
  return { live: false, scheduled: false, startsAt: null, endsAt: null, seatsLeft: 0 };
}

export async function getScarcity(): Promise<ScarcityInfo> {
  const runnerClaimed = await db.payment
    .count({ where: { amountCents: amountMinorFor('runner'), status: 'paid' } })
    .catch(() => 0);
  return {
    totalSpots: 0,
    claimed: 0,
    spotsLeft: 0,
    discountPct: 71,
    founderPrice: OFFER.plans.annual.lkr,
    listPrice: OFFER.plans.annual.standardLkr,
    lifetimeSpots: 0,
    lifetimeClaimed: 0,
    lifetimeSpotsLeft: 0,
    lifetimePrice: OFFER.plans.lifetime.lkr,
    campaignEndsAt: new Date(OFFER.endsAt).toISOString(),
    runnerSpots: 500,
    runnerClaimed,
  };
}

/** @deprecated No seat counters to claim. */
export async function claimSpot(): Promise<void> {}

/** @deprecated No seat counters to claim. */
export async function claimLifetimeSeat(): Promise<void> {}
