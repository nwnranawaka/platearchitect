import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyUnsubToken } from '@/lib/email';

export const runtime = 'nodejs';

/** GET /api/email/unsubscribe?token=<email>.<hmac> — one-click opt-out. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? '';
  const email = await verifyUnsubToken(token);
  const page = (title: string, body: string) => new NextResponse(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:#0b0b0e;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#c9cdd4;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;">
<div style="max-width:440px;background:#121218;border:1px solid rgba(200,241,105,0.18);border-radius:20px;padding:36px;text-align:center;">
<div style="font-size:12px;letter-spacing:6px;color:#C8F169;font-weight:700;margin-bottom:14px;">PLATE&nbsp;ARCHITECT</div>
<h1 style="color:#fff;font-size:22px;margin:0 0 10px;">${title}</h1>
<p style="font-size:14px;line-height:1.6;margin:0;">${body}</p>
</div></body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );

  if (!email) {
    return page('Invalid link', 'This unsubscribe link is invalid or expired. Reply to any email with STOP and we will remove you.');
  }
  await db.profile.updateMany({ where: { email }, data: { emailOptOut: true } });
  // Audit 2026-11 (XSS): the address is attacker-influenced via the token
  // payload — HTML-escape before it enters the page (defence-in-depth on
  // top of the stricter EMAIL_RE validation at signup).
  const safeEmail = email.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  return page('You\'re unsubscribed', `We won't email <strong style="color:#fff;">${safeEmail}</strong> again. Your plan and account are unaffected — you can still use the app.`);
}
