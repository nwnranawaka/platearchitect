// ─────────────────────────────────────────────────────────────
// /api/checkin — the daily Coach loop.
// GET  ?profileId= → streak + 14-day history + today's check-in
// POST { profileId, energy, mood, weightKg?, note? } → upsert today's row
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { computeStreak, todayLocal, checkinResponse } from '@/lib/coach';

export const dynamic = 'force-dynamic';

function validDate(v: unknown): string | null {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

export async function GET(req: NextRequest) {
  const profileId = req.nextUrl.searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
  // AUDIT P0-2: weight/mood history is personal — a session reads its own.
  if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  // optional client-local anchor (timezone-safe streaks)
  const clientDate = validDate(req.nextUrl.searchParams.get('date')) ?? todayLocal();

  const rows = await db.checkIn.findMany({
    where: { profileId },
    orderBy: { date: 'desc' },
    take: 60,
  });

  const { current, longest } = computeStreak(rows.map((r) => r.date));
  const today = clientDate;
  const todays = rows.find((r) => r.date === today) ?? null;

  // last 14 days presence map
  const set = new Set(rows.map((r) => r.date));
  const history: string[] = [];
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - 13);
  for (let i = 0; i < 14; i++) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    history.push(iso);
    d.setDate(d.getDate() + 1);
  }

  return NextResponse.json({
    today,
    streak: current,
    longest,
    checkedInToday: !!todays,
    todayCheckIn: todays,
    history: history.map((date) => ({ date, checked: set.has(date) })),
    recent: rows.slice(0, 10).map((r) => ({ date: r.date, energy: r.energy, mood: r.mood, weightKg: r.weightKg })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profileId = body?.profileId as string | undefined;
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
    if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

    const energy = Math.min(5, Math.max(1, Number(body.energy) || 3));
    const moodRaw = String(body.mood ?? 'okay');
    const mood = ['great', 'good', 'okay', 'low'].includes(moodRaw) ? moodRaw : 'okay';
    const weightKg = body.weightKg != null && Number(body.weightKg) > 20 && Number(body.weightKg) < 400
      ? Number(body.weightKg) : null;
    const note = typeof body.note === 'string' ? body.note.slice(0, 280) : null;
    const date = validDate(body.date) ?? todayLocal();

    await db.checkIn.upsert({
      where: { profileId_date: { profileId, date } },
      create: { profileId, date, energy, mood, weightKg, note },
      update: { energy, mood, weightKg, note },
    });

    // streak AFTER this check-in
    const rows = await db.checkIn.findMany({ where: { profileId }, select: { date: true } });
    const { current, longest } = computeStreak(rows.map((r) => r.date));

    return NextResponse.json({
      ok: true,
      streak: current,
      longest,
      message: checkinResponse(energy, mood, current),
    });
  } catch (e) {
    console.error('[checkin] error', e);
    return NextResponse.json({ error: 'Check-in failed' }, { status: 500 });
  }
}
