import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { readUserSession } from '@/lib/social-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Allowlisted funnel events — mirrors CAMPAIGN_EVENTS in src/lib/campaign.ts.
const ALLOWED = new Set([
  'founder_page_view', 'founder_cta_click', 'assessment_start', 'assessment_complete',
  'founder_offer_view', 'stripe_checkout_start',
  'bank_transfer_start', 'bank_transfer_receipt_submitted', 'whatsapp_click',
]);

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

// Best-effort per-isolate rate limit (60 events/min/IP). D1 writes are cheap
// but this stops a runaway client from flooding the table.
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= 60) {
    hits.set(ip, arr);
    return true;
  }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear(); // memory guard
  return false;
}

const clip = (v: unknown, n = 120): string | null =>
  typeof v === 'string' && v.length ? v.slice(0, n) : null;

/**
 * POST /api/track { name, props?, path?, utm? } — campaign funnel event.
 * Analytics only: always answers fast, never errors loudly to the client.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('cf-connecting-ip') ?? 'local';
    if (limited(ip)) return new NextResponse(null, { status: 429 });

    const body = (await req.json().catch(() => null)) as {
      name?: string; props?: Record<string, unknown>; path?: string; utm?: Record<string, unknown>;
    } | null;
    const name = typeof body?.name === 'string' ? body.name : '';
    if (!ALLOWED.has(name)) return new NextResponse(null, { status: 204 }); // ignore, don't punish

    let profileId: string | null = null;
    try {
      const ses = await readUserSession(req);
      if (ses?.kind === 'bound') profileId = ses.profileId;
    } catch { /* anonymous is fine */ }

    // cookie pa_utm (set client-side by captureUtm) is the fallback attribution
    let utm = body?.utm ?? {};
    try {
      const raw = req.cookies.get('pa_utm')?.value;
      if (!Object.keys(utm).length && raw) utm = JSON.parse(decodeURIComponent(raw));
    } catch { /* keep body utm */ }

    const props: Record<string, string | number | boolean> = {};
    // edge geo (stamped by the middleware from Cloudflare's request.cf —
    // analytics-only, never gates anything)
    const cc = req.cookies.get('pa_geo_cc')?.value ?? req.headers.get('cf-ipcountry');
    if (cc && cc.length === 2) props.country = cc.toUpperCase();
    if (body?.props && typeof body.props === 'object') {
      for (const [k, v] of Object.entries(body.props).slice(0, 8)) {
        // P0 health-data firewall: never store health/quiz fields in analytics
        if (/condition|diagnos|weight|bmi|allerg|pcos|diabet|pregnan|kidney|age|height|goal|diet/i.test(k)) continue;
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          props[k.slice(0, 40)] = typeof v === 'string' ? v.slice(0, 120) : v;
        }
      }
    }

    await db.campaignEvent.create({
      data: {
        name,
        profileId,
        utmSource: clip(utm.utm_source),
        utmMedium: clip(utm.utm_medium),
        utmCampaign: clip(utm.utm_campaign),
        utmContent: clip(utm.utm_content),
        utmTerm: clip(utm.utm_term),
        path: clip(body?.path ?? null, 160),
        props: JSON.stringify(props),
      },
    });
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 }); // analytics never surfaces errors
  }
}
