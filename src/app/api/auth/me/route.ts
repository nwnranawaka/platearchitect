import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { normalizeEmail } from '@/lib/email-normalize';
import { readUserSession, mintUserSession, cookieOpts, USER_COOKIE } from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/** GET /api/auth/me — current session (bound profile or pending identity).
 *
 * A pending session whose email now matches an existing profile is
 * UPGRADED to a bound session in place (cookie re-minted) — this is what
 * makes "log in with Google/Facebook/email" behave like a real login for
 * returning users instead of looping them back through registration.
 */
export async function GET(req: NextRequest) {
  const session = await readUserSession(req);
  if (!session) return NextResponse.json({ ok: true, session: null }, { headers: NO_STORE });

  if (session.kind === 'pending') {
    const profile = await db.profile.findFirst({
      where: { email: normalizeEmail(session.email) },
      orderBy: { createdAt: 'desc' },
      include: { plan: { select: { engine: true } } },
    });
    if (!profile) {
      return NextResponse.json({
        ok: true,
        session: { kind: 'pending', provider: session.provider, email: session.email, name: session.name, verified: session.verified },
      }, { headers: NO_STORE });
    }
    // AUDIT 2026-11 P0-1 — provider-aware binding. A pending session binds
    // onto an EXISTING profile only when the identity is proven:
    //   · google/facebook → the provider verified the email, OR
    //   · email-native    → the mailbox 6-digit code was verified AND the
    //     target profile is itself email-native (never a social account).
    // Anything else stays pending with NO profile payload (no data leak).
    const canBind =
      session.provider === 'google' ||
      session.provider === 'facebook' ||
      (session.provider === 'email' && session.verified === true && (profile.authProvider === 'email' || profile.authProvider === null));
    if (!canBind) {
      return NextResponse.json({
        ok: true,
        session: { kind: 'pending', provider: session.provider, email: session.email, name: session.name, verified: session.verified },
      }, { headers: NO_STORE });
    }
    // identity now maps to a profile — bind the session cookie
    const res = NextResponse.json({
      ok: true,
      session: {
        kind: 'bound',
        upgradedFromPending: true,
        profile: profilePayload(profile),
      },
    }, { headers: NO_STORE });
    res.cookies.set(USER_COOKIE, await mintUserSession({ profileId: profile.id }), cookieOpts(30 * 86400));
    return res;
  }

  const p = await db.profile.findUnique({
    where: { id: session.profileId },
    include: { plan: { select: { engine: true } } },
  });
  if (!p) return NextResponse.json({ ok: true, session: null }, { headers: NO_STORE });
  return NextResponse.json({
    ok: true,
    session: { kind: 'bound', profile: profilePayload(p) },
  }, { headers: NO_STORE });
}

function profilePayload(p: { id: string; goal: string; country: string; city: string; diet: string; allergies: string; age: number; gender: string; weightKg: number; heightCm: number; workoutFreq: string; workoutType: string | null; sleepHours: number; stressLevel: string; cyclePhase: string | null; macroPref: string; cookingTime: number; targetCalories: number; proteinTarget: number; carbTarget: number; fatTarget: number; waterTarget: number; bmr: number; tdee: number; fullName: string | null; email: string | null; isPaid: boolean; profilePic: string | null; plan: { engine: string } | null }) {
  return {
    id: p.id, goal: p.goal, country: p.country, city: p.city, diet: p.diet,
    allergies: JSON.parse(p.allergies || '[]'), age: p.age, gender: p.gender,
    weightKg: p.weightKg, heightCm: p.heightCm, workoutFreq: p.workoutFreq,
    workoutType: p.workoutType ?? 'mixed', sleepHours: p.sleepHours, stressLevel: p.stressLevel,
    cyclePhase: p.cyclePhase, macroPref: p.macroPref, cookingTime: p.cookingTime,
    targetCalories: p.targetCalories, proteinTarget: p.proteinTarget,
    carbTarget: p.carbTarget, fatTarget: p.fatTarget, waterTarget: p.waterTarget,
    bmr: p.bmr, tdee: p.tdee,
    fullName: p.fullName, email: p.email, profilePic: p.profilePic, isPaid: p.isPaid, hasPlan: !!p.plan,
    engine: p.plan?.engine ?? null,
  };
}
