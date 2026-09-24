// Verify live checkout URLs (correct field: checkoutUrl) + verify the
// created session's amount server-side via the Stripe API.
import { execSync } from 'node:child_process';

const BASE = 'https://ai-diet-architect.usa-fad.workers.dev';
const key = process.env.STRIPE_SECRET_KEY;

const p = await fetch(BASE + '/api/profile', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [], age: 30, gender: 'male', weightKg: 78, heightCm: 174, workoutFreq: '3_4', workoutType: 'mixed', sleepHours: 7, stressLevel: 'moderate', macroPref: 'balanced', cookingTime: 30 }),
}).then((r) => r.json());
const pid = p.profileId;

for (const plan of ['monthly', 'lifetime']) {
  const c = await fetch(BASE + '/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId: pid, plan }),
  }).then((r) => r.json());
  const url = c.checkoutUrl ?? '';
  console.log(plan.toUpperCase(), '| mode:', c.mode, '| ok:', c.ok, '| url host:', url ? new URL(url).host : '(none)');
  if (url) {
    const sid = decodeURIComponent(url).match(/cs_live_[a-zA-Z0-9]+/)?.[0];
    if (sid && key) {
      const out = execSync(`node -e "fetch('https://api.stripe.com/v1/checkout/sessions/${sid}',{headers:{Authorization:'Bearer '+process.env.STRIPE_SECRET_KEY}}).then(r=>r.text()).then(t=>console.log(t))"`,
        { encoding: 'utf8', env: { ...process.env }, shell: 'cmd.exe' });
      const s = JSON.parse(out);
      console.log('  server-side session check:', s.id?.slice(0, 14), '| amount:', s.amount_total, '| currency:', s.currency, '| mode:', s.mode, '| payment_methods:', (s.payment_method_types ?? []).join(','), '| client_ref:', s.client_reference_id === pid ? 'profileId-match' : 'MISMATCH');
    }
  }
}
console.log('\n(no payments made — sessions expire unused)');
