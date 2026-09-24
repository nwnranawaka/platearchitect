import { NextResponse } from 'next/server';
import { getScarcity } from '@/lib/scarcity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/scarcity — live founder-spot counter (server-authoritative) */
export async function GET() {
  const info = await getScarcity();
  return NextResponse.json(info, { headers: { 'Cache-Control': 'no-store' } });
}
