import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { OFFER, amountMinorFor } from '@/lib/pricing';
import { isCheckoutPlan } from '@/lib/stripe';
import { markPaid } from '@/lib/stripe-webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/checkout/verify?session_id=cs_live_…
 * Return from Stripe hosted checkout: verifies the session
 * server-side and flips entitlement via the shared markPaid core
 * (idempotent backup for webhook lag). Amount gate mirrors the
 * webhook: exactly amountMinorFor(plan) in LKR, or no grant.
 */
export async function GET(req: NextRequest) {
  const sid = req.nextUrl.searchParams.get('session_id');
  const key = process.env.STRIPE_SECRET_KEY;
  if (!sid || !key) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  try {
    const s = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sid)}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    }).then((r) => r.json());

    const profileId = s?.metadata?.profileId || s?.client_reference_id;
    // payment_status is the only proof of payment (async methods settle later).
    const paid = s?.payment_status === 'paid';
    if (!profileId || !paid) return NextResponse.json({ ok: false, paid: false });

    const rawPlan = (s?.metadata?.plan as string | undefined) ?? (s?.mode === 'payment' ? 'lifetime' : 'monthly');
    const plan = isCheckoutPlan(rawPlan) ? rawPlan : (s?.mode === 'payment' ? 'lifetime' : 'monthly');
    const expected = amountMinorFor(plan);
    if (Number(s?.amount_total) !== expected || s?.currency !== OFFER.stripeCurrency) {
      console.error(`[checkout/verify] amount gate rejected ${sid}: ${s?.amount_total} ${s?.currency} (expected ${expected} ${OFFER.stripeCurrency})`);
      return NextResponse.json({ ok: false, paid: false, reason: 'amount mismatch' });
    }

    const p = await db.profile.findUnique({ where: { id: profileId }, select: { id: true } });
    if (!p) return NextResponse.json({ ok: false, paid: false, error: 'profile not found' }, { status: 404 });

    await markPaid(
      profileId,
      plan,
      sid,
      typeof s?.payment_intent === 'string' ? s.payment_intent : null,
      Array.isArray(s?.payment_method_types) && s.payment_method_types.length > 0 ? String(s.payment_method_types[0]) : null,
      {
        stripeCustomerId: typeof s?.customer === 'string' ? s.customer : null,
        stripeSubscriptionId: typeof s?.subscription === 'string' ? s.subscription : null,
      },
    );
    return NextResponse.json({ ok: true, paid: true, profileId, plan, amountTotal: s?.amount_total ?? null });
  } catch (e) {
    console.error('[checkout/verify]', String((e as Error)?.message ?? e).slice(0, 120));
    return NextResponse.json({ ok: false }, { status: 200 }); // client retries via polling
  }
}
