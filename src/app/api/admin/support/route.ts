import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-auth';
import { sendEmail } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/support — support inbox (newest first). */
export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const messages = await db.supportMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  const counts = {
    new: await db.supportMessage.count({ where: { status: 'new' } }),
    total: await db.supportMessage.count(),
  };
  return NextResponse.json({ messages, counts });
}

/** POST /api/admin/support — { id, action: 'read' } | { id, action: 'reply', reply } */
export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  try {
    const { id, action, reply } = (await req.json()) as { id?: string; action?: string; reply?: string };
    if (!id || !action) return NextResponse.json({ error: 'id and action required' }, { status: 400 });
    const msg = await db.supportMessage.findUnique({ where: { id } });
    if (!msg) return NextResponse.json({ error: 'not found' }, { status: 404 });

    if (action === 'read') {
      if (msg.status === 'new') await db.supportMessage.update({ where: { id }, data: { status: 'read' } });
      return NextResponse.json({ ok: true });
    }

    if (action === 'reply') {
      const text = (reply ?? '').trim();
      if (text.length < 2) return NextResponse.json({ error: 'Reply text required' }, { status: 400 });

      let emailed = false;
      if (msg.email) {
        const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
        const r = await sendEmail({
          profileId: msg.profileId ?? undefined,
          to: msg.email,
          type: 'support_reply',
          subject: 'Re: your message — Plate Architect',
          html: `<div style="font-family:system-ui,sans-serif;background:#0a0a0c;color:#e8e8ec;padding:32px">
  <div style="max-width:560px;margin:0 auto">
    <div style="font-size:20px;font-weight:800;margin-bottom:4px">Plate <span style="color:#C8F169">Architect</span></div>
    <div style="font-size:12px;color:#888;margin-bottom:24px">Re: your message</div>
    <div style="background:#121216;border:1px solid #26262c;border-radius:14px;padding:18px;margin-bottom:18px">
      <div style="font-size:11px;color:#777;margin-bottom:8px">You wrote:</div>
      <div style="font-size:13px;color:#aaa">${esc(msg.message.slice(0, 500))}</div>
    </div>
    <div style="border-left:3px solid #C8F169;padding:12px 16px;font-size:14px;line-height:1.6">${esc(text)}</div>
    <div style="font-size:11px;color:#666;margin-top:28px">— The Plate Architect team · platearchitect.com</div>
  </div>
</div>`,
        });
        emailed = r.ok;
      }
      await db.supportMessage.update({ where: { id }, data: { adminReply: text, status: 'replied' } });
      return NextResponse.json({ ok: true, emailed });
    }

    return NextResponse.json({ error: 'unknown action' }, { status: 400 });
  } catch (e) {
    console.error('[admin/support]', e);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
