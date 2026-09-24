// ─────────────────────────────────────────────────────────────
// /api/health — one-call deployment smoke test + monitoring probe.
// Verifies: process, DB roundtrip, AI provider config, Stripe mode,
// recipe count. Safe to expose publicly (no user data returned).
// ─────────────────────────────────────────────────────────────
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { aiProviderInfo } from '@/lib/ai-client';
import { STRIPE_ENABLED } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const APP_VERSION = '1.0.0'; // keep in sync with package.json on release

export async function GET() {
  const started = Date.now();
  let dbOk = false;
  let recipes = -1;
  try {
    recipes = await db.recipe.count();
    dbOk = recipes >= 0;
  } catch (e) {
    console.error('[health] database check failed:', e instanceof Error ? e.message : e);
    dbOk = false;
  }

  const body = {
    ok: dbOk,
    service: 'ai-diet-architect',
    version: APP_VERSION,
    time: new Date().toISOString(),
    latencyMs: Date.now() - started,
    checks: {
      database: dbOk ? 'ok' : 'error',
      recipes,
      ai: await aiProviderInfo(),
      stripe: STRIPE_ENABLED ? 'live' : 'demo',
    },
  };
  return NextResponse.json(body, { status: dbOk ? 200 : 503 });
}
