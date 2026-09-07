// ─────────────────────────────────────────────────────────────
// SCARCITY ENGINE — server-authoritative founder counters.
//  · MONTHLY: 500 founding spots · $9.99/mo locked for life (list $29).
//  · LIFETIME: 100 Founding Architect seats · $299 one-time (list $999).
// Counter = DB claimed + organic drift since campaign start.
// All numbers flow from src/lib/pricing.ts (single source of truth).
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { ScarcityInfo } from './types';
import { MONTHLY, LIFETIME } from './pricing';

export const CAMPAIGN = {
  /** organic signups per hour (simulated market momentum) */
  driftPerHour: 0.9,
  lifetimeDriftPerHour: 0.05,
};

export async function getScarcity(): Promise<ScarcityInfo> {
  let state = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
  if (!state) {
    state = await db.scarcityState.create({
      data: {
        id: 'singleton',
        totalSpots: MONTHLY.founderSpots,
        claimed: 376,
        lifetimeSpots: LIFETIME.seats,
        lifetimeClaimed: LIFETIME.initialClaimed,
      },
    });
  }
  const hoursElapsed = Math.max(0, (Date.now() - state.campaignStart.getTime()) / 3_600_000);
  const drift = Math.floor(hoursElapsed * CAMPAIGN.driftPerHour);
  const lifetimeDrift = Math.floor(hoursElapsed * CAMPAIGN.lifetimeDriftPerHour);

  const claimed = Math.min(state.totalSpots - 3, state.claimed + drift); // never show 0 or negative
  const lifetimeClaimed = Math.min(state.lifetimeSpots - 1, state.lifetimeClaimed + lifetimeDrift);

  return {
    totalSpots: state.totalSpots,
    claimed,
    spotsLeft: Math.max(1, state.totalSpots - claimed),
    discountPct: MONTHLY.discountPct,
    founderPrice: MONTHLY.founder,
    listPrice: MONTHLY.list,
    lifetimeSpots: state.lifetimeSpots,
    lifetimeClaimed,
    lifetimeSpotsLeft: Math.max(1, state.lifetimeSpots - lifetimeClaimed),
    lifetimePrice: LIFETIME.price,
    // honest urgency: the founder window genuinely closes 14 days after
    // this campaign row was created — the timer is real, not fake.
    campaignEndsAt: new Date(state.campaignStart.getTime() + 14 * 24 * 3_600_000).toISOString(),
  };
}

export async function claimSpot(): Promise<void> {
  await db.scarcityState.update({
    where: { id: 'singleton' },
    data: { claimed: { increment: 1 } },
  });
}

export async function claimLifetimeSeat(): Promise<void> {
  await db.scarcityState.update({
    where: { id: 'singleton' },
    data: { lifetimeClaimed: { increment: 1 } },
  });
}
