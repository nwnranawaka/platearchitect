// ─────────────────────────────────────────────────────────────
// /api/stripe/webhook — the source of truth for real payments.
//
// Demo checkout marks users paid instantly; in LIVE mode the
// webhook is what flips `isPaid`. Zero SDK: Stripe's signature
// scheme is HMAC-SHA256 over "{timestamp}.{payload}" compared
// against the v1 entries of the Stripe-Signature header.
//
// Configure in Stripe Dashboard → Developers → Webhooks:
//   endpoint: https://<your-domain>/api/stripe/webhook
//   events:   checkout.session.completed,
//             invoice.paid,
//             customer.subscription.deleted
// env: STRIPE_WEBHOOK_SECRET (=whsec_…)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { claimSpot, claimLifetimeSeat } from '@/lib/scarcity';
import { amountCentsFor } from '@/lib/pricing';
import { isCheckoutPlan } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const TOLERANCE_SECONDS = 300;

/** Constant-time verification of Stripe's v1 signature scheme. */
function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
  try {
    const parts = header.split(',').reduce<Record<string, string[]>>((acc, kv) => {
      const [k, v] = kv.split('=');
      if (!k || !v) return acc;
      (acc[k] ||= []).push(v);
      return acc;
    }, {});
    const timestamp = parts.t?.[0];
    const v1 = parts.v1 ?? [];
    if (!timestamp || v1.length === 0) return false;

    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${payload}`, 'utf8')
      .digest('hex');
    return v1.some((sig) =>
      crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))
    );
  } catch {
    return false;
  }
}

/** Marks a profile paid exactly once, then claims the matching seat. */
async function markPaid(
  profileId: string,
  plan: string,
  sessionId?: string | null,
): Promise<'already' | 'claimed'> {
  const p = await db.profile.findUnique({ where: { id: profileId }, select: { isPaid: true } });
  if (!p) return 'already';
  if (p.isPaid) return 'already';

  await db.profile.update({ where: { id: profileId }, data: { isPaid: true } });
  await db.payment.updateMany({
    where: { profileId },
    data: { status: 'paid', sessionRef: sessionId ?? undefined },
  });
  // runner pool = count of real paid runner payments (no synthetic drift);
  // monthly/lifetime keep their singleton counters.
  if (plan === 'lifetime') await claimLifetimeSeat().catch(() => {});
  else if (plan === 'monthly') await claimSpot().catch(() => {});
  // Founder-48 funnel: activation analytics for real launch payments
  // (4543¢). Additive only — never blocks entitlement.
  if (plan === 'launch') {
    await db.campaignEvent
      .create({ data: { name: 'founder_activation', profileId, props: JSON.stringify({ plan: 'launch' }) } })
      .catch(() => {});
  }
  return 'claimed';
}

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';

  if (!WEBHOOK_SECRET) {
    // No secret configured — accept nothing (fail closed). The demo
    // funnel continues to work without this route.
    return NextResponse.json({ received: false, reason: 'webhook secret not configured' }, { status: 503 });
  }
  if (!verifyStripeSignature(payload, sig, WEBHOOK_SECRET)) {
    return NextResponse.json({ received: false, reason: 'bad signature' }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ received: false, reason: 'bad json' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = (event.data?.object ?? {}) as {
          client_reference_id?: string;
          metadata?: { profileId?: string; plan?: string };
          id?: string;
          mode?: string;
          amount_total?: number;
          currency?: string;
        };
        const profileId = s.metadata?.profileId || s.client_reference_id;
        const plan = s.metadata?.plan || (s.mode === 'payment' ? 'lifetime' : 'monthly');
        // Amount gate — a session we minted always charges exactly
        // amountCentsFor(plan) in USD (pricing.ts single source). Reject
        // anything else before granting entitlement. Update together with
        // pricing changes.
        const planKey = isCheckoutPlan(plan) ? plan : (s.mode === 'payment' ? 'lifetime' : 'monthly');
        const expected = amountCentsFor(planKey, 'global');
        if (s.amount_total !== expected || s.currency !== 'usd') {
          console.error(`[stripe-webhook] amount gate rejected session ${s.id}: ${s.amount_total} ${s.currency} (expected ${expected} usd)`);
          break;
        }
        if (profileId) {
          const r = await markPaid(profileId, plan, s.id);
          console.log(`[stripe-webhook] checkout.session.completed → ${profileId} (${plan}) ${r}`);
        }
        break;
      }
      case 'invoice.paid': {
        // Subscription renewal — keep the flag on (idempotent).
        const inv = (event.data?.object ?? {}) as {
          subscription_details?: { metadata?: { profileId?: string } };
        };
        const profileId = inv.subscription_details?.metadata?.profileId;
        if (profileId)
          await db.profile.updateMany({ where: { id: profileId, isPaid: false }, data: { isPaid: true } });
        break;
      }
      case 'customer.subscription.deleted': {
        // Cancellation / non-payment — revoke access.
        const sub = (event.data?.object ?? {}) as { metadata?: { profileId?: string } };
        const profileId = sub.metadata?.profileId;
        if (profileId)
          await db.profile.updateMany({ where: { id: profileId }, data: { isPaid: false } });
        break;
      }
      default:
        break; // unhandled events acknowledged silently
    }
  } catch (e) {
    console.error('[stripe-webhook] handler error:', e);
    // 500 → Stripe retries with backoff.
    return NextResponse.json({ received: false }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
