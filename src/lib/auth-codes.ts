// ─────────────────────────────────────────────────────────────
// AUTH CODES — deterministic, server-authoritative email
// verification codes for email-native sign-in (audit P0-1 fix).
//
// No state table needed: code = HMAC(SESSION_SECRET,
// 'emailcode:<email>:<window>') reduced to 6 digits. Verification
// accepts the current and previous 10-minute window (a code stays
// valid ≤20 minutes and automatically expires). Knowledge of the
// email address alone is therefore NEVER enough to bind a session
// to an existing profile — possession of the mailbox is required.
// ─────────────────────────────────────────────────────────────

const WINDOW_MS = 10 * 60_000; // 10-minute validity windows

async function hmacHex(msg: string): Promise<Uint8Array> {
  const key = process.env.SESSION_SECRET ?? 'dev-only';
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
  return new Uint8Array(sig);
}

function digitsFrom(bytes: Uint8Array): string {
  const n = ((bytes[0]! << 24) | (bytes[1]! << 16) | (bytes[2]! << 8) | bytes[3]!) >>> 0;
  return String(n % 1_000_000).padStart(6, '0');
}

export async function currentEmailCode(email: string): Promise<string> {
  const win = Math.floor(Date.now() / WINDOW_MS);
  return digitsFrom(await hmacHex(`emailcode:${email.toLowerCase()}:${win}`));
}

function sameCode(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** True when `code` matches the current or immediately-previous window. */
export async function verifyEmailCode(email: string, code: string): Promise<boolean> {
  const c = (code ?? '').trim();
  if (!/^\d{6}$/.test(c)) return false;
  const win = Math.floor(Date.now() / WINDOW_MS);
  for (const w of [win, win - 1]) {
    if (sameCode(await currentEmailCodeFor(email, w), c)) return true;
  }
  return false;
}

async function currentEmailCodeFor(email: string, win: number): Promise<string> {
  return digitsFrom(await hmacHex(`emailcode:${email.toLowerCase()}:${win}`));
}
