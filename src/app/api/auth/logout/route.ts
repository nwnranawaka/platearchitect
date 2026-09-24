import { NextResponse } from 'next/server';
import { USER_COOKIE, cookieOpts } from '@/lib/social-auth';

export const runtime = 'nodejs';

/** POST /api/auth/logout — clear the session cookie. */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, '', cookieOpts(0));
  return res;
}
