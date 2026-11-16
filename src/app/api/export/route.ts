// ─────────────────────────────────────────────────────────────
// /api/export — GDPR Art. 20 data portability, made real.
// GET ?profileId=… → the user's entire footprint as a JSON download:
// profile answers, computed targets, plan + audit report, check-ins,
// photo-log metadata (image payloads stripped, only dimensions/verdict),
// payment record. The /privacy page promises this right; this is the
// delivery mechanism (also reachable by zcode support workflows).
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { boundSessionOwnsProfile } from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const profileId = req.nextUrl.searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
  // AUDIT P0-2 (crown jewel): the full GDPR dump (health answers, deep
  // scan, check-ins, payments) requires a BOUND session that owns the
  // profile — anonymous knowledge of a profileId no longer exports data.
  if (!(await boundSessionOwnsProfile(req, profileId))) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const profile = await db.profile.findUnique({
    where: { id: profileId },
    include: {
      plan: true,
      payment: { select: { provider: true, amountCents: true, currency: true, status: true, createdAt: true } },
      checkIns: { orderBy: { date: 'desc' } },
      photoLogs: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, aiSummary: true, calories: true, protein: true, carbs: true, fat: true, verdict: true, createdAt: true },
      },
    },
  });
  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

  const { plan, payment, checkIns, photoLogs, ...p } = profile;
  // Plan JSON blobs are stored as strings — return them parsed.
  const planExport = plan
    ? {
        engine: plan.engine,
        weatherNote: plan.weatherNote,
        createdAt: plan.createdAt,
        plan: safeParse(plan.planJson),
        audit: safeParse(plan.auditJson ?? ''),
      }
    : null;

  const body = {
    exportedAt: new Date().toISOString(),
    format: 'ai-diet-architect/v1',
    profile: p,
    plan: planExport,
    payment,
    checkIns,
    photoLogs: { count: photoLogs.length, entries: photoLogs, note: 'image binary data excluded — only AI analysis + macros' },
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="plate-architect-export-${profileId}.json"`,
    },
  });
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}
