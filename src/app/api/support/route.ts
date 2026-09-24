import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { normalizeEmail } from '@/lib/email-normalize';
import { readUserSession } from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/support — user → admin message from the app.
 * Attaches the sender's session identity when present (profileId,
 * verified name/email); accepts contact overrides for anonymous users.
 * Light rate limit: one message per identity per minute.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      message?: string; name?: string; email?: string; whatsapp?: string;
    } | null;
    const message = (body?.message ?? '').trim();
    if (message.length < 5 || message.length > 2000) {
      return NextResponse.json({ error: 'Message must be 5–2000 characters.' }, { status: 400 });
    }

    const session = await readUserSession(req);
    let profileId: string | null = null;
    let name = (body?.name ?? '').trim();
    let email = normalizeEmail(body?.email ?? '');
    const whatsapp = (body?.whatsapp ?? '').trim() || null;

    if (session?.kind === 'bound') {
      profileId = session.profileId;
      const p = await db.profile.findUnique({ where: { id: profileId }, select: { fullName: true, email: true, whatsapp: true } });
      if (p) {
        name = name || p.fullName || '';
        email = email || (p.email ?? '');
      }
    } else if (session?.kind === 'pending') {
      name = name || session.name || '';
      email = email || session.email;
    }
    if (!name) name = 'App user';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 });
    }

    // rate limit — same profile/email or IP, one per minute
    const identity = profileId ?? email ?? req.headers.get('cf-connecting-ip') ?? 'anon';
    const recent = await db.supportMessage.findFirst({
      where: { OR: [{ profileId: profileId ?? undefined }, { email: email || undefined }] },
      orderBy: { createdAt: 'desc' },
    }).catch(() => null);
    if (recent && Date.now() - recent.createdAt.getTime() < 60_000 && (recent.profileId === profileId || (email && recent.email === email))) {
      return NextResponse.json({ error: 'Please wait a moment before sending another message.' }, { status: 429 });
    }

    await db.supportMessage.create({
      data: { profileId, name, email: email || null, whatsapp, message, status: 'new' },
    });
    console.log(`[support] message from ${name} <${email || 'no-email'}> (${identity === 'anon' ? 'anon' : 'known'})`);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error('[support] error', e);
    return NextResponse.json({ error: 'Could not send your message — please try again.' }, { status: 500 });
  }
}
