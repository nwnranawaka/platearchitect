import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createStripeCheckout, STRIPE_ENABLED, isCheckoutPlan, amountCentsFor } from '@/lib/stripe';
import { claimSpot, claimLifetimeSeat } from '@/lib/scarcity';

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

    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    if (p.isPaid) return NextResponse.json({ ok: true, alreadyPaid: true });

    const origin = req.nextUrl.origin;
    const session = await createStripeCheckout({ profileId, origin, plan: offer });
    const amountCents = amountCentsFor(offer);

    await db.payment.upsert({
      where: { profileId },
      update: { provider: session.mode, status: 'pending', sessionRef: session.sessionId, amountCents },
      create: { profileId, provider: session.mode, status: 'pending', sessionRef: session.sessionId, amountCents },
    });

    if (session.mode === 'live' && session.url) {
      return NextResponse.json({ ok: true, mode: 'live', plan: offer, checkoutUrl: session.url });
    }

    // ── DEMO MODE: simulate instant successful payment ──
    await db.profile.update({ where: { id: profileId }, data: { isPaid: true } });
    await db.payment.update({
      where: { profileId },
      data: { status: 'paid', sessionRef: session.sessionId, amountCents },
    });
    if (offer === 'lifetime') await claimLifetimeSeat().catch(() => {});
    else await claimSpot().catch(() => {});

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
