// SMART PLATE — ACTUAL consumption log (planned ≠ eaten, by design).
//   POST /api/plate/log { profileId, date?, slot, components, totals, note? }
//   GET  /api/plate/log?profileId=…&date=YYYY-MM-DD
// A log row never overwrites plan data and never mutates targets.
import { NextRequest, NextResponse } from 'next/server';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { db } from '@/lib/db';
import { FOODS_BY_ID } from '@/lib/smart-plate/foods';

export const runtime = 'nodejs';

const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];

function localDate(d?: string | null): string {
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  return new Date().toISOString().slice(0, 10);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      profileId?: string; date?: string; slot?: string; note?: string;
      components?: { foodId: string; grams: number; variantId?: string | null }[];
      totals?: Record<string, number>;
    };
    if (!(await sessionOwnsProfile(req, String(body.profileId ?? "")))) {
      return NextResponse.json({ error: 'Not your profile' }, { status: 403 });
    }
    if (!body.profileId || !SLOTS.includes(body.slot ?? '')) {
      return NextResponse.json({ error: 'profileId and slot are required' }, { status: 400 });
    }
    if (!Array.isArray(body.components) || !body.components.length) {
      return NextResponse.json({ error: 'components required' }, { status: 400 });
    }
    const clean = body.components
      .filter((c) => FOODS_BY_ID[c.foodId] && Number.isFinite(c.grams) && c.grams > 0 && c.grams <= 1200)
      .map((c) => ({ foodId: c.foodId, grams: Math.round(c.grams), variantId: c.variantId ?? null }));
    if (!clean.length) return NextResponse.json({ error: 'No valid components' }, { status: 422 });

    const log = await db.mealLog.create({
      data: {
        profileId: body.profileId,
        date: localDate(body.date),
        slot: body.slot!,
        componentsJson: JSON.stringify(clean),
        totalsJson: body.totals ? JSON.stringify({ ...body.totals, note: (body.note ?? '').slice(0, 200) }) : null,
      },
    });
    return NextResponse.json({ ok: true, id: log.id, date: log.date });
  } catch (e) {
    console.error('[plate/log] error', e);
    return NextResponse.json({ error: 'Log failed' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const profileId = url.searchParams.get('profileId');
  const date = url.searchParams.get('date');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
  // AUDIT P0-2: reads are ownership-guarded like the POST.
  if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const logs = await db.mealLog.findMany({
    where: { profileId, ...(date ? { date } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });
  return NextResponse.json({
    ok: true,
    logs: logs.map((l) => ({
      id: l.id, date: l.date, slot: l.slot, source: l.source,
      components: JSON.parse(l.componentsJson),
      totals: l.totalsJson ? JSON.parse(l.totalsJson) : null,
      createdAt: l.createdAt,
    })),
  });
}
