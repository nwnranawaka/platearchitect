// FAMILY KITCHEN (V3 Phase 4) — shared meals, individual servings.
// Adults-only V1 behind the FAMILY_KITCHEN_ENABLED var (off by default in
// production; entitlement hooks prepared, pricing shows "coming later").
//   GET  /api/family?profileId=…            → household + members (or none)
//   POST /api/family {action:'create', profileId, name}
//   POST /api/family {action:'join',   profileId, code}
//   POST /api/family {action:'leave',  profileId}
//   POST /api/family {action:'plates', profileId, slot, components}
//     → ONE shared menu scaled to EVERY adult member's targets via the
//       deterministic Smart Plate engine (per-member hard constraints
//       honored: allergies/diet rejects are reported, never forced).
import { NextRequest, NextResponse } from 'next/server';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { db } from '@/lib/db';
import { calculatePlate, type PlateComponentInput, type PlateSlot } from '@/lib/smart-plate/engine';

export const runtime = 'nodejs';

const MAX_MEMBERS = 6;

function flagOn(): boolean {
  return (process.env.FAMILY_KITCHEN_ENABLED ?? '') === '1';
}

async function householdFor(profileId: string) {
  const m = await db.householdMember.findFirst({
    where: { profileId },
    orderBy: { addedAt: 'desc' },
  });
  if (!m) return null;
  const household = await db.household.findUnique({ where: { id: m.householdId } });
  if (!household) return null;
  const members = await db.householdMember.findMany({
    where: { householdId: household.id },
    orderBy: { addedAt: 'asc' },
  });
  const profiles = await Promise.all(
    members.map((mm) => db.profile.findUnique({
      where: { id: mm.profileId },
      select: {
        id: true, fullName: true, goal: true, diet: true, allergies: true,
        targetCalories: true, proteinTarget: true, carbTarget: true, fatTarget: true,
      },
    })),
  );
  return {
    household: { id: household.id, name: household.name, ownerProfileId: household.ownerProfileId },
    members: members.map((mm, i) => ({
      profileId: mm.profileId, role: mm.role, isOwner: mm.profileId === household.ownerProfileId,
      name: profiles[i]?.fullName ?? 'Member',
      goal: profiles[i]?.goal ?? null, diet: profiles[i]?.diet ?? 'omnivore',
      targets: profiles[i] ? {
        calories: profiles[i].targetCalories, protein: profiles[i].proteinTarget,
        carbs: profiles[i].carbTarget, fat: profiles[i].fatTarget,
      } : null,
    })),
  };
}

export async function GET(req: NextRequest) {
  const profileId = new URL(req.url).searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
  // GET guard
  if (!(await sessionOwnsProfile(req, profileId))) {
    return NextResponse.json({ error: 'Not your profile' }, { status: 403 });
  }
  if (!flagOn()) return NextResponse.json({ ok: true, enabled: false, household: null });
  const data = await householdFor(profileId);
  return NextResponse.json({ ok: true, enabled: true, ...data });
}

export async function POST(req: NextRequest) {
  try {
    if (!flagOn()) {
      return NextResponse.json({ error: 'Family Kitchen is coming soon — not yet enabled for your account.' }, { status: 503 });
    }
    const body = (await req.json()) as {
      action?: string; profileId?: string; name?: string; code?: string;
      slot?: PlateSlot; components?: PlateComponentInput[];
    };
    if (!(await sessionOwnsProfile(req, String(body.profileId ?? "")))) {
      return NextResponse.json({ error: 'Not your profile' }, { status: 403 });
    }
    if (!body.profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });

    switch (body.action) {
      case 'create': {
        const name = (body.name ?? '').trim().slice(0, 60) || 'Our kitchen';
        const household = await db.household.create({ data: { name, ownerProfileId: body.profileId } });
        await db.householdMember.create({
          data: { householdId: household.id, profileId: body.profileId, role: 'adult' },
        });
        return NextResponse.json({ ok: true, code: household.id });
      }
      case 'join': {
        const code = (body.code ?? '').trim();
        const household = await db.household.findUnique({ where: { id: code } });
        if (!household) return NextResponse.json({ error: 'Invite code not found' }, { status: 404 });
        const count = await db.householdMember.count({ where: { householdId: household.id } });
        if (count >= MAX_MEMBERS) return NextResponse.json({ error: `This kitchen is full (${MAX_MEMBERS} adults max)` }, { status: 422 });
        await db.householdMember.upsert({
          where: { householdId_profileId: { householdId: household.id, profileId: body.profileId } },
          create: { householdId: household.id, profileId: body.profileId, role: 'adult' },
          update: {},
        });
        return NextResponse.json({ ok: true });
      }
      case 'leave': {
        await db.householdMember.deleteMany({ where: { profileId: body.profileId } });
        return NextResponse.json({ ok: true });
      }
      case 'plates': {
        // one shared menu → feasible separate plates per adult
        const slot = body.slot;
        if (!slot || !['breakfast', 'lunch', 'dinner'].includes(slot)) {
          return NextResponse.json({ error: 'slot must be a main meal' }, { status: 400 });
        }
        if (!Array.isArray(body.components) || !body.components.length || body.components.length > 12) {
          return NextResponse.json({ error: 'components: 1-12 items required' }, { status: 400 });
        }
        const data = await householdFor(body.profileId);
        if (!data) return NextResponse.json({ error: 'Create or join a kitchen first' }, { status: 404 });
        const plates: {
          member: string; profileId: string; goal: string | null; ok: boolean;
          verdict?: string; totals?: { kcal: number; protein: number };
          deltas?: { kcalPct: number; proteinPct: number };
          components?: { name: string; nameSi: string; grams: number; household: { qty: number; unitEn: string; unitSi: string } }[];
          reasons?: string[];
        }[] = [];
        for (const m of data.members) {
          if (!m.targets) continue;
          let allergies: string[] = [];
          try { allergies = JSON.parse((await db.profile.findUnique({ where: { id: m.profileId }, select: { allergies: true } }))?.allergies ?? '[]'); } catch { /* none */ }
          const r = calculatePlate({
            slot, components: body.components,
            targets: { ...m.targets, fiber: Math.max(18, Math.round(m.targets.calories / 1000 * 14)) },
            constraints: { allergies, diet: m.diet ?? 'omnivore' },
          });
          plates.push({
            member: m.name, profileId: m.profileId, goal: m.goal,
            ok: r.ok,
            ...(r.ok ? {
              verdict: r.verdict, totals: r.totals, deltas: r.deltas,
              components: r.components.map((c) => ({ name: c.nameEn, nameSi: c.nameSi, grams: c.grams, household: c.household })),
            } : { reasons: r.reasons }),
          });
        }
        // consolidated shopping ingredients (deduped, summed grams)
        const shopping: Record<string, { nameEn: string; nameSi: string; grams: number }> = {};
        for (const p of plates) {
          for (const c of p.components ?? []) shopping[c.name] = {
            nameEn: c.name, nameSi: c.nameSi, grams: (shopping[c.name]?.grams ?? 0) + c.grams,
          };
        }
        return NextResponse.json({
          ok: true,
          sharedMenu: body.components.length,
          plates,
          shopping: Object.values(shopping).sort((a, b) => b.grams - a.grams),
          note: 'Cook once — each adult plate is scaled to that member\'s own targets and constraints. Adults-only in this version.',
        });
      }
      default:
        return NextResponse.json({ error: 'unknown action' }, { status: 400 });
    }
  } catch (e) {
    console.error('[family] error', e);
    return NextResponse.json({ error: 'Family Kitchen request failed' }, { status: 500 });
  }
}
