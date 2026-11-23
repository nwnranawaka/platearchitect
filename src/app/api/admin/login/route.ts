import { NextRequest, NextResponse } from 'next/server';
import { sessionResponse } from '@/lib/admin-auth';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/** POST /api/admin/login { token } → session cookie; DELETE → logout.
 *  Audit 2026-11 (P1): constant-time token compare + per-IP brute-force
 *  limiter (the cockpit credential was previously a plain string compare
 *  with no limiter). */
export async function POST(req: NextRequest) {
  const adminRlMax = Number(process.env.ADMIN_LOGIN_RL_MAX ?? 5); // env-gated for the live sweep; production default 5/15min/IP
  if (!rateLimit(clientKey(req, 'admin-login'), adminRlMax, 15 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts — locked for 15 minutes' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}) as { token?: string });
  const token = (body as { token?: string }).token ?? '';
  const expected = process.env.ADMIN_TOKEN ?? '';
  let ok = expected.length > 0 && token.length === expected.length;
  if (ok) {
    // length-matched constant-time compare (timing-safe; length equality
    // checked first so the loop is only entered on comparable inputs)
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
    ok = diff === 0;
  }
  return sessionResponse(ok);
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('pa_admin', '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
