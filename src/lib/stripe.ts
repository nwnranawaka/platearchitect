// ─────────────────────────────────────────────────────────────
// STRIPE CHECKOUT LAYER — dual offer support
//  · monthly  → subscription, $9.99/mo founder (locked for life)
//  · lifetime → one-time payment, $299 Founding Architect seat
// Real Stripe Checkout when STRIPE_SECRET_KEY is present (hosted
// page auto-includes Apple Pay / Google Pay), otherwise a fully-
// featured DEMO mode so the funnel is testable.
// ─────────────────────────────────────────────────────────────
import { MONTHLY, LIFETIME, RUNNER, ANNUAL, CheckoutPlan, amountCentsFor, formatUsd, type Region } from './pricing';

export const STRIPE_ENABLED = !!process.env.STRIPE_SECRET_KEY;

export interface CheckoutSession {
  url: string | null; // null → demo mode
  sessionId: string;
  mode: 'live' | 'demo';
  plan: CheckoutPlan;
  amountCents: number;
}

export { amountCentsFor };

export function isCheckoutPlan(v: unknown): v is CheckoutPlan {
  return v === 'monthly' || v === 'annual' || v === 'lifetime' || v === 'runner' || v === 'launch';
}

/**
 * Creates a Stripe Checkout session via the REST API (no SDK
 * dependency). `plan` selects the offer:
 *  - "monthly": subscription at $9.99/mo
 *  - "lifetime": one-time payment at $299
 *  - "runner": subscription at $3.02/mo (LK jogging-track launch —
 *    only minted when the checkout route has verified the signed
 *    pa_jog 24h offer cookie)
 */
export async function createStripeCheckout(opts: {
  profileId: string;
  email?: string;
  origin: string;
  plan: CheckoutPlan;
  region?: Region;
}): Promise<CheckoutSession> {
  const key = process.env.STRIPE_SECRET_KEY;
  const sessionId = `cs_demo_${opts.plan}_${opts.profileId}`;
  const amountCents = amountCentsFor(opts.plan, opts.region ?? 'global');
  const fallback: CheckoutSession = { url: null, sessionId, mode: 'demo', plan: opts.plan, amountCents };

  if (!key) return fallback;

  const isLifetime = opts.plan === 'lifetime';
  const isLaunch = opts.plan === 'launch';
  const isAnnual = opts.plan === 'annual';
  const body = new URLSearchParams();
  body.set('mode', isLifetime || isLaunch ? 'payment' : 'subscription');
  body.set('ui_mode', 'hosted');
  body.set('success_url', `${opts.origin}/?session_id={CHECKOUT_SESSION_ID}#/dashboard`);
  body.set('cancel_url', `${opts.origin}/#/paywall`);
  body.set('line_items[0][quantity]', '1');
  body.set('line_items[0][price_data][currency]', 'usd');
  body.set('line_items[0][price_data][unit_amount]', String(amountCents));
  if (isLifetime || isLaunch) {
    // one-time payments — a recurring interval here makes Stripe reject the session
    if (isLaunch) {
      body.set('line_items[0][price_data][product_data][name]', 'Plate Architect — Launch Lifetime');
      body.set('line_items[0][price_data][product_data][description]',
        `15-day founder flash: one-time lifetime access (list $${LIFETIME.list}) — first 500, reverts to $${LIFETIME.price} after the window`);
    } else {
      body.set('line_items[0][price_data][product_data][name]', 'Plate Architect — Lifetime Founder');
      body.set('line_items[0][price_data][product_data][description]',
        `One-time payment. Lifetime access (list $${LIFETIME.list}) — 100 Founding Architect seats`);
    }
  } else {
    body.set('line_items[0][price_data][recurring][interval]', 'month');
    if (opts.plan === 'runner') {
      body.set('line_items[0][price_data][product_data][name]', 'Plate Architect — Runner Founder');
      body.set('line_items[0][price_data][product_data][description]',
        `Track-launch price $${RUNNER.usd}/mo (LK රු ${RUNNER.lkr}), list $${MONTHLY.founder}/mo — locked for life, first 500 runners`);
    } else if (isAnnual) {
      body.set('line_items[0][price_data][product_data][name]', 'Plate Architect — Champion Annual');
      body.set('line_items[0][price_data][product_data][description]',
        `One yearly payment $${ANNUAL.usd}/yr (≈ ${MONTHLY.founder}/mo × 12 = ${formatUsd(Number((MONTHLY.founder * 12).toFixed(2)))}) — ${ANNUAL.savingsPct}% under monthly, cancel anytime`);
    } else {
      body.set('line_items[0][price_data][product_data][name]', 'Plate Architect — Founder Membership');
      body.set('line_items[0][price_data][product_data][description]',
        `Founding-member price $${MONTHLY.founder}/mo (list $${MONTHLY.list}) — locked for life`);
    }
  }
  body.set('payment_method_types[0]', 'card');
  body.set('payment_method_types[1]', 'link'); // enables Apple Pay / Google Pay via Link
  if (opts.email) body.set('customer_email', opts.email);
  body.set('client_reference_id', opts.profileId);
  body.set('metadata[profileId]', opts.profileId);
  body.set('metadata[plan]', opts.plan);
  // AUDIT 2026-11 (P1-3): subscription-level metadata so `invoice.paid`
  // renewals and `customer.subscription.deleted` cancellations can resolve
  // the profile — session metadata alone never reaches those events.
  if (!isLifetime && !isLaunch) {
    body.set('subscription_data[metadata][profileId]', opts.profileId);
    body.set('subscription_data[metadata][plan]', opts.plan);
  }

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error('[stripe] session creation failed:', await res.text());
      return fallback;
    }
    const j = (await res.json()) as { id?: string; url?: string };
    if (j.url && j.id) return { url: j.url, sessionId: j.id, mode: 'live', plan: opts.plan, amountCents };
    return fallback;
  } catch (e) {
    console.error('[stripe] error:', e);
    return fallback;
  }
}
