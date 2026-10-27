// ─────────────────────────────────────────────────────────────
// JOG OFFER — 24-hour runner price lock carried in a signed
// cookie (pa_jog), minted by middleware on the first /jog?t= hit
// and verified server-side at checkout. Display-only reads (the
// paywall, the /jog page) may parse the value without the sig;
// the /api/checkout route ALWAYS verifies signature + expiry
// before a runner-price session may be minted.
//
// Format: <expiry-ms>.<trackCode>.<hmac-sha256-base64url>
// Key: ADMIN_TOKEN (same signing key as pa_user sessions).
// ─────────────────────────────────────────────────────────────

export const JOG_COOKIE = 'pa_jog';
/** 24 hours — the price window promised on the banners. */
export const JOG_WINDOW_MS = 24 * 3_600_000;

// V3.1 rotation-safety: NEW cookies sign with SESSION_SECRET (stable across
// ADMIN_TOKEN rotations); verification accepts BOTH keys so runner price-lock
// cookies minted before a rotation stay valid for their full 24h window.
const SIGNING_KEY = () => process.env.SESSION_SECRET ?? process.env.ADMIN_TOKEN ?? 'dev-only';
const VERIFY_KEYS = () => [process.env.SESSION_SECRET, process.env.ADMIN_TOKEN ?? 'dev-only'].filter(Boolean) as string[];

async function hmac(msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SIGNING_KEY()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Buffer.from(sig).toString('base64url');
}

async function hmacWith(keyStr: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Buffer.from(sig).toString('base64url');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export interface JogOffer {
  /** ms-epoch moment the රු 990 lock expires */
  exp: number;
  /** banner/track code (KDW1…, TH3…) — the campaign measurement key */
  track: string;
}

/** Mints a signed cookie value for a fresh (or still-live) offer. */
export async function mintJogValue(track: string): Promise<string> {
  const exp = Date.now() + JOG_WINDOW_MS;
  const value = `${exp}.${track}`;
  return `${value}.${await hmac('jog:' + value)}`;
}

/** Unverified parse — display only (countdown, price display). */
export function parseJogValue(raw: string | undefined | null): JogOffer | null {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  const exp = Number(parts[0]);
  const track = parts[1];
  if (!Number.isFinite(exp) || exp < Date.now() || !track) return null;
  return { exp, track };
}

/** Full verification — required before minting a runner checkout.
 *  Accepts signatures from either key so pre-rotation cookies survive. */
export async function verifyJogValue(raw: string | undefined | null): Promise<JogOffer | null> {
  const parsed = parseJogValue(raw);
  if (!parsed) return null;
  const idx = raw!.lastIndexOf('.');
  const value = raw!.slice(0, idx);
  const sig = raw!.slice(idx + 1);
  for (const k of VERIFY_KEYS()) {
    if (safeEqual(await hmacWith(k, 'jog:' + value), sig)) return parsed;
  }
  return null;
}
