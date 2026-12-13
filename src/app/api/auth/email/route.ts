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
  // Ceiling is env-configurable so the 15-suite live sweep can raise it
// deliberately (AUTH_EMAIL_RL_MAX); production default stays 10/10min/IP.
const authEmailRlMax = Number(process.env.AUTH_EMAIL_RL_MAX ?? 10);
if (!rateLimit(clientKey(req, 'auth-email'), authEmailRlMax, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts — try again in a few minutes' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}) as { name?: string; email?: string });
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const email = typeof body.email === 'string' ? normalizeEmail(body.email).slice(0, 120) : '';
  if (name.length < 2 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter your name and a valid email' }, { status: 400 });
  }
  // AUDIT hotfix 2026-11-16: the cookie MUST ride the RETURNED response —
  // an earlier draft set it on a discarded object, so email registration
  // silently lost its session cookie in production. Build the payload
  // FIRST (returning-user detection), then attach the cookie to the
  // response that actually goes out.
  let codeRequired = false;
  let sendFailed = false;
  try {
    const existing = await db.profile.findFirst({ where: { email }, select: { id: true, fullName: true } });
    // P0 2026-12: verify EVERY email signup (typo-proofing) — code before quiz/payment.
    {
      codeRequired = true;
      const code = await currentEmailCode(email);
      const first = existing?.fullName?.split(' ')[0]?.slice(0, 40) ?? name.split(' ')[0] ?? 'there';
      const sent = await sendEmail({
        to: email,
        subject: `${code} is your Plate Architect sign-in code`,
        html: authCodeEmail(first, code),
        type: 'auth_code',
        profileId: existing?.id,
      });
      if (!sent.ok) {
        // Fail VISIBLE: a code the user never receives must not look like
        // success (preview 2026-12-13: silent no-arrival). No code, key
        // or address in the log/response — provider error only.
        sendFailed = true;
        console.error('[auth-email] sign-in code email failed', { error: sent.error });
      }
    }
  } catch (e) {
    sendFailed = true;
    console.error('[auth-email] sign-in code challenge failed', { error: String((e as Error)?.message ?? e).slice(0, 180) });
  }
  if (sendFailed) {
    const res = NextResponse.json(
      { error: 'We could not send your sign-in code — please try again in a minute, or message us on WhatsApp +94 72 956 7777', code: 'email_send_failed', codeRequired: true },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
    res.cookies.set(USER_COOKIE, await mintEmailSession(email, name), cookieOpts(30 * 86400));
    return res;
  }

  const res = NextResponse.json({ ok: true, codeRequired }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(USER_COOKIE, await mintEmailSession(email, name), cookieOpts(30 * 86400));
  return res;
}
