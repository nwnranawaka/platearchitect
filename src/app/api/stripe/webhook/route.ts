// ─────────────────────────────────────────────────────────────
// /api/stripe/webhook — the source of truth for real payments.
//
// Signature verification + raw-body handling live HERE; entitlement
// lifecycle lives in src/lib/stripe-webhook.ts (unit-testable).
//
// Zero SDK: Stripe's signature scheme is HMAC-SHA256 over
// "{timestamp}.{payload}" compared against the v1 entries of the
// Stripe-Signature header.
//
// Configure in Stripe Dashboard → Developers → Webhooks:
//   endpoint: https://<your-domain>/api/stripe/webhook
//   events:   checkout.session.completed,
//             invoice.paid,
//             customer.subscription.deleted,
//             charge.refunded
// env: STRIPE_WEBHOOK_SECRET (=whsec_…)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { verifyStripeSignature, handleStripeEvent, type StripeEvent } from '@/lib/stripe-webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    // No secret configured — accept nothing (fail closed). The demo
    // funnel continues to work without this route.
    return NextResponse.json({ received: false, reason: 'webhook secret not configured' }, { status: 503 });
  }
  if (!verifyStripeSignature(payload, sig, secret)) {
    return NextResponse.json({ received: false, reason: 'bad signature' }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ received: false, reason: 'bad json' }, { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (e) {
    console.error('[stripe-webhook] handler error:', e);
    // 500 → Stripe retries with backoff.
    return NextResponse.json({ received: false }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
