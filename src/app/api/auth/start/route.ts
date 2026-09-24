import { NextRequest, NextResponse } from 'next/server';
import { authorizeUrl, mintOAuthCookie, OAUTH_COOKIE, cookieOpts, providerConfigured, type Provider } from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/auth/start?provider=google|facebook|apple → provider consent. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams.get('provider') as Provider | null;
  if (!p || !['google', 'facebook', 'apple'].includes(p ?? '')) {
    return NextResponse.redirect(new URL('/?auth=error', req.nextUrl.origin));
  }
  if (!providerConfigured(p)) {
    return NextResponse.redirect(new URL('/?auth=unconfigured', req.nextUrl.origin));
  }
  const { cookie, value } = await mintOAuthCookie(p);
  const [, state, verifier] = value.split('.');
  const url = await authorizeUrl(p, req.nextUrl.origin, state, verifier);
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, cookie, cookieOpts(600));
  return res;
}
