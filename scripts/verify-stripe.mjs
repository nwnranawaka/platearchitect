// Verify Stripe wiring (READ-ONLY): key validity, live/test mode,
// webhook endpoints + their URLs and events. Never prints the key.
import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

// read key from env passed by caller via process.env (set inline, not stored)
const key = process.env.STRIPE_SECRET_KEY;
if (!key || !key.startsWith('sk_')) { console.log('no key in env'); process.exit(1); }
console.log('key mode:', key.startsWith('sk_live_') ? 'LIVE' : 'test');
console.log('key prefix:', key.slice(0, 12) + '…' + key.slice(-4), '| length:', key.length);

const j = (path) => {
  const out = execSync(`node -e "fetch('https://api.stripe.com/v1/${path}',{headers:{Authorization:'Bearer '+process.env.STRIPE_SECRET_KEY}}).then(r=>r.text()).then(t=>console.log(t))"`,
    { encoding: 'utf8', env: { ...process.env }, shell: 'cmd.exe', maxBuffer: 4 * 1024 * 1024 });
  return JSON.parse(out);
};

const acct = j('account');
console.log('account:', acct.id, '| country:', acct.country, '| charges:', acct.settings?.payments?.card_payments?.statement_descriptor || acct.business_profile?.name || 'n/a');

const charges = j('charges?limit=1');
console.log('charges API access:', charges.object === 'list' ? 'ok' : JSON.stringify(charges.error?.message ?? '?').slice(0, 120));

const wh = j('webhook_endpoints?limit=20');
for (const e of wh.data ?? []) {
  console.log('webhook endpoint:', e.id, '|', e.url, '| enabled:', e.status, '| events:', (e.enabled_events ?? []).join(','));
}
if (!(wh.data ?? []).length) console.log('webhook endpoints: NONE FOUND');
