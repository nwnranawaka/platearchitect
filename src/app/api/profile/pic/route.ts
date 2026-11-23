// /api/profile/pic — profile picture upload (bound session only).
// Client downscales to ≤256px JPEG before sending; we hard-cap the payload
// at 150,000 chars (~110 KB decoded) and validate the data URL shape.
// GET returns the stored pic (cacheable).
import { NextResponse } from 'next/server';
import { readUserSession } from '@/lib/social-auth';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const MAX_CHARS = 150_000;
const ALLOWED = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;

export async function POST(req: Request) {
  const session = await readUserSession(req as never);
  if (!session || session.kind !== 'bound') {
    return NextResponse.json({ error: 'Sign in to set a profile photo' }, { status: 403 });
  }
  const profileId = (session as unknown as { profileId: string }).profileId;
  if (!rateLimit(clientKey(req, 'profile-pic'), 6, 60 * 60_000)) {
    return NextResponse.json({ error: 'Too many uploads — try again later' }, { status: 429 });
  }
  const { image } = (await req.json().catch(() => ({}))) as { image?: string };
  if (!image || !ALLOWED.test(image)) {
    return NextResponse.json({ error: 'Invalid image — JPEG/PNG data URL required' }, { status: 400 });
  }
  if (image.length > MAX_CHARS) {
    return NextResponse.json({ error: 'Image too large — keep it under ~110 KB (256px works)' }, { status: 413 });
  }
  await db.$executeRawUnsafe('UPDATE Profile SET profilePic = ? WHERE id = ?', image, profileId);
  return NextResponse.json({ ok: true, profilePic: image });
}

export async function DELETE(req: Request) {
  const session = await readUserSession(req as never);
  if (!session || session.kind !== 'bound') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const profileId = (session as unknown as { profileId: string }).profileId;
  await db.$executeRawUnsafe('UPDATE Profile SET profilePic = NULL WHERE id = ?', profileId);
  return NextResponse.json({ ok: true });
}

export async function GET(req: Request) {
  const session = await readUserSession(req as never);
  if (!session || session.kind !== 'bound') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const profileId = (session as unknown as { profileId: string }).profileId;
  const rows = (await db.$queryRawUnsafe(
    'SELECT profilePic FROM Profile WHERE id = ? LIMIT 1', profileId,
  )) as unknown as { profilePic: string | null }[];
  return NextResponse.json({ profilePic: rows[0]?.profilePic ?? null });
}
