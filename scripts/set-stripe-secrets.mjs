// Set Workers secrets from environment without persisting them anywhere.
// Reads STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET from process.env and
// pipes the exact value (no trailing newline) into wrangler secret put.
import { spawnSync } from 'node:child_process';

const pairs = [
  ['STRIPE_SECRET_KEY', process.env.STRIPE_SECRET_KEY],
  ['STRIPE_WEBHOOK_SECRET', process.env.STRIPE_WEBHOOK_SECRET],
];

for (const [name, value] of pairs) {
  if (!value) { console.log(name + ': MISSING from env'); continue; }
  const r = spawnSync('npx wrangler secret put ' + name, {
    input: value,
    encoding: 'utf8',
    shell: true,
    cwd: process.cwd(),
    env: { ...process.env },
    timeout: 180000,
  });
  const out = ((r.stdout ?? '') + (r.stderr ?? '')).replace(/\r/g, '');
  const tail = out.split('\n').filter((l) => /success|error|uploaded|finished|deployed/i.test(l)).slice(0, 3);
  console.log(name + ': ' + (r.status === 0 ? 'SET OK' : 'EXIT ' + r.status) + (tail.length ? ' | ' + tail.join(' | ') : ''));
}
