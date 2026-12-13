// ─────────────────────────────────────────────────────────────
// STRIPE WEBHOOK CORE — shared, testable payment lifecycle logic
// (audit 2026-11 P1-3/P1-5, Phase-5 refactor).
//
//  · markPaid flips entitlement EXACTLY once (idempotent by profile flag)
//    and records planTier / currentPeriodEnd / guaranteeEndsAt / Stripe ids
//  · every first flip sends the LKR receipt email (P1-5)
//  · founder_activation is deduped across webhook + checkout/verify races
//  · charge.refunded REVOKES entitlement immediately
//  · customer.subscription.deleted marks cancelled but keeps access
//    until currentPeriodEnd (the period already paid for)
//  · amount gate: amountMinorFor(plan) in 'lkr', fail-closed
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
import { OFFER, amountMinorFor, currentPeriodEndFor, guaranteeEndsAtFor, type CheckoutPlan } from '@/lib/pricing';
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


/** Founder activation analytics — exactly one row per profile, ever
 *  (the webhook and checkout/verify can both fire within milliseconds). */
export async function emitFounderActivationOnce(profileId: string): Promise<void> {
  try {
    const existing = await db.campaignEvent.findFirst({ where: { name: 'founder_activation', profileId } });
    if (existing) return;
    await db.campaignEvent.create({
      data: { name: 'founder_activation', profileId, props: JSON.stringify({ plan: 'annual' }) },
    });
  } catch { /* analytics never blocks entitlement */ }
}

/** LKR receipt (P1-5): display === charge, with renewal + guarantee copy. */
export async function sendReceiptForPlan(profileId: string, plan: string): Promise<void> {
  try {
    if (!isCheckoutPlan(plan)) return;
    const p = await db.profile.findUnique({ where: { id: profileId }, select: { email: true, fullName: true, country: true } });
    if (!p?.email) return;
    const offer = OFFER.plans[plan];
    const tpl = receiptEmail({
      name: p.fullName?.split(' ')[0]?.slice(0, 40) ?? 'there',
      email: p.email,
      planName: offer.name,
      priceLabel: offer.priceLabel,
      cadence: offer.cadence,
      renewalNote: offer.renewalCopy,
      guaranteeNote: OFFER.guaranteeCopy,
    });
    await sendEmail({ to: p.email, subject: tpl.subject, html: tpl.html, type: 'receipt', profileId });
  } catch { /* receipt is never entitlement-critical */ }
}

export interface MarkPaidIds {
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  /** Stripe-reported period end; computed from the plan when absent. */
  currentPeriodEnd?: Date | null;
}

/**
 * Marks a profile paid and records the full entitlement state.
 * Receipt + activation fire only on the first flip; a repeat call
 * (webhook/verify race, renewal checkout) refreshes ids/period only.
 */
export async function markPaid(
  profileId: string,
  plan: string,
  sessionId?: string | null,
  paymentIntentId?: string | null,
  method?: string | null,
  ids: MarkPaidIds = {},
): Promise<'already' | 'claimed'> {
  if (!isCheckoutPlan(plan)) return 'already';
  const p = await db.profile.findUnique({
    where: { id: profileId },
    select: { isPaid: true, guaranteeEndsAt: true },
  });
  if (!p) return 'already';
  const firstFlip = !p.isPaid;
  const now = new Date();
  const periodEnd = ids.currentPeriodEnd ?? currentPeriodEndFor(plan, now);

  await db.profile.update({
    where: { id: profileId },
    data: {
      isPaid: true,
      planTier: plan,
      subscriptionStatus: 'active',
      currentPeriodEnd: periodEnd,
      // Guarantee runs 30 days from first activation; never shorten it.
      guaranteeEndsAt: p.guaranteeEndsAt ?? guaranteeEndsAtFor(now),
      ...(ids.stripeCustomerId ? { stripeCustomerId: ids.stripeCustomerId } : {}),
      ...(ids.stripeSubscriptionId ? { stripeSubscriptionId: ids.stripeSubscriptionId } : {}),
    },
  });
  await db.payment.updateMany({
    where: { profileId },
    data: {
      status: 'paid',
      plan,
      currency: OFFER.stripeCurrency,
      amountCents: amountMinorFor(plan),
      currentPeriodEnd: periodEnd,
      sessionRef: sessionId ?? undefined,
      paymentIntentId: paymentIntentId ?? undefined,
      method: method ?? undefined,
    },
  });
  if (!firstFlip) return 'already';
  await emitFounderActivationOnce(profileId);
  await sendReceiptForPlan(profileId, plan);
  return 'claimed';
}

/** Refund revoke: refunded access does not persist. */
async function revokeByPaymentRow(profileId: string, status: 'refunded' | 'cancelled'): Promise<void> {
  await db.payment.updateMany({ where: { profileId, status: 'paid' }, data: { status } });
  await db.profile.updateMany({
    where: { id: profileId, isPaid: true },
    data: { isPaid: false, subscriptionStatus: status },
  });
}

const asId = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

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
        customer?: unknown;
        subscription?: unknown;
        payment_method_types?: string[];
      };
      const profileId = s.metadata?.profileId || s.client_reference_id;
      const rawPlan = s.metadata?.plan || (s.mode === 'payment' ? 'lifetime' : 'monthly');
      const plan: CheckoutPlan = isCheckoutPlan(rawPlan) ? rawPlan : (s.mode === 'payment' ? 'lifetime' : 'monthly');
      // Amount gate — a session we minted always charges exactly
      // amountMinorFor(plan) in LKR (pricing.ts single source).
      const expected = amountMinorFor(plan);
      if (s.amount_total !== expected || s.currency !== OFFER.stripeCurrency) {
        console.error(`[stripe-webhook] amount gate rejected session ${s.id}: ${s.amount_total} ${s.currency} (expected ${expected} ${OFFER.stripeCurrency})`);
        return 'amount-rejected';
      }
      if (!profileId) return 'no-profile';
      const method = Array.isArray(s.payment_method_types) && s.payment_method_types.length > 0 ? String(s.payment_method_types[0]) : null;
      const r = await markPaid(profileId, plan, s.id, s.payment_intent ?? null, method, {
        stripeCustomerId: asId(s.customer),
        stripeSubscriptionId: asId(s.subscription),
      });
      console.log(`[stripe-webhook] checkout.session.completed → ${profileId} (${plan}) ${r}`);
      return r;
    }
    case 'invoice.paid': {
      // Subscription renewal — extend the paid period. Profile/plan
      // resolve via subscription-level metadata (set at checkout).
      const inv = (event.data?.object ?? {}) as {
        amount_paid?: number;
        currency?: string;
        customer?: unknown;
        subscription?: unknown;
        subscription_details?: { metadata?: { profileId?: string; plan?: string } };
        lines?: { data?: { period?: { end?: number } }[] };
      };
      const profileId = inv.subscription_details?.metadata?.profileId;
      if (!profileId) return 'no-profile';
      const rawPlan = inv.subscription_details?.metadata?.plan;
      const plan: CheckoutPlan | null = isCheckoutPlan(rawPlan) ? rawPlan : null;
      if (plan && typeof inv.amount_paid === 'number') {
        const expected = amountMinorFor(plan);
        if (inv.amount_paid !== expected || inv.currency !== OFFER.stripeCurrency) {
          console.error(`[stripe-webhook] invoice amount gate rejected: ${inv.amount_paid} ${inv.currency} (expected ${expected} ${OFFER.stripeCurrency})`);
          return 'amount-rejected';
        }
      }
      const lineEnd = inv.lines?.data?.[0]?.period?.end;
      const periodEnd = typeof lineEnd === 'number'
        ? new Date(lineEnd * 1000)
        : plan ? currentPeriodEndFor(plan) : undefined;
      await db.profile.updateMany({
        where: { id: profileId },
        data: {
          isPaid: true,
          subscriptionStatus: 'active',
          ...(plan ? { planTier: plan } : {}),
          ...(periodEnd !== undefined ? { currentPeriodEnd: periodEnd } : {}),
          ...(asId(inv.customer) ? { stripeCustomerId: asId(inv.customer) } : {}),
          ...(asId(inv.subscription) ? { stripeSubscriptionId: asId(inv.subscription) } : {}),
        },
      });
      if (periodEnd !== undefined) {
        await db.payment.updateMany({
          where: { profileId, status: 'paid' },
          data: { currentPeriodEnd: periodEnd },
        }).catch(() => {});
      }
      return 'renewal';
    }
    case 'customer.subscription.deleted': {
      // Cancellation: stop future renewals, keep the paid period.
      // Access ends at currentPeriodEnd, not at the cancel click.
      const sub = (event.data?.object ?? {}) as {
        id?: string;
        metadata?: { profileId?: string; plan?: string };
        current_period_end?: number;
      };
      const profileId = sub.metadata?.profileId;
      if (!profileId) return 'no-profile';
      const profile = await db.profile.findUnique({
        where: { id: profileId },
        select: { isPaid: true, currentPeriodEnd: true },
      }).catch(() => null);
      const periodEnd = typeof sub.current_period_end === 'number'
        ? new Date(sub.current_period_end * 1000)
        : profile?.currentPeriodEnd ?? null;
      const periodOver = !periodEnd || periodEnd.getTime() <= Date.now();
      if (periodOver) {
        await revokeByPaymentRow(profileId, 'cancelled');
        return 'revoked';
      }
      await db.profile.updateMany({
        where: { id: profileId },
        data: { subscriptionStatus: 'cancelled', currentPeriodEnd: periodEnd },
      });
      return 'cancelled';
    }
    case 'charge.refunded': {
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
