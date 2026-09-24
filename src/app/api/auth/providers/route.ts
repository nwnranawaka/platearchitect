import { NextResponse } from 'next/server';
import { configuredProviders } from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/auth/providers — which social buttons to render. */
export async function GET() {
  return NextResponse.json({ ok: true, providers: configuredProviders() }, { headers: { 'Cache-Control': 'no-store' } });
}
