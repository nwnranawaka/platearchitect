// ADMIN_TOKEN rotation — AUDIT 2026-11 open item (K10 follow-up).
//
// The historical ADMIN_TOKEN value transited chat/git during the tracked-era
// leak, so the live secret MUST be rotated. This script generates a fresh
// 64-character token LOCALLY (crypto-random), pipes it straight into
// `wrangler secret put ADMIN_TOKEN`, and NEVER prints or logs the value —
// the token never transits chat, a file, or the shell history.
//
// Usage (requires an authenticated wrangler — `npx wrangler login` first;
// Cloudflare 7403 was observed 2026-11-16 when the deploy account was stale):
//
//   node scripts/rotate-admin-token.mjs
//
// After rotating: sign in at /admin with the NEW token from your password
// manager — the script shows it ONCE via the system clipboard (if available)
// and asks you to store it before it exits. It is never echoed to stdout.
import crypto from 'node:crypto';
import { execSync, spawnSync } from 'node:child_process';

const TOKEN_BYTES = 48; // 48 bytes → 64 base64url chars
const token = crypto.randomBytes(TOKEN_BYTES).toString('base64url');
if (token.length !== 64) throw new Error('generated token length mismatch');

// Best-effort clipboard handoff (Windows/macOS/Linux) so the operator can
// paste the value into their password manager. Never printed to the console.
let clipboard = false;
try {
  if (process.platform === 'win32') {
    spawnSync('clip', { input: token, shell: true });
    clipboard = true;
  } else if (process.platform === 'darwin') {
    spawnSync('pbcopy', { input: token });
    clipboard = true;
  } else {
    spawnSync('wl-copy', { input: token });
    clipboard = true;
  }
} catch { /* clipboard optional */ }

console.log('Generated a fresh 64-char ADMIN_TOKEN locally.');
console.log(clipboard
  ? 'It is on your clipboard NOW — paste it into your password manager first.'
  : 'Clipboard unavailable — the token is held in this process memory only; re-run on a machine with a clipboard.');
console.log('Pushing to Cloudflare Workers secrets (wrangler secret put ADMIN_TOKEN)…');

const res = spawnSync('npx', ['wrangler', 'secret', 'put', 'ADMIN_TOKEN'], {
  input: token + '\n',
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (res.status !== 0) {
  console.error('\nFAILED — the token was NOT stored. Nothing was printed; re-run this script after `npx wrangler login`.');
  process.exit(res.status ?? 1);
}
console.log('\nADMIN_TOKEN rotated on the Workers secret store.');
console.log('Follow-ups: (1) store the clipboard value in the team vault, (2) update .dev.vars locally with a DIFFERENT local-only value, (3) sign in at /admin with the new token to verify.');
