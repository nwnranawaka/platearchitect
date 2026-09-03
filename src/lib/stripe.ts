// ─────────────────────────────────────────────────────────────
// STRIPE CHECKOUT LAYER
// Real Stripe Checkout when STRIPE_SECRET_KEY is present
// (hosted page auto-includes Apple Pay / Google Pay),
// otherwise a fully-featured DEMO mode so the funnel is testable.
// ─────────────────────────────────────────────────────────────
export const STRIPE_ENABLED = !!process.env.STRIPE_SECRET_KEY;

export interface CheckoutSession {
  url: string | null; // null → demo mode
  sessionId: string;
  mode: 'live' | 'demo';
}

/**
 * Creates a Stripe Checkout subscription session via the REST API
 * (no SDK dependency). $5/month founder price with 1-click
 * Apple Pay / Google Pay enabled on the hosted page.
 */
export async function createStripeCheckout(opts: {
  profileId: string;
  email?: string;
  origin: string;
}): Promise<CheckoutSession> {
  const key = process.env.STRIPE_SECRET_KEY;
  const sessionId = `cs_demo_${opts.profileId}`;

  if (!key) return { url: null, sessionId, mode: 'demo' };

  const body = new URLSearchParams();
  body.set('mode', 'subscription');
  body.set('ui_mode', 'hosted');
  body.set('success_url', `${opts.origin}/?session_id={CHECKOUT_SESSION_ID}#/dashboard`);
  body.set('cancel_url', `${opts.origin}/#/paywall`);
  body.set('line_items[0][quantity]', '1');
  body.set('line_items[0][price_data][currency]', 'usd');
  body.set('line_items[0][price_data][unit_amount]', '500'); // $5.00 founder price
  body.set('line_items[0][price_data][recurring][interval]', 'month');
  body.set('line_items[0][price_data][product_data][name]', 'AI Diet Architect — Founder Plan');
  body.set('line_items[0][price_data][product_data][description]', '80% founding-member discount · $5/month (list $25)');
  body.set('payment_method_types[0]', 'card');
  body.set('payment_method_types[1]', 'link'); // enables Apple Pay / Google Pay via Link
  if (opts.email) body.set('customer_email', opts.email);
  body.set('client_reference_id', opts.profileId);
  body.set('metadata[profileId]', opts.profileId);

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
      return { url: null, sessionId, mode: 'demo' };
    }
    const j = (await res.json()) as { id?: string; url?: string };
    if (j.url && j.id) return { url: j.url, sessionId: j.id, mode: 'live' };
    return { url: null, sessionId, mode: 'demo' };
  } catch (e) {
    console.error('[stripe] error:', e);
    return { url: null, sessionId, mode: 'demo' };
  }
}
