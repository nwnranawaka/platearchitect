// ─────────────────────────────────────────────────────────────
// STRIPE CHECKOUT LAYER — LKR, display === charge (pricing.ts).
//  · annual   → subscription, Rs 14,900/year, renewal locked at
//               Rs 14,900 while continuously active
//  · monthly  → subscription, Rs 3,280/month
//  · lifetime → one-time payment, Rs 68,705, no renewals
//  · runner   → legacy subscription, Rs 990/month (jog gate only)
// Real Stripe Checkout when STRIPE_SECRET_KEY is present. Demo mode
// exists ONLY when no key is configured: if a key is present and
// Stripe fails, this throws — never simulate a payment.
// ─────────────────────────────────────────────────────────────
import { OFFER, amountMinorFor, type CheckoutPlan, type Region } from './pricing';

export const STRIPE_ENABLED = !!process.env.STRIPE_SECRET_KEY;

export interface CheckoutSession {
  url: string | null; // null → demo mode (no key configured)
  sessionId: string;
  mode: 'live' | 'demo';
  plan: CheckoutPlan;
  /** LKR minor units (legacy field name). */
  amountCents: number;
  amountMinor: number;
  currency: 'lkr';
}

export { amountMinorFor };
export { amountCentsFor } from './pricing';

export function isCheckoutPlan(v: unknown): v is CheckoutPlan {
  return v === 'annual' || v === 'monthly' || v === 'lifetime' || v === 'runner';
}

export async function createStripeCheckout(opts: {
  profileId: string;
  email?: string;
  origin: string;
  plan: CheckoutPlan;
  region?: Region;
}): Promise<CheckoutSession> {
  const key = process.env.STRIPE_SECRET_KEY;
  const amountMinor = amountMinorFor(opts.plan);
  const base = {
    sessionId: `cs_demo_${opts.plan}_${opts.profileId}`,
    plan: opts.plan,
    amountCents: amountMinor,
    amountMinor,
    currency: 'lkr' as const,
  };
  if (!key) return { url: null, mode: 'demo', ...base };

  const plan = OFFER.plans[opts.plan];
  const isLifetime = opts.plan === 'lifetime';
  const body = new URLSearchParams();
  body.set('mode', isLifetime ? 'payment' : 'subscription');
  body.set('ui_mode', 'hosted');
  body.set('success_url', `${opts.origin}/?session_id={CHECKOUT_SESSION_ID}#/dashboard`);
  body.set('cancel_url', `${opts.origin}/#/paywall`);
  body.set('line_items[0][quantity]', '1');
  body.set('line_items[0][price_data][currency]', OFFER.stripeCurrency);
  body.set('line_items[0][price_data][unit_amount]', String(amountMinor));
  body.set('line_items[0][price_data][product_data][name]', plan.productName);
  body.set(
    'line_items[0][price_data][product_data][description]',
    `${plan.renewalCopy} ${OFFER.guaranteeCopy}`,
  );
  if (!isLifetime && plan.interval) {
    body.set('line_items[0][price_data][recurring][interval]', plan.interval);
  }
  body.set('payment_method_types[0]', 'card');
  body.set('payment_method_types[1]', 'link'); // enables Apple Pay / Google Pay via Link
  if (opts.email) body.set('customer_email', opts.email);
  body.set('client_reference_id', opts.profileId);
  body.set('metadata[profileId]', opts.profileId);
  body.set('metadata[plan]', opts.plan);
  if (isLifetime) {
    // Statement descriptor is only settable on the PaymentIntent in
    // payment mode; subscription charges use the account descriptor.
    body.set('payment_intent_data[statement_descriptor]', 'PLATEARCHITECT');
    body.set('payment_intent_data[metadata][profileId]', opts.profileId);
    body.set('payment_intent_data[metadata][plan]', opts.plan);
  } else {
    // Subscription-level metadata so invoice.paid renewals and
    // customer.subscription.deleted cancellations resolve the profile.
    body.set('subscription_data[metadata][profileId]', opts.profileId);
    body.set('subscription_data[metadata][plan]', opts.plan);
    body.set('subscription_data[description]', `${plan.productName} — ${plan.renewalCopy}`);
  }

  let res: Response;
  try {
    res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(10000),
    });
  } catch (e) {
    console.error('[stripe] session creation error:', e);
    throw new Error('stripe_checkout_failed');
  }
  if (!res.ok) {
    console.error('[stripe] session creation failed:', res.status, await res.text());
    throw new Error('stripe_checkout_failed');
  }
  const j = (await res.json()) as { id?: string; url?: string };
  if (!j.url || !j.id) {
    console.error('[stripe] session creation returned no url/id');
    throw new Error('stripe_checkout_failed');
  }
  return { url: j.url, sessionId: j.id, mode: 'live', plan: opts.plan, amountCents: amountMinor, amountMinor, currency: 'lkr' };
}
