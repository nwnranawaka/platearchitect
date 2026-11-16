import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { claimSpot, claimLifetimeSeat } from '@/lib/scarcity';
import { amountCentsFor } from '@/lib/pricing';
import { isCheckoutPlan } from '@/lib/stripe';
import { emitFounderActivationOnce, sendReceiptForPlan } from '@/lib/stripe-webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/checkout/verify?session_id=cs_live_…
 * Client-side return from Stripe hosted checkout: verifies the session
 * SERVER-SIDE, flips the profile to paid (idempotent backup for webhook
 * lag), claims the scarcity seat exactly once, returns status.
 */
export async function GET(req: NextRequest) {
  const sid = req.nextUrl.searchParams.get('session_id');
  const key = process.env.STRIPE_SECRET_KEY;
  if (!sid || !key) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  try {
    const s = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sid)}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    }).then(r => r.json());

    const profileId = s?.metadata?.profileId || s?.client_reference_id;
    // AUDIT P2-3: `status === 'complete'` alone is NOT proof of payment
    // (async payment methods settle later) — only payment_status answers it.
    const paid = s?.payment_status === 'paid';
    if (!profileId || !paid) return NextResponse.json({ ok: false, paid: false });

    // Amount gate — only a session minted by our checkout route (exact
    // amountCentsFor in USD) may flip entitlement. Mirrors the webhook gate.
    const rawPlan = (s?.metadata?.plan as string | undefined) ?? (s?.mode === 'payment' ? 'lifetime' : 'monthly');
    const plan = isCheckoutPlan(rawPlan) ? rawPlan : (s?.mode === 'payment' ? 'lifetime' : 'monthly');
    const expected = amountCentsFor(plan, 'global');
    if (Number(s?.amount_total) !== expected || s?.currency !== 'usd') {
      console.error(`[checkout/verify] amount gate rejected ${sid}: ${s?.amount_total} ${s?.currency} (expected ${expected} usd)`);
      return NextResponse.json({ ok: false, paid: false, reason: 'amount mismatch' });
    }

    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return NextResponse.json({ ok: false, paid: false, error: 'profile not found' }, { status: 404 });

    if (!p.isPaid) {
      await db.profile.update({ where: { id: profileId }, data: { isPaid: true } });
      await db.payment.updateMany({
        where: { profileId, sessionRef: sid },
        data: {
          status: 'paid',
          paymentIntentId: typeof s?.payment_intent === 'string' ? s.payment_intent : undefined,
          method: Array.isArray(s?.payment_method_types) && s.payment_method_types.length > 0 ? String(s.payment_method_types[0]) : undefined,
        },
      }).catch(() => {});
      if (plan === 'lifetime') await claimLifetimeSeat().catch(() => {});
      else if (plan === 'monthly') await claimSpot().catch(() => {});
      // founder-48 activation analytics — deduped against the webhook path
      if (plan === 'launch') await emitFounderActivationOnce(profileId);
      // receipt (P1-5) — guarded by the same isPaid flip, so exactly once
      await sendReceiptForPlan(profileId, plan);
    }
    return NextResponse.json({ ok: true, paid: true, profileId, amountTotal: s?.amount_total ?? null });
  } catch (e) {
    console.error('[checkout/verify]', String((e as Error)?.message ?? e).slice(0, 120));
    return NextResponse.json({ ok: false }, { status: 200 }); // client retries via handlePaid polling
  }
}
