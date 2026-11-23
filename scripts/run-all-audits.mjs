// Runs the full post-deploy verification suite sequentially (avoids D1
// throttling from parallel hits) and prints one verdict line per suite.
import { spawnSync } from 'node:child_process';

const suites = [
  ['audit-surface.mjs', 'rendered surface (images/links/language/SEO)'],
  ['e2e-live.mjs', 'live funnel walk'],
  ['audit-full-system.mjs', 'full system (weather/gate/verify/health)'],
  ['audit-links-payments.mjs', 'links + payments (26 checks)'],
  ['verify-gate-live.mjs', 'registration gate bundle + signup'],
  ['audit-auth-flow.mjs', 'auth session lifecycle (pending→bound, cross-device login)'],
  ['verify-free-tier.mjs', 'free-tier journey (returning unpaid user → numbers + pitch + checkout)'],
  ['verify-email-identity.mjs', 'email identity (Gmail variants → ONE profile, no duplicates)'],
  ['verify-health-batch.mjs', 'health batch (heat water, protocol note, snack slots, /lk login)'],
  ['audit-mobile.mjs', 'mobile audit (overflow, tap targets, input zoom — public screens; +auth screens with ADMIN_TOKEN)'],
  ['verify-social-dialogs.mjs', 'social login OAuth dialogs (FB live + Google)'],
  ['verify-sinhala-pref.mjs', 'Sinhala copy + cuisine preference'],
  ['verify-lk.mjs', 'LK landing + geo pricing'],
  ['verify-payments.mjs', 'payments sanity'],
  ['verify-launch-offer.mjs', '48h launch offer (API truth + checkout gate + popup render)'],
];
// Per-suite ceilings: the links+payments suite crawls every internal link on
// five pages (58+ live fetches) and needs ~7 min on the enriched catalog.
const SUITE_TIMEOUTS = { 'audit-links-payments.mjs': 600_000 };
let totalFails = 0;
for (const [script, label] of suites) {
  const r = spawnSync('node', ['scripts/' + script], {
  encoding: 'utf8',
  timeout: SUITE_TIMEOUTS[script] ?? 300_000,
  // Sweep-only limiter ceiling: 15 suites share one IP and several mint
  // auth/email sessions; the per-IP 10/10min default (production) would
  // trip mid-sweep. env-gated in the route — production stays 10.
  env: { ...process.env, AUTH_EMAIL_RL_MAX: '100', GENERATE_PLAN_RL_MAX: '50', ADMIN_LOGIN_RL_MAX: '50' },
});
  const out = (r.stdout ?? '') + (r.stderr ?? '');
  const fails = out.split('\n').filter((l) => /\bFAIL\b/.test(l));
  const summary = out.match(/(\d+)\/(\d+) PASS/)?.[0] ?? (r.status === 0 ? 'exit 0' : `exit ${r.status}`);
  console.log(`${fails.length === 0 && r.status === 0 ? '✔' : '✘'} ${label} — ${summary}`);
  for (const f of fails) console.log('    ' + f.trim().slice(0, 140));
  if (fails.length || r.status !== 0) totalFails++;
}
console.log(totalFails === 0 ? '\nALL SUITES GREEN' : `\n${totalFails} SUITE(S) WITH FAILURES`);
process.exit(totalFails ? 1 : 0);
