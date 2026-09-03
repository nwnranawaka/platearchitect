import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createStripeCheckout, STRIPE_ENABLED } from '@/lib/stripe';
import { claimSpot } from '@/lib/scarcity';

export const runtime = 'nodejs';

/**
 * POST /api/checkout — creates a Stripe Checkout subscription
 * session ($5/mo founder price, Apple Pay + Google Pay enabled on
 * the hosted page). Falls back to DEMO mode when no Stripe key
 * is configured, simulating a successful 1-click payment.
 */
export async function POST(req: NextRequest) {
  try {
    const { profileId } = (await req.json()) as { profileId?: string };
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });

    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    if (p.isPaid) return NextResponse.json({ ok: true, alreadyPaid: true });

    const origin = req.nextUrl.origin;
    const session = await createStripeCheckout({ profileId, origin });

    await db.payment.upsert({
      where: { profileId },
      update: { provider: session.mode, status: 'pending', sessionRef: session.sessionId },
      create: { profileId, provider: session.mode, status: 'pending', sessionRef: session.sessionId, amountCents: 500 },
    });

    if (session.mode === 'live' && session.url) {
      return NextResponse.json({ ok: true, mode: 'live', checkoutUrl: session.url });
    }

    // ── DEMO MODE: simulate instant successful subscription ──
    await db.profile.update({ where: { id: profileId }, data: { isPaid: true } });
    await db.payment.update({
      where: { profileId },
      data: { status: 'paid', sessionRef: session.sessionId },
    });
    await claimSpot().catch(() => {});

    return NextResponse.json({ ok: true, mode: 'demo', sessionId: session.sessionId });
  } catch (e) {
    console.error('[checkout] error', e);
    return NextResponse.json({ error: 'Checkout failed' }, { status: 500 });
  }
}

/** GET /api/checkout — reports whether real Stripe is configured */
export async function GET() {
  return NextResponse.json({ stripeEnabled: STRIPE_ENABLED });
}
