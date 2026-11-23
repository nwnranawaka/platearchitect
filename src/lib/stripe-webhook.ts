// ─────────────────────────────────────────────────────────────
// STRIPE WEBHOOK CORE — shared, testable payment lifecycle logic
// (audit 2026-11 P1-3/P1-5, Phase-5 refactor).
//
//  · markPaid flips entitlement EXACTLY once (idempotent by profile flag)
//  · every first flip sends the region-aware receipt email (P1-5)
//  · founder_activation is deduped across webhook + checkout/verify races
//  · charge.refunded / customer.subscription.deleted REVOKE entitlement
//    (refund / revoke policy — refunded access does not persist)
//  · amount + currency gating stays fail-closed before any grant
//
// ⚠️ STRIPE DASHBOARD REQUIREMENT (owner action — code cannot do this):
//    the webhook endpoint (account GENIUZLAB LTD, acct_1Qnw0iKDjSuGg1wp,
//    → /api/stripe/webhook) must subscribe to FOUR events:
//      checkout.session.completed · invoice.paid
//      customer.subscription.deleted · charge.refunded
//    charge.refunded handling is implemented below (:191) but refunds
//    stay invisible until the event is enabled on the endpoint
//    (Developers → Webhooks → endpoint → Update events).
//
// The route (api/stripe/webhook) keeps signature verification + raw-body
// handling and delegates here, so the whole lifecycle can be unit-tested
// hermetically with a stubbed db.
// ─────────────────────────────────────────────────────────────
import crypto from 'crypto';
import { db } from '@/lib/db';
import { claimSpot, claimLifetimeSeat } from '@/lib/scarcity';
import { amountCentsFor, offersForCountry, LKR_PER_USD } from '@/lib/pricing';
import { isCheckoutPlan } from '@/lib/stripe';
import { sendEmail, receiptEmail } from '@/lib/email';

export interface StripeEvent {
  type?: string;
  data?: { object?: Record<string, unknown> };
}

const TOLERANCE_SECONDS = 300;

/** Constant-time verification of Stripe's v1 signature scheme. */
export function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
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

/** Founder-48 activation analytics — exactly one row per profile, ever
 *  (the webhook and checkout/verify can both fire within milliseconds). */
export async function emitFounderActivationOnce(profileId: string): Promise<void> {
  try {
    const existing = await db.campaignEvent.findFirst({ where: { name: 'founder_activation', profileId } });
    if (existing) return;
    await db.campaignEvent.create({
      data: { name: 'founder_activation', profileId, props: JSON.stringify({ plan: 'launch' }) },
    });
  } catch { /* analytics never blocks entitlement */ }
}

/** Region-aware receipt (P1-5): LK profiles see the LKR label + the honest
 *  USD-charge disclosure; everyone else sees the USD amount. Best-effort. */
export async function sendReceiptForPlan(profileId: string, plan: string): Promise<void> {
  try {
    const p = await db.profile.findUnique({ where: { id: profileId }, select: { email: true, fullName: true, country: true } });
    if (!p?.email) return;
    const offer = offersForCountry(p.country)[plan as keyof ReturnType<typeof offersForCountry>];
    if (!offer) return;
    const isLk = p.country === 'Sri Lanka';
    const tpl = receiptEmail({
      name: p.fullName?.split(' ')[0]?.slice(0, 40) ?? 'there',
      email: p.email,
      planName: offer.name,
      priceLabel: offer.priceLabel,
      chargeNote: isLk ? `Card charge: US$${offer.price.toFixed(2)} (≈ ${offer.priceLabel} at the published රු${LKR_PER_USD}/USD rate — Stripe cannot debit LKR cards cross-border).` : undefined,
      cadence: offer.cadence,
    });
    await sendEmail({
      to: p.email,
      subject: tpl.subject,
      html: tpl.html,
      type: 'receipt',
      profileId,
    });
  } catch { /* receipt is never entitlement-critical */ }
}

/** Marks a profile paid exactly once, then claims the matching seat.
 *  `paymentIntentId` links the Payment row to charge.refunded events. */
export async function markPaid(
  profileId: string,
  plan: string,
  sessionId?: string | null,
  paymentIntentId?: string | null,
  method?: string | null,
): Promise<'already' | 'claimed'> {
  const p = await db.profile.findUnique({ where: { id: profileId }, select: { isPaid: true } });
  if (!p) return 'already';
  if (p.isPaid) return 'already';

  await db.profile.update({ where: { id: profileId }, data: { isPaid: true } });
  await db.payment.updateMany({
    where: { profileId },
    data: { status: 'paid', sessionRef: sessionId ?? undefined, paymentIntentId: paymentIntentId ?? undefined, method: method ?? undefined },
  });
  // runner pool = count of real paid runner payments (no synthetic drift);
  // monthly/lifetime keep their singleton counters.
  if (plan === 'lifetime') await claimLifetimeSeat().catch(() => {});
  else if (plan === 'monthly') await claimSpot().catch(() => {});
  // Founder-48 funnel: activation analytics for real launch payments
  // (4543¢) — deduped against the checkout/verify path.
  if (plan === 'launch') await emitFounderActivationOnce(profileId);
  // Receipt (P1-5): once, because the isPaid guard above makes this whole
  // function fire exactly once per profile.
  await sendReceiptForPlan(profileId, plan);
  return 'claimed';
}

/** Refund / cancellation revoke (audit P1-3): a refunded or cancelled
 *  payment must not retain paid access (30-day money-back policy). */
async function revokeByPaymentRow(profileId: string, status: 'refunded' | 'cancelled'): Promise<void> {
  await db.payment.updateMany({
    where: { profileId, status: 'paid' },
    data: { status },
  });
  await db.profile.updateMany({ where: { id: profileId, isPaid: true }, data: { isPaid: false } });
}

/** Processes one verified Stripe event. Returns the case label (for logs). */
export async function handleStripeEvent(event: StripeEvent): Promise<string> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const s = (event.data?.object ?? {}) as {
        client_reference_id?: string;
        metadata?: { profileId?: string; plan?: string };
        id?: string;
        mode?: string;
        amount_total?: number;
        currency?: string;
        payment_intent?: string;
        payment_method_types?: string[];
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
        return 'amount-rejected';
      }
      if (profileId) {
        const method = Array.isArray(s.payment_method_types) && s.payment_method_types.length > 0 ? String(s.payment_method_types[0]) : null;
        const r = await markPaid(profileId, planKey, s.id, s.payment_intent ?? null, method);
        console.log(`[stripe-webhook] checkout.session.completed → ${profileId} (${planKey}) ${r}`);
        return r;
      }
      return 'no-profile';
    }
    case 'invoice.paid': {
      // Subscription renewal — keep the flag on (idempotent). The profile
      // resolves via subscription-level metadata (set at session creation).
      const inv = (event.data?.object ?? {}) as {
        subscription_details?: { metadata?: { profileId?: string } };
      };
      const profileId = inv.subscription_details?.metadata?.profileId;
      if (profileId)
        await db.profile.updateMany({ where: { id: profileId, isPaid: false }, data: { isPaid: true } });
      return 'renewal';
    }
    case 'customer.subscription.deleted': {
      // Cancellation / non-payment — revoke access (P1-3: this now works,
      // subscription-level metadata carries profileId end-to-end).
      const sub = (event.data?.object ?? {}) as { metadata?: { profileId?: string } };
      const profileId = sub.metadata?.profileId;
      if (profileId) await revokeByPaymentRow(profileId, 'cancelled');
      return profileId ? 'revoked' : 'no-profile';
    }
    case 'charge.refunded': {
      // Refund — revoke access (P1-3). Resolves the Payment row via the
      // payment_intent captured at checkout.session.completed.
      const ch = (event.data?.object ?? {}) as { payment_intent?: string };
      if (!ch.payment_intent) return 'no-intent';
      const pay = await db.payment.findFirst({ where: { paymentIntentId: ch.payment_intent } });
      if (!pay) return 'no-row';
      await revokeByPaymentRow(pay.profileId, 'refunded');
      return 'refunded';
    }
    default:
      return 'ignored';
  }
}
