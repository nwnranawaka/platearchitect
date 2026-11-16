// ─────────────────────────────────────────────────────────────
// SOCIAL AUTH — Google / Facebook sign-in, native OAuth
// on the Worker. No third-party service.
//
//  · Session: HMAC-signed cookie (pa_user), two states:
//      bound   → p.<profileId>.<expiry>.<sig>
//      pending → n.<provider>.<email>.<name>.<expiry>.<sig>
//    (pending = authenticated identity with no profile yet — the
//    assessment adopts it on completion)
//  · OAuth handshake: state cookie (10 min) + PKCE for Google.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';

export type Provider = 'google' | 'facebook';

export const OAUTH_COOKIE = 'pa_oauth';
export const USER_COOKIE = 'pa_user';

// Audit 2026-11 (P2-6): mint and verify now use the SAME key. SESSION_SECRET
// is the sole user-session signer; the old ADMIN_TOKEN mint fallback would
// have minted cookies under one key while verification expected another.
const SIGNING_KEY = () => process.env.SESSION_SECRET ?? 'dev-only';

// ── HMAC helpers (Web Crypto — Workers-safe) ──
async function hmac(msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SIGNING_KEY()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Buffer.from(sig).toString('base64url');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Verification accepts BOTH the new SESSION_SECRET signature and legacy
// ADMIN_TOKEN signatures, so rotating the secret never logs out existing
// users mid-session (V3 P1-4: user sessions no longer share the admin
// token as their only signing key).
async function hmacWith(keyStr: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Buffer.from(sig).toString('base64url');
}

async function verifyHmac(msg: string, sig: string): Promise<boolean> {
  // V3.1: SESSION_SECRET is the sole user-session signer — the ADMIN_TOKEN
  // fallback is REMOVED (it was a shared-secret transition path; keeping it
  // would leave a persistent second verification key).
  const key = process.env.SESSION_SECRET ?? 'dev-only';
  return safeEqual(await hmacWith(key, msg), sig);
}

// ── provider configuration (buttons appear when configured) ──
export function providerConfigured(p: Provider): boolean {
  switch (p) {
    case 'google': return !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
    case 'facebook': return !!process.env.FACEBOOK_CLIENT_ID && !!process.env.FACEBOOK_CLIENT_SECRET;
  }
}

export function configuredProviders(): { id: Provider; label: string }[] {
  const all: [Provider, string][] = [['google', 'Google'], ['facebook', 'Facebook']];
  return all.filter(([id]) => providerConfigured(id)).map(([id, label]) => ({ id, label }));
}

export function redirectUri(origin: string, p: Provider): string {
  return `${origin}/api/auth/callback/${p}`;
}

// ── OAuth state/PKCE cookie ──
export async function mintOAuthCookie(provider: Provider): Promise<{ cookie: string; value: string }> {
  const state = crypto.randomUUID().replace(/-/g, '');
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const expiry = Date.now() + 600_000;
  const value = [provider, state, verifier, expiry].join('.');
  return { cookie: `${value}.${await hmac('oauth:' + value)}`, value };
}

export async function readOAuthCookie(req: NextRequest, provider: Provider): Promise<{ state: string; verifier: string } | null> {
  const raw = req.cookies.get(OAUTH_COOKIE)?.value;
  if (!raw) return null;
  const idx = raw.lastIndexOf('.');
  if (idx < 1) return null;
  const value = raw.slice(0, idx);
  const sig = raw.slice(idx + 1);
  if (!(await verifyHmac('oauth:' + value, sig))) return null;
  const [p, state, verifier, expiry] = value.split('.');
  if (p !== provider || Number(expiry) < Date.now()) return null;
  return { state, verifier };
}

// ── user session cookie ──
// pending format: n.<b64url({provider,email,name,verified?})>.<expiry> — the
// blob encoding keeps dots in emails/names from corrupting the parse.
// `verified` is set only after the 6-digit mailbox code check (audit P0-1):
// an UNVERIFIED 'email' pending session may create a NEW profile but may
// never bind onto an existing one (see /api/auth/me + /api/profile guards).
function encPending(provider: string, email: string, name: string, verified = false): string {
  return b64url(new TextEncoder().encode(JSON.stringify({ provider, email, name, verified })));
}

export async function mintUserSession(payload: { profileId: string } | { provider: Provider; email: string; name: string }): Promise<string> {
  const body = 'profileId' in payload
    ? `p.${payload.profileId}`
    : `n.${encPending(payload.provider, payload.email, payload.name)}`;
  const expiry = Date.now() + 30 * 86_400_000; // 30 days
  const value = `${body}.${expiry}`;
  return `${value}.${await hmac('user:' + value)}`;
}

/** Pending identity session for email-only sign-up (provider label 'email').
 *  `verified: true` is set ONLY by /api/auth/verify after the mailbox code
 *  check — it is the gate that lets an email-native session bind to an
 *  EXISTING profile (returning-user login). */
export async function mintEmailSession(email: string, name: string, verified = false): Promise<string> {
  const expiry = Date.now() + 30 * 86_400_000;
  const value = `n.${encPending('email', email.toLowerCase(), name, verified)}.${expiry}`;
  return `${value}.${await hmac('user:' + value)}`;
}

export interface BoundSession { kind: 'bound'; profileId: string }
export interface PendingSession { kind: 'pending'; provider: string; email: string; name: string; verified: boolean }
export type UserSession = BoundSession | PendingSession | null;

/** V3.1 ownership guard: a BOUND session may only act on its own profile.
 *  Anonymous callers (no cookie) keep the existing unguessable-id pattern —
 *  but the moment a session exists, cross-profile writes are rejected. */
export async function sessionOwnsProfile(req: NextRequest, profileId: string): Promise<boolean> {
  const s = await readUserSession(req);
  if (!s) return true;
  if (s.kind === 'bound') return s.profileId === profileId;
  return true; // pending identity has no profile yet
}

/** AUDIT 2026-11 P0-2 — crown-jewel guard for health-data surfaces
 *  (/api/export, /api/photolog): a BOUND session that owns the profile is
 *  required. Anonymous callers (previously able to read any profile's full
 *  health dump / meal photos given a profileId) are rejected — the funnel
 *  always establishes a bound session before these screens are reachable. */
export async function boundSessionOwnsProfile(req: NextRequest, profileId: string): Promise<boolean> {
  const s = await readUserSession(req);
  return !!s && s.kind === 'bound' && s.profileId === profileId;
}

export async function readUserSession(req: NextRequest): Promise<UserSession> {
  const raw = req.cookies.get(USER_COOKIE)?.value;
  if (!raw) return null;
  const idx = raw.lastIndexOf('.');
  if (idx < 1) return null;
  const value = raw.slice(0, idx);
  if (!(await verifyHmac('user:' + value, raw.slice(idx + 1)))) return null;
  const parts = value.split('.');
  const expiry = Number(parts[parts.length - 1]);
  if (expiry < Date.now()) return null;
  if (parts[0] === 'p' && parts.length === 3) return { kind: 'bound', profileId: parts[1] };
  if (parts[0] === 'n' && parts.length === 3) {
    try {
      const blob = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))) as { provider: string; email: string; name: string; verified?: boolean };
      return { kind: 'pending', provider: blob.provider, email: blob.email, name: blob.name, verified: blob.verified === true };
    } catch { return null; }
  }
  return null;
}

export function cookieOpts(maxAgeSeconds: number) {
  return { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/', maxAge: maxAgeSeconds };
}

// ── PKCE (Google) ──
function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256(s: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return b64url(new Uint8Array(h));
}

// ── authorize URL builders ──
export async function authorizeUrl(p: Provider, origin: string, state: string, verifier: string): Promise<string> {
  if (p === 'google') {
    const q = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: redirectUri(origin, p),
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: await sha256(verifier),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }
  if (p === 'facebook') {
    const q = new URLSearchParams({
      client_id: process.env.FACEBOOK_CLIENT_ID!,
      redirect_uri: redirectUri(origin, p),
      state,
      scope: 'email,public_profile',
      response_type: 'code',
    });
    return `https://www.facebook.com/v19.0/dialog/oauth?${q}`;
  }
  return '';
}

export interface SocialIdentity { provider: Provider; subject: string; email: string | null; name: string | null }

// ── code → identity ──
export async function exchangeIdentity(p: Provider, code: string, origin: string, verifier: string): Promise<SocialIdentity | null> {
  try {
    if (p === 'google') {
      const token = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
          code, grant_type: 'authorization_code', redirect_uri: redirectUri(origin, p), code_verifier: verifier,
        }),
      }).then(r => r.json());
      if (!token.access_token) return null;
      const u = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${token.access_token}` },
      }).then(r => r.json());
      if (!u.sub) return null;
      return { provider: p, subject: String(u.sub), email: u.email ?? null, name: u.name ?? null };
    }
    // facebook
    const token = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${new URLSearchParams({
      client_id: process.env.FACEBOOK_CLIENT_ID!, client_secret: process.env.FACEBOOK_CLIENT_SECRET!,
      redirect_uri: redirectUri(origin, p), code,
    })}`).then(r => r.json());
    if (!token.access_token) return null;
    const u = await fetch(`https://graph.facebook.com/v19.0/me?${new URLSearchParams({
      fields: 'id,name,email', access_token: token.access_token,
    })}`).then(r => r.json());
    if (!u.id) return null;
    return { provider: p, subject: String(u.id), email: u.email ?? null, name: u.name ?? null };
  } catch (e) {
    console.error('[social-auth] exchange failed', p, String((e as Error)?.message ?? e).slice(0, 120));
    return null;
  }
}
