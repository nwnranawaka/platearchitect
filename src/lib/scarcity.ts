// ─────────────────────────────────────────────────────────────
// SCARCITY ENGINE — server-authoritative founder counter.
// 500 founding spots · 80% off ($5 vs $25/mo).
// Counter = DB claimed + organic drift since campaign start.
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { ScarcityInfo } from './types';

export const CAMPAIGN = {
  totalSpots: 500,
  discountPct: 80,
  founderPrice: 5,
  listPrice: 25,
  /** organic signups per hour (simulated market momentum) */
  driftPerHour: 0.9,
};

export async function getScarcity(): Promise<ScarcityInfo> {
  let state = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
  if (!state) {
    state = await db.scarcityState.create({ data: { id: 'singleton', totalSpots: 500, claimed: 376 } });
  }
  const hoursElapsed = Math.max(0, (Date.now() - state.campaignStart.getTime()) / 3_600_000);
  const drift = Math.floor(hoursElapsed * CAMPAIGN.driftPerHour);
  const claimed = Math.min(state.totalSpots - 3, state.claimed + drift); // never show 0 or negative
  const spotsLeft = Math.max(1, state.totalSpots - claimed);
  return {
    totalSpots: state.totalSpots,
    claimed,
    spotsLeft,
    discountPct: CAMPAIGN.discountPct,
    founderPrice: CAMPAIGN.founderPrice,
    listPrice: CAMPAIGN.listPrice,
  };
}

export async function claimSpot(): Promise<void> {
  await db.scarcityState.update({
    where: { id: 'singleton' },
    data: { claimed: { increment: 1 } },
  });
}
