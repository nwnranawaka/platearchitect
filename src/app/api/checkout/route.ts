import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { createStripeCheckout, STRIPE_ENABLED, isCheckoutPlan } from '@/lib/stripe';
import { OFFER, RUNNER, amountMinorFor, currentPeriodEndFor, guaranteeEndsAtFor } from '@/lib/pricing';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { JOG_COOKIE, verifyJogValue } from '@/lib/jog-offer';

export const runtime = 'nodejs';

/**
 * POST /api/checkout — creates a Stripe Checkout session in LKR
 * (display === charge): Founder Annual Rs 14,900/yr, Monthly
 * Rs 3,280/mo, Lifetime Rs 68,705 once, legacy Runner Rs 990/mo.
 * Demo mode simulates payment ONLY when no Stripe key is configured;
 * with a key present, any Stripe failure fails closed (502).
 */
export async function POST(req: NextRequest) {
  try {
    const { profileId, plan } = (await req.json()) as { profileId?: string; plan?: string };
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
    if (plan !== undefined && !isCheckoutPlan(plan)) {
      return NextResponse.json({ error: 'Unknown plan' }, { status: 400 });
    }
    if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    if (!rateLimit(clientKey(req, 'checkout'), 10, 60 * 60_000)) {
      return NextResponse.json({ error: 'Too many checkout attempts — try again shortly' }, { status: 429 });
    }
    const offer = isCheckoutPlan(plan) ? plan : 'annual';

    // Legacy runner gate: signed 24h offer cookie + real pool cap.
    if (offer === 'runner') {
      const jog = await verifyJogValue(req.cookies.get(JOG_COOKIE)?.value);
      if (!jog) {
        return NextResponse.json(
          { error: 'Runner window expired — rescan the banner QR.' },
          { status: 400 },
        );
      }
      const paidRunners = await db.payment.count({
        where: { amountCents: amountMinorFor('runner'), status: 'paid' },
      });
      if (paidRunners >= RUNNER.spots) {
        return NextResponse.json({ error: 'Runner pool is full.' }, { status: 410 });
      }
    }

    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    if (p.isPaid) return NextResponse.json({ ok: true, alreadyPaid: true });
    // P0: no payment against unverified email (social provider-verified exempt)
    if (p.email && !p.emailVerifiedAt && (!p.authProvider || p.authProvider === 'email')) {
      return NextResponse.json({ error: 'Please verify your email with the 6-digit code before payment', code: 'email_unverified' }, { status: 403 });
    }
    await db.profile.update({ where: { id: profileId }, data: { selectedPlan: offer } }).catch(() => {});

    const origin = req.nextUrl.origin;
    let session;
    try {
      session = await createStripeCheckout({ profileId, email: p.email ?? undefined, origin, plan: offer });
    } catch {
      // Key present but Stripe failed — fail closed, never demo-grant.
      console.error('[checkout] live session creation failed — refusing demo fallback');
      return NextResponse.json({ error: 'Checkout temporarily unavailable — please retry' }, { status: 502 });
    }
    const amountMinor = amountMinorFor(offer);

    await db.payment.upsert({
      where: { profileId },
      update: {
        provider: session.mode, status: 'pending', sessionRef: session.sessionId,
        amountCents: amountMinor, currency: OFFER.stripeCurrency, plan: offer,
      },
      create: {
        profileId, provider: session.mode, status: 'pending', sessionRef: session.sessionId,
        amountCents: amountMinor, currency: OFFER.stripeCurrency, plan: offer,
      },
    });

    if (session.mode === 'live' && session.url) {
      return NextResponse.json({ ok: true, mode: 'live', plan: offer, checkoutUrl: session.url });
    }
    if (STRIPE_ENABLED) {
      console.error('[checkout] live session creation failed — refusing demo fallback');
      return NextResponse.json({ error: 'Checkout temporarily unavailable — please retry' }, { status: 502 });
    }

    // DEMO MODE (no Stripe key configured): simulate instant payment.
    const now = new Date();
    const periodEnd = currentPeriodEndFor(offer, now);
    await db.profile.update({
      where: { id: profileId },
      data: {
        isPaid: true, planTier: offer, subscriptionStatus: 'active',
        currentPeriodEnd: periodEnd, guaranteeEndsAt: guaranteeEndsAtFor(now),
      },
    });
    await db.payment.update({
      where: { profileId },
      data: { status: 'paid', sessionRef: session.sessionId, amountCents: amountMinor, currentPeriodEnd: periodEnd },
    });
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
