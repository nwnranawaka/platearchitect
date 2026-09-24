import { NextRequest, NextResponse } from 'next/server';
import { mintEmailSession, cookieOpts, USER_COOKIE } from '@/lib/social-auth';
import { normalizeEmail } from '@/lib/email-normalize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/email { name, email } — lightweight email registration.
 * Creates a PENDING session (no password; the profile created at the end
 * of the assessment adopts this identity). Social login remains the
 * recommended path; this is the no-social fallback.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}) as { name?: string; email?: string });
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const email = typeof body.email === 'string' ? normalizeEmail(body.email).slice(0, 120) : '';
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: 'Enter your name and a valid email' }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, await mintEmailSession(email, name), cookieOpts(30 * 86400));
  return res;
}
