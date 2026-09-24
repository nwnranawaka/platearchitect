// ─────────────────────────────────────────────────────────────
// ADMIN AUTH — single-operator cockpit access.
//  · Credential: ADMIN_TOKEN (Workers secret, never in repo)
//  · Session: HMAC-signed expiry cookie (httpOnly, 12h) — stateless,
//    verifiable on every /api/admin call without a DB row.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';

export const ADMIN_COOKIE = 'pa_admin';
const SESSION_HOURS = 12;

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return b64url(new Uint8Array(sig));
}

/** Constant-time string compare (length-safe). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Mint a session cookie value for a valid token. */
export async function createSession(token: string): Promise<string> {
  const expiry = String(Date.now() + SESSION_HOURS * 3_600_000);
  return `${expiry}.${await hmac(token, expiry)}`;
}

/** Validate a session cookie against the current token. */
export async function verifySession(token: string | undefined, cookie: string | undefined): Promise<boolean> {
  if (!token || !cookie) return false;
  const [expiry, sig] = cookie.split('.');
  if (!expiry || !sig) return false;
  if (Number(expiry) < Date.now()) return false;
  return safeEqual(await hmac(token, expiry), sig);
}

/** Guard for /api/admin/* — returns a 401 response when unauthorized. */
export async function requireAdmin(req: NextRequest): Promise<NextResponse | null> {
  const token = process.env.ADMIN_TOKEN;
  const cookie = req.cookies.get(ADMIN_COOKIE)?.value;
  if (await verifySession(token, cookie)) return null;
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
}

/** Login response helper — sets the session cookie. */
export async function sessionResponse(ok: boolean): Promise<NextResponse> {
  if (!ok) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  const res = NextResponse.json({ ok: true, expiresInHours: SESSION_HOURS });
  res.cookies.set(ADMIN_COOKIE, await createSession(process.env.ADMIN_TOKEN!), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
  return res;
}
