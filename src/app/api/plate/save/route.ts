// SMART PLATE — saved favorite plates.
//   POST   /api/plate/save { profileId, name, slot, components, totals, engineVersion }
//   GET    /api/plate/save?profileId=…
//   DELETE /api/plate/save?id=…&profileId=…
// Stores the NORMALIZED components (foodId+grams+variant) with the engine
// version and data-source versions — never raw prompts, never PII.
import { NextRequest, NextResponse } from 'next/server';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { db } from '@/lib/db';
import { FOODS_BY_ID, SMART_PLATE_ENGINE_VERSION } from '@/lib/smart-plate/foods';

export const runtime = 'nodejs';

interface SaveBody {
  profileId?: string; name?: string; slot?: string;
  components?: { foodId: string; grams: number; variantId?: string | null }[];
  totals?: Record<string, number>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SaveBody;

    if (!(await sessionOwnsProfile(req, String(body.profileId ?? "")))) {
      return NextResponse.json({ error: 'Not your profile' }, { status: 403 });
    }
    if (!body.profileId || !body.name || !body.slot) {
      return NextResponse.json({ error: 'profileId, name and slot are required' }, { status: 400 });
    }
    if (!Array.isArray(body.components) || !body.components.length || body.components.length > 12) {
      return NextResponse.json({ error: 'components: 1-12 items required' }, { status: 400 });
    }
    const clean = body.components
      .filter((c) => FOODS_BY_ID[c.foodId] && Number.isFinite(c.grams) && c.grams > 0 && c.grams <= 1200)
      .map((c) => ({ foodId: c.foodId, grams: Math.round(c.grams), variantId: c.variantId ?? null }));
    if (!clean.length) return NextResponse.json({ error: 'No valid components' }, { status: 422 });

    const save = await db.plateSave.create({
      data: {
        profileId: body.profileId,
        name: body.name.slice(0, 80),
        slot: body.slot,
        componentsJson: JSON.stringify(clean),
        totalsJson: body.totals ? JSON.stringify(body.totals) : null,
        engineVersion: SMART_PLATE_ENGINE_VERSION,
      },
    });
    return NextResponse.json({ ok: true, id: save.id });
  } catch (e) {
    console.error('[plate/save] error', e);
    return NextResponse.json({ error: 'Save failed' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const profileId = new URL(req.url).searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
  // AUDIT P0-2: reads are ownership-guarded like the POST.
  if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const saves = await db.plateSave.findMany({
    where: { profileId },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  return NextResponse.json({
    ok: true,
    saves: saves.map((s) => ({
      id: s.id, name: s.name, slot: s.slot,
      components: JSON.parse(s.componentsJson),
      totals: s.totalsJson ? JSON.parse(s.totalsJson) : null,
      engineVersion: s.engineVersion,
      createdAt: s.createdAt,
    })),
  });
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  const profileId = url.searchParams.get('profileId');
  if (!id || !profileId) return NextResponse.json({ error: 'id and profileId required' }, { status: 400 });
  // AUDIT P0-2: deletes are ownership-guarded like the POST.
  if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  await db.plateSave.deleteMany({ where: { id, profileId } });
  return NextResponse.json({ ok: true });
}
