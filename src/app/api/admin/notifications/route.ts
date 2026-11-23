// /api/admin/notifications — marketing broadcast to Notification inboxes.
// POST { segment: 'all' | 'unpaid', title, body, icon? } with ADMIN session.
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

interface ProfileRow { id: string; isPaid: boolean; email: string | null }

export async function POST(req: Request) {
  const denied = await requireAdmin(req as never);
  if (denied) return denied;
  const { segment = 'all', title, body, icon } = (await req.json().catch(() => ({}))) as {
    segment?: 'all' | 'unpaid'; title?: string; body?: string; icon?: string;
  };
  if (!title || title.length < 3 || title.length > 120 || !body || body.length > 500) {
    return NextResponse.json({ error: 'title (3–120) and body (≤500) required' }, { status: 400 });
  }
  const { db } = await import('@/lib/db');
  const rows = (await db.$queryRawUnsafe(
    segment === 'unpaid'
      ? 'SELECT id, isPaid, email FROM Profile WHERE isPaid = 0'
      : 'SELECT id, isPaid, email FROM Profile',
  )) as unknown as ProfileRow[];
  const iconSafe = (icon ?? '📣').slice(0, 4);
  let sent = 0;
  for (const row of rows) {
    const id = `mkt:${crypto.randomUUID()}`;
    await db.$executeRawUnsafe(
      "INSERT INTO Notification (id, profileId, kind, title, body, icon, createdAt) VALUES (?, ?, 'marketing', ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))",
      id, row.id, title.slice(0, 120), body.slice(0, 500), iconSafe,
    );
    sent += 1;
  }
  return NextResponse.json({ ok: true, sent, segment });
}
