import { NextRequest, NextResponse } from 'next/server';
import { readUserSession, mintEmailSession, cookieOpts, USER_COOKIE } from '@/lib/social-auth';
import { verifyEmailCode } from '@/lib/auth-codes';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/verify { code } — mailbox-proof check for email-native
 * sessions (audit P0-1). Verifies the 6-digit code against the pending
 * session's email and re-mints the pending cookie with verified:true,
 * which is what allows /api/auth/me to bind it onto the matching profile.
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(clientKey(req, 'auth-verify'), 10, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts — request a new code' }, { status: 429 });
  }
  const session = await readUserSession(req);
  if (!session || session.kind !== 'pending' || session.provider !== 'email') {
    return NextResponse.json({ error: 'Start by entering your email first' }, { status: 400 });
  }
  const body = await req.json().catch(() => ({}) as { code?: string });
  const code = typeof body.code === 'string' ? body.code : '';
  const ok = await verifyEmailCode(session.email, code);
  if (!ok) return NextResponse.json({ ok: false, error: 'That code is not valid — check the latest email' }, { status: 400 });

  try { await db.profile.updateMany({ where: { email: session.email }, data: { emailVerifiedAt: new Date() } }); } catch { /* profile may not exist yet */ }
  const res = NextResponse.json({ ok: true, verified: true }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(USER_COOKIE, await mintEmailSession(session.email, session.name, true), cookieOpts(30 * 86400));
  return res;
}
