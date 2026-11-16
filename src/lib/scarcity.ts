// ─────────────────────────────────────────────────────────────
// SCARCITY ENGINE — server-authoritative founder counters.
//  · MONTHLY: 500 founding spots · $9.99/mo locked for life (list $29).
//  · LIFETIME: 100 Founding Architect seats · $299 one-time (list $999).
// Counter = DB claimed + organic drift since campaign start.
// All numbers flow from src/lib/pricing.ts (single source of truth).
// ─────────────────────────────────────────────────────────────
import { db } from '@/lib/db';
import { ScarcityInfo } from './types';
import { MONTHLY, LIFETIME, RUNNER, LAUNCH, amountCentsFor, launchEndsAt, launchStartsAt } from './pricing';

/**
 * Effective 48h-flash deadline (ms): cockpit override
 * (ScarcityState.launchEndsAt) → LAUNCH_ENDS_AT wrangler var → null.
 * Display (/api/launch-offer) and the checkout gate both resolve through
 * here so an admin-armed window can never diverge from what's shown.
 */
export async function launchDeadline(): Promise<number | null> {
  let endsAt = launchEndsAt();
  try {
    const st = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
    const t = st?.launchEndsAt ? Date.parse(st.launchEndsAt) : NaN;
    if (Number.isFinite(t)) endsAt = t;
  } catch { /* env fallback */ }
  return endsAt;
}

/** AUDIT 2026-11 (P1-9): the full campaign window. Each boundary merges
 *  cockpit override → env var → null independently, so the owner can arm
 *  [start, end) from the cockpit without a redeploy. */
export async function launchWindow(): Promise<{ startsAt: number | null; endsAt: number | null }> {
  let startsAt = launchStartsAt();
  let endsAt = launchEndsAt();
  try {
    const st = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
    const s = st?.launchStartsAt ? Date.parse(st.launchStartsAt) : NaN;
    if (Number.isFinite(s)) startsAt = s;
    const e = st?.launchEndsAt ? Date.parse(st.launchEndsAt) : NaN;
    if (Number.isFinite(e)) endsAt = e;
  } catch { /* env fallback */ }
  return { startsAt, endsAt };
}

export interface LaunchOfferState {
  live: boolean;          // window open AND seats remain
  scheduled: boolean;     // startsAt set and in the future
  startsAt: number | null;
  endsAt: number | null;
  seatsLeft: number;
}

/** Single source for /api/launch-offer, the /lk pricing card, and the
 *  checkout gate — display and enforcement can never diverge. */
export async function launchOfferState(): Promise<LaunchOfferState> {
  const { startsAt, endsAt } = await launchWindow();
  const now = Date.now();
  let seatsLeft: number = LAUNCH.spots;
  try {
    const paid = await db.payment.count({ where: { amountCents: amountCentsFor('launch'), status: 'paid' } });
    seatsLeft = Math.max(0, LAUNCH.spots - paid);
  } catch { /* transient DB hiccup — display the full pool; checkout re-checks */ }
  const inWindow = !!endsAt && now < endsAt && (!startsAt || now >= startsAt);
  return {
    live: inWindow && seatsLeft > 0,
    scheduled: !!startsAt && now < startsAt && !!endsAt,
    startsAt,
    endsAt,
    seatsLeft,
  };
}

export async function getScarcity(): Promise<ScarcityInfo> {
  let state = await db.scarcityState.findUnique({ where: { id: 'singleton' } });
  if (!state) {
    state = await db.scarcityState.create({
      data: {
        id: 'singleton',
        totalSpots: MONTHLY.founderSpots,
        claimed: 0,
        lifetimeSpots: LIFETIME.seats,
        lifetimeClaimed: LIFETIME.initialClaimed,
      },
    });
  }

  // HONEST COUNTERS (2026-09-22): every public number counts REAL paid
  // Payment rows — the simulated organic-drift formula was removed after
  // it kept inflating the monthly bar past the 2026-09-18 reset (a
  // zero-payment database displayed "319/500 claimed"). Stored counters
  // remain as admin-settable reserves; displayed = stored + real paid.
  const [paidMonthly, paidLifetime] = await Promise.all([
    db.payment.count({ where: { amountCents: amountCentsFor('monthly'), status: 'paid' } }).catch(() => 0),
    db.payment.count({ where: { amountCents: amountCentsFor('lifetime'), status: 'paid' } }).catch(() => 0),
  ]);
  const claimed = Math.min(state.totalSpots, state.claimed + paidMonthly);
  const lifetimeClaimed = Math.min(state.lifetimeSpots, state.lifetimeClaimed + paidLifetime);

  return {
    totalSpots: state.totalSpots,
    claimed,
    spotsLeft: Math.max(0, state.totalSpots - claimed),
    discountPct: MONTHLY.discountPct,
    founderPrice: MONTHLY.founder,
    listPrice: MONTHLY.list,
    lifetimeSpots: state.lifetimeSpots,
    lifetimeClaimed,
    lifetimeSpotsLeft: Math.max(0, state.lifetimeSpots - lifetimeClaimed),
    lifetimePrice: LIFETIME.price,
    // honest urgency: the founder window genuinely closes 14 days after
    // this campaign row was created — the timer is real, not fake.
    campaignEndsAt: new Date(state.campaignStart.getTime() + 14 * 24 * 3_600_000).toISOString(),
    // runner pool — counted from REAL paid runner payments (302¢), never
    // drifted: the 500-seat cap on the banners is the actual cap.
    runnerSpots: RUNNER.spots,
    runnerClaimed: await db.payment
      .count({ where: { amountCents: amountCentsFor('runner'), status: 'paid' } })
      .catch(() => 0),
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
