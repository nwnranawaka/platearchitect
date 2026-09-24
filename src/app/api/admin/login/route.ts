import { NextRequest, NextResponse } from 'next/server';
import { sessionResponse } from '@/lib/admin-auth';

export const runtime = 'nodejs';

/** POST /api/admin/login { token } → session cookie; DELETE → logout. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}) as { token?: string });
  const token = (body as { token?: string }).token ?? '';
  const ok = !!process.env.ADMIN_TOKEN && token === process.env.ADMIN_TOKEN;
  return sessionResponse(ok);
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('pa_admin', '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
