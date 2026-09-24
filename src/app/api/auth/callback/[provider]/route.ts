import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { normalizeEmail } from '@/lib/email-normalize';
import {
  exchangeIdentity, readOAuthCookie, mintUserSession, cookieOpts, OAUTH_COOKIE, USER_COOKIE,
  providerConfigured, type Provider,
} from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handle(req: NextRequest, provider: string, code: string | null, state: string | null): Promise<NextResponse> {
  const origin = req.nextUrl.origin;
  const fail = (reason: string) => {
    const res = NextResponse.redirect(`${origin}/?auth=${reason}`);
    res.cookies.set(OAUTH_COOKIE, '', cookieOpts(0));
    return res;
  };

  if (!['google', 'facebook'].includes(provider) || !providerConfigured(provider as Provider)) return fail('unconfigured');
  if (!code || !state) return fail('error');

  const stashed = await readOAuthCookie(req, provider as Provider);
  if (!stashed || stashed.state !== state) {
    // State mismatch is almost always a double-click race: the second
    // "Continue with…" click overwrote the state cookie while Google was
    // returning the first flow. Heal it ONCE by re-initiating the handshake
    // (Google SSO usually completes instantly); the retry marker prevents loops.
    const retried = Number(req.cookies.get('pa_retry')?.value ?? 0);
    if (retried < 1) {
      const res = NextResponse.redirect(`${origin}/api/auth/start?provider=${provider}`);
      res.cookies.set('pa_retry', '1', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 120 });
      return res;
    }
    const res = fail('state');
    res.cookies.set('pa_retry', '1', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
    return res;
  }

  const identity = await exchangeIdentity(provider as Provider, code, origin, stashed.verifier);
  if (!identity || !identity.email) return fail('error'); // email is our linking key — no email, no session

  // link by verified email; adopt the most recent matching profile
  const profile = await db.profile.findFirst({
    where: { email: normalizeEmail(identity.email) },
    orderBy: { createdAt: 'desc' },
  });

  const res = profile
    ? NextResponse.redirect(`${origin}/?auth=ok`)
    : NextResponse.redirect(`${origin}/?auth=new`);
  if (profile) {
    await db.profile.update({
      where: { id: profile.id },
      data: { authProvider: identity.provider, authSubject: identity.subject, fullName: profile.fullName ?? identity.name },
    }).catch(() => {});
    res.cookies.set(USER_COOKIE, await mintUserSession({ profileId: profile.id }), cookieOpts(30 * 86400));
  } else {
    res.cookies.set(USER_COOKIE, await mintUserSession({
      provider: identity.provider, email: identity.email.toLowerCase(), name: identity.name ?? identity.email.split('@')[0],
    }), cookieOpts(30 * 86400));
  }
  res.cookies.set(OAUTH_COOKIE, '', cookieOpts(0));
  return res;
}

/** GET — Google & Facebook redirect back with ?code&state. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  return handle(req, provider, req.nextUrl.searchParams.get('code'), req.nextUrl.searchParams.get('state'));
}

/** POST — Apple posts the code back (response_mode=form_post). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const form = await req.formData().catch(() => null);
  return handle(req, provider, (form?.get('code') as string) ?? null, (form?.get('state') as string) ?? null);
}
