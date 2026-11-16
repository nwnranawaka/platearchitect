import { NextRequest, NextResponse } from 'next/server';
import { JOG_COOKIE, JOG_WINDOW_MS, mintJogValue, parseJogValue } from '@/lib/jog-offer';

/**
 * Domain canonicalization + geo-landing + baseline security headers.
 *  · auditmyplate.com (marketing domain) → 301 platearchitect.com
 *  · www.platearchitect.com → 301 apex
 *  · Sri Lankan visitors (/ with NO query, first visit only) → 302 /lk
 *    — never for bots/unknown country, never when a query string exists
 *    (?start=, ?auth=, ?geo=, ?session_id= …), and only once ever per
 *    browser (pa_geo cookie set on the redirect AND on any /lk view, so
 *    "English site" always works). ?geo=global forces the EN site.
 *  · Edge geo stamp: request.cf.country (spoof-proof at Cloudflare's edge)
 *    → pa_geo_cc cookie on every navigation; /api/track records it with
 *    each campaign event (analytics only — never gates entitlement).
 *  · /favicon.ico → /icons/favicon-48.png
 * The workers.dev URL keeps serving (fallback/testing) by design.
 */
const CANONICAL = 'platearchitect.com';
const REDIRECT_HOSTS = new Set(['auditmyplate.com', 'www.platearchitect.com']);
const GEO_COOKIE = 'pa_geo';
const GEO_CC_COOKIE = 'pa_geo_cc';

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  // Audit 2026-11 (P1): first CSP. Next.js hydration requires inline
  // bootstrap scripts ('unsafe-inline' on script-src); the Meta pixel
  // (when NEXT_PUBLIC_META_PIXEL_ID is set) loads from connect.facebook.net.
  // Everything else — app APIs, videos, fonts — is same-origin.
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://connect.facebook.net",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "media-src 'self'",
    "font-src 'self' data:",
    "connect-src 'self' https://www.facebook.com",
    "frame-src 'self' https://js.stripe.com https://www.facebook.com",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'self'",
  ].join('; '),
  // OAuth + Stripe popups: isolate browsing context but keep window.open flows alive.
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

function withSecurity(res: NextResponse): NextResponse {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  return res;
}

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === '/favicon.ico') {
    return withSecurity(NextResponse.redirect(new URL('/icons/favicon-48.png', req.nextUrl.origin), 302));
  }
  // Google Search Console verification — served verbatim at the exact URL
  // (Next's trailing-slash normalization would otherwise 307 the .html away,
  // and GSC requires the byte-exact file at the exact path).
  if (req.nextUrl.pathname === '/google13f7c94c60f34202.html') {
    return withSecurity(new NextResponse('google-site-verification: google13f7c94c60f34202.html\n', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
    }));
  }
  const host = (req.headers.get('host') ?? '').toLowerCase();
  if (REDIRECT_HOSTS.has(host)) {
    const url = req.nextUrl.clone();
    url.host = CANONICAL;
    url.protocol = 'https:';
    return withSecurity(NextResponse.redirect(url, 301));
  }

  // ── edge geo stamp (analytics attribution; refreshed every navigation) ──
  const cfCountry = (req as unknown as { cf?: { country?: string } }).cf?.country
    ?? req.headers.get('cf-ipcountry');
  const wantCc = cfCountry && cfCountry.length === 2 ? cfCountry.toUpperCase() : null;

  // ── jog campaign: /jog?t=<trackCode> starts (or keeps) the signed
  // 24-hour runner-price lock. First scan fixes the expiry — refreshes
  // never extend it (honest urgency). Client-readable for display;
  // /api/checkout verifies the HMAC before minting a runner session.
  const path = req.nextUrl.pathname;
  const setCc = (res: NextResponse) => {
    if (wantCc && req.cookies.get(GEO_CC_COOKIE)?.value !== wantCc) {
      res.cookies.set(GEO_CC_COOKIE, wantCc, { path: '/', maxAge: 30 * 86400, sameSite: 'lax' });
    }
    return res;
  };
  if (path === '/jog') {
    const res = withSecurity(NextResponse.next());
    const track = req.nextUrl.searchParams.get('t');
    const existing = parseJogValue(req.cookies.get(JOG_COOKIE)?.value);
    if (track && !existing) {
      const value = await mintJogValue(track.slice(0, 12).replace(/[^A-Za-z0-9_-]/g, '') || 'web');
      res.cookies.set(JOG_COOKIE, value, {
        path: '/',
        maxAge: Math.ceil(JOG_WINDOW_MS / 1000),
        sameSite: 'lax',
        httpOnly: false, // paywall + /jog page read it for the countdown
      });
    }
    return setCc(res);
  }

  // ── geo-landing: Sri Lanka first-time visitors on a bare "/" ──
  if (path === '/lk') {
    const res = withSecurity(NextResponse.next());
    // remember the LK choice so the English link is never bounced back
    if (req.cookies.get(GEO_COOKIE)?.value !== 'lk') res.cookies.set(GEO_COOKIE, 'lk', { path: '/', maxAge: 365 * 86400, sameSite: 'lax' });
    return setCc(res);
  }
  if (path === '/') {
    const forceGlobal = req.nextUrl.searchParams.get('geo') === 'global';
    if (forceGlobal) {
      const res = withSecurity(NextResponse.next());
      res.cookies.set(GEO_COOKIE, 'global', { path: '/', maxAge: 365 * 86400, sameSite: 'lax' });
      return setCc(res);
    }
    const hasQuery = [...req.nextUrl.searchParams.keys()].length > 0;
    const geoDone = !!req.cookies.get(GEO_COOKIE);
    // A signed-in user (pa_user cookie present) must land in the APP, not
    // the marketing page — the client restores their session from `/`.
    const signedIn = !!req.cookies.get('pa_user');
    if (!hasQuery && !geoDone && !signedIn && wantCc === 'LK') {
      const res = withSecurity(NextResponse.redirect(new URL('/lk', req.nextUrl.origin), 302));
      res.cookies.set(GEO_COOKIE, 'lk', { path: '/', maxAge: 365 * 86400, sameSite: 'lax' });
      return setCc(res);
    }
    return setCc(withSecurity(NextResponse.next()));
  }

  return setCc(withSecurity(NextResponse.next()));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icons|manifest.webmanifest).*)'],
};
