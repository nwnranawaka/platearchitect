// SMART PLATE — "What's cooking at home?" free-text parser.
// POST /api/plate/parse { text } → matched component IDs + unknowns.
// Deterministic alias engine (src/lib/smart-plate/nlu.ts) — no LLM call,
// no PII stored. Deterministic LLM assist may layer on later, but it
// must still return IDs validated by the same allowlist.
import { NextRequest, NextResponse } from 'next/server';
import { parseDishes } from '@/lib/smart-plate/nlu';
import { FOODS_BY_ID } from '@/lib/smart-plate/foods';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: string };
    const text = (body.text ?? '').slice(0, 500);
    if (!text.trim()) return NextResponse.json({ error: 'text required' }, { status: 400 });
    const { matches, unknown } = parseDishes(text);
    return NextResponse.json({
      ok: true,
      matches: matches.map((m) => ({
        foodId: m.foodId,
        nameEn: FOODS_BY_ID[m.foodId]?.nameEn ?? m.foodId,
        nameSi: FOODS_BY_ID[m.foodId]?.nameSi ?? '',
        matchedText: m.matchedText,
        score: m.score,
      })),
      unknown: unknown.slice(0, 8),
    });
  } catch {
    return NextResponse.json({ error: 'Parse failed' }, { status: 500 });
  }
}
