import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createStripeCheckout, STRIPE_ENABLED, isCheckoutPlan } from '@/lib/stripe';
import { amountCentsFor, RUNNER, LAUNCH, regionForCountry } from '@/lib/pricing';
import { claimSpot, claimLifetimeSeat, launchDeadline } from '@/lib/scarcity';
import { JOG_COOKIE, verifyJogValue } from '@/lib/jog-offer';

export const runtime = 'nodejs';

/**
 * POST /api/checkout — creates a Stripe Checkout session for the
 * selected offer ($9.99/mo founder subscription OR $299 one-time
 * lifetime Founding Architect seat; Apple Pay + Google Pay enabled
 * on the hosted page). Falls back to DEMO mode when no Stripe key
 * is configured, simulating a successful 1-click payment.
 */
export async function POST(req: NextRequest) {
  try {
    const { profileId, plan } = (await req.json()) as { profileId?: string; plan?: string };
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
    const offer = isCheckoutPlan(plan) ? plan : 'monthly';

    // ── runner gate: signed 24h offer cookie + real 500-seat pool ──
    if (offer === 'runner') {
      const jog = await verifyJogValue(req.cookies.get(JOG_COOKIE)?.value);
      if (!jog) {
        return NextResponse.json(
          { error: 'ඔබේ දිවිගෙන මිල කල් ඉකුත් වී ඇත — banner එකේ QR නැවත scan කරන්න (24h window). Runner window expired — rescan the banner QR.' },
          { status: 400 },
        );
      }
      const paidRunners = await db.payment.count({
        where: { amountCents: amountCentsFor('runner'), status: 'paid' },
      });
      if (paidRunners >= RUNNER.spots) {
        return NextResponse.json(
          { error: 'දිවිගෙන ස්ථාන 500 සම්පූර්ණයි — සම්ප්‍රදායික මිලට දායක වන්න. Runner pool is full.' },
          { status: 410 },
        );
      }
    }

    // ── launch gate: server-authoritative 48h deadline + real 500-seat pool ──
    if (offer === 'launch') {
      const endsAt = await launchDeadline();
      if (!endsAt || Date.now() >= endsAt) {
        return NextResponse.json(
          { error: 'The 48-hour launch offer has ended — the standard founding offers are still available. දියත් කිරීමේ විශේෂ මිල අවසන් වී ඇත.' },
          { status: 410 },
        );
      }
      const paidLaunch = await db.payment.count({
        where: { amountCents: amountCentsFor('launch'), status: 'paid' },
      });
      if (paidLaunch >= LAUNCH.spots) {
        return NextResponse.json(
          { error: 'Launch pool is full (500) — the standard founding offers are still available. දියත් කිරීමේ ස්ථාන 500 සම්පූර්ණයි.' },
          { status: 410 },
        );
      }
    }

    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    if (p.isPaid) return NextResponse.json({ ok: true, alreadyPaid: true });

    const origin = req.nextUrl.origin;
    const region = regionForCountry(p.country);
    const session = await createStripeCheckout({ profileId, email: p.email ?? undefined, origin, plan: offer, region });
    const amountCents = amountCentsFor(offer, region);

    await db.payment.upsert({
      where: { profileId },
      update: { provider: session.mode, status: 'pending', sessionRef: session.sessionId, amountCents },
      create: { profileId, provider: session.mode, status: 'pending', sessionRef: session.sessionId, amountCents },
    });

    if (session.mode === 'live' && session.url) {
      return NextResponse.json({ ok: true, mode: 'live', plan: offer, checkoutUrl: session.url });
    }

    // LIVE keys configured but Stripe failed to mint a session → NEVER
    // simulate payment (that would grant access for free). Fail closed;
    // the client can retry.
    if (STRIPE_ENABLED) {
      console.error('[checkout] live session creation failed — refusing demo fallback');
      return NextResponse.json({ error: 'Checkout temporarily unavailable — please retry' }, { status: 502 });
    }

    // ── DEMO MODE (no Stripe key): simulate instant successful payment ──
    await db.profile.update({ where: { id: profileId }, data: { isPaid: true } });
    await db.payment.update({
      where: { profileId },
      data: { status: 'paid', sessionRef: session.sessionId, amountCents },
    });
    if (offer === 'lifetime') await claimLifetimeSeat().catch(() => {});
    else if (offer === 'monthly') await claimSpot().catch(() => {});

    return NextResponse.json({ ok: true, mode: 'demo', plan: offer, sessionId: session.sessionId });
  } catch (e) {
    console.error('[checkout] error', e);
    return NextResponse.json({ error: 'Checkout failed' }, { status: 500 });
  }
}

/** GET /api/checkout — reports whether real Stripe is configured */
export async function GET() {
  return NextResponse.json({ stripeEnabled: STRIPE_ENABLED });
}
