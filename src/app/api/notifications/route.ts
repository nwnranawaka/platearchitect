// /api/notifications — user notification center.
// GET: materialize today's tasks + achievements (lazy cron), return list + unread count.
// POST { markAllRead: true } → mark everything read (server-authoritative).
import { NextResponse } from 'next/server';
import { readUserSession } from '@/lib/social-auth';
import { ensureDailyNotifications, listNotifications, markAllRead } from '@/lib/notifications';
import { clientKey, rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await readUserSession(req as never);
  if (!session || session.kind !== 'bound') {
    return NextResponse.json({ notifications: [], unread: 0 }, { status: 200 });
  }
  const profileId = (session as unknown as { profileId: string }).profileId;
  if (!rateLimit(clientKey(req, 'notif'), 30, 60_000)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const url = new URL(req.url);
  const kcal = Number(url.searchParams.get('kcal') ?? 0) || 0;
  const slots = (url.searchParams.get('slots') ?? 'Breakfast,Lunch,Dinner,Snack').split(',').map((s) => ({ en: s, si: s }));

  await ensureDailyNotifications(profileId, {
    hasPlan: url.searchParams.get('hasPlan') === '1',
    streak: Number(url.searchParams.get('streak') ?? 0),
    glasses: Number(url.searchParams.get('glasses') ?? 0),
    waterGoalGlasses: Math.max(4, Math.ceil(Number(url.searchParams.get('waterL') ?? 2.5) / 0.25)),
    steps: Number(url.searchParams.get('steps') ?? 0),
    slots: slots.map((s) => ({ en: s.en, si: s.en })),
    kcalTarget: kcal,
    proteinTarget: Number(url.searchParams.get('protein') ?? 100),
  });

  const { rows, unread } = await listNotifications(profileId);
  return NextResponse.json({ notifications: rows, unread });
}

export async function POST(req: Request) {
  const session = await readUserSession(req as never);
  if (!session || session.kind !== 'bound') {
    return NextResponse.json({ error: 'unauthorized' }, { status: 403 });
  }
  const profileId = (session as unknown as { profileId: string }).profileId;
  const body = (await req.json().catch(() => ({}))) as { markAllRead?: boolean };
  if (body.markAllRead) await markAllRead(profileId);
  const { rows, unread } = await listNotifications(profileId);
  return NextResponse.json({ ok: true, notifications: rows, unread });
}
