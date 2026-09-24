// Move the Stripe webhook to the canonical domain + verify the gate there.
import { execSync } from 'node:child_process';

const key = process.env.STRIPE_SECRET_KEY;
const ENDPOINT_ID = 'we_1UD7WhKDjSuGg1wpEpJSS45g';
const NEW_URL = 'https://platearchitect.com/api/stripe/webhook';

// 1. confirm the route is reachable + signature-gated on the NEW domain first
const probe = await fetch(NEW_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{probe}' });
console.log('new-domain webhook probe:', probe.status, probe.status === 400 ? '(reachable + signature gate active)' : 'UNEXPECTED');

if (probe.status !== 400) { console.log('ABORT: do not move the webhook until the new domain serves the route'); process.exit(1); }

// 2. update the endpoint URL (Stripe POST webhook_endpoints/:id)
const body = new URLSearchParams({ url: NEW_URL });
const out = execSync(`node -e "fetch('https://api.stripe.com/v1/webhook_endpoints/${ENDPOINT_ID}',{method:'POST',headers:{Authorization:'Bearer '+process.env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:process.env.WH_BODY}).then(r=>r.text()).then(t=>console.log(t))"`,
  { encoding: 'utf8', env: { ...process.env, WH_BODY: body.toString() }, shell: 'cmd.exe' });
const j = JSON.parse(out);
if (j.url) {
  console.log('webhook endpoint updated:', j.id, '| url:', j.url, '| enabled:', j.status, '| events:', (j.enabled_events ?? []).join(','));
} else {
  console.log('update failed:', JSON.stringify(j.error?.message ?? j).slice(0, 200));
}
