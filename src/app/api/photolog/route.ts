// ─────────────────────────────────────────────────────────────
// /api/photolog — snap the plate, the AI vision layer estimates.
// GET  ?profileId= → recent logs (latest 8, thumbnails included)
// POST { profileId, image: dataURL } → vision analysis → saved log
// Graceful: if the vision call fails, the photo is still logged.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { photoVerdict } from '@/lib/coach';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface VisionEstimate {
  summary: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

async function analyzePlate(dataUrl: string): Promise<VisionEstimate | null> {
  try {
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.createVision({
      model: 'glm-4.5v',
      thinking: { type: 'disabled' },
      messages: [
        {
          role: 'system',
          content:
            'You are a clinical nutrition analyst. Estimate the nutrition of the meal in the photo. Respond with ONLY compact JSON: {"summary": "<what the meal is, one sentence>", "calories": <int kcal>, "protein": <grams>, "carbs": <grams>, "fat": <grams>}. Be realistic about portion sizes and cooking oils. No markdown, no extra text.',
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Estimate this meal\'s nutrition. JSON only.' },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    });
    const raw = completion?.choices?.[0]?.message?.content ?? '';
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return null;
    const j = JSON.parse(m[0]);
    return {
      summary: String(j.summary ?? 'Meal logged').slice(0, 240),
      calories: Math.max(0, Math.min(4000, Math.round(Number(j.calories) || 0))),
      protein: Math.max(0, Math.min(300, Number(j.protein) || 0)),
      carbs: Math.max(0, Math.min(500, Number(j.carbs) || 0)),
      fat: Math.max(0, Math.min(300, Number(j.fat) || 0)),
    };
  } catch (e) {
    console.error('[photolog] vision failed:', e instanceof Error ? e.message : e);
    return null;
  }
}

export async function GET(req: NextRequest) {
  const profileId = req.nextUrl.searchParams.get('profileId');
  if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });

  const logs = await db.photoLog.findMany({
    where: { profileId },
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: { id: true, image: true, aiSummary: true, calories: true, protein: true, carbs: true, fat: true, verdict: true, createdAt: true },
  });
  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profileId = body?.profileId as string | undefined;
    const image = typeof body?.image === 'string' ? body.image : '';
    if (!profileId || !image.startsWith('data:image/')) {
      return NextResponse.json({ error: 'profileId and image data URL required' }, { status: 400 });
    }
    if (image.length > 900_000) {
      return NextResponse.json({ error: 'Image too large — please retake' }, { status: 413 });
    }

    const est = await analyzePlate(image);
    const profile = await db.profile.findUnique({
      where: { id: profileId },
      select: { targetCalories: true },
    });
    const target = profile?.targetCalories ?? 2000;

    const verdict = est
      ? photoVerdict(est.calories, target, 'meal')
      : null;

    const log = await db.photoLog.create({
      data: {
        profileId,
        image,
        aiSummary: est?.summary ?? null,
        calories: est?.calories ?? null,
        protein: est?.protein ?? null,
        carbs: est?.carbs ?? null,
        fat: est?.fat ?? null,
        verdict,
      },
    });

    return NextResponse.json({
      ok: true,
      log: {
        id: log.id,
        image: log.image,
        aiSummary: log.aiSummary,
        calories: log.calories,
        protein: log.protein,
        carbs: log.carbs,
        fat: log.fat,
        verdict: log.verdict,
        createdAt: log.createdAt,
      },
      analyzed: !!est,
    });
  } catch (e) {
    console.error('[photolog] error', e);
    return NextResponse.json({ error: 'Photo log failed' }, { status: 500 });
  }
}
