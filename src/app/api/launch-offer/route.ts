import { NextResponse } from 'next/server';
import { OFFER } from '@/lib/pricing';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
/** Founder Annual window truth (no seat counters). */
export async function GET() {
  const endsAt = Date.parse(OFFER.endsAt);
  return NextResponse.json({ active: Date.now() < endsAt, plan: 'annual', lkr: OFFER.plans.annual.lkr, currency: 'lkr', endsAt: OFFER.endsAt, renewalLkr: OFFER.plans.annual.lkr });
}
