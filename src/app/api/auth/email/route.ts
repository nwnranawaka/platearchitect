import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { mintEmailSession, cookieOpts, USER_COOKIE } from '@/lib/social-auth';
import { normalizeEmail, EMAIL_RE } from '@/lib/email-normalize';
import { authCodeEmail, sendEmail } from '@/lib/email';
import { currentEmailCode } from '@/lib/auth-codes';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/email { name, email } — lightweight email registration.
 * Creates a PENDING session (no password; the profile created at the end
 * of the assessment adopts this identity). Social login remains the
 * recommended path; this is the no-social fallback.
 *
 * Audit 2026-11 P0-1 fix: when the email ALREADY belongs to an existing
 * profile (returning-user login), the session stays UNVERIFIED and a
 * 6-digit mailbox code is sent — /api/auth/me will not bind it onto the
 * profile until /api/auth/verify confirms the code. A brand-new email
 * proceeds straight to the assessment exactly as before (creating your
 * own account exposes nothing).
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(clientKey(req, 'auth-email'), 10, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts — try again in a few minutes' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}) as { name?: string; email?: string });
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const email = typeof body.email === 'string' ? normalizeEmail(body.email).slice(0, 120) : '';
  if (name.length < 2 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter your name and a valid email' }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, await mintEmailSession(email, name), cookieOpts(30 * 86400));

  // Returning-user detection: an existing profile requires mailbox proof.
  let codeRequired = false;
  try {
    const existing = await db.profile.findFirst({ where: { email }, select: { id: true, fullName: true } });
    if (existing) {
      codeRequired = true;
      const code = await currentEmailCode(email);
      const first = existing.fullName?.split(' ')[0]?.slice(0, 40) ?? 'there';
      await sendEmail({
        to: email,
        subject: `${code} is your Plate Architect sign-in code`,
        html: authCodeEmail(first, code),
        type: 'auth_code',
        profileId: existing.id,
      });
    }
  } catch { /* code challenge is best-effort; binding stays locked without it */ }

  return NextResponse.json({ ok: true, codeRequired }, { headers: { 'Cache-Control': 'no-store' } });
}
