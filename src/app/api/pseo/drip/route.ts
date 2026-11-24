// /api/pseo/drip — the daily drip-feed indexer (directive §4).
// GET/POST with CRON_SECRET (or INDEXNOW_KEY): pops the next queued batch,
// pushes ≤2,000 URLs to IndexNow (Bing/Yandex/Seznam) and ≤150/day to the
// Google Indexing API when service-account env is present; marks the queue;
// logs to pseo_gsc_logs.
import { NextResponse } from 'next/server';
import { dripBatch, markPushed, logDrip, dripStats } from '@/lib/pseo';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

const GOOGLE_DAILY_CAP = 30; // Within Cloudflare Worker 50 subrequests limit
const INDEXNOW_BATCH = 2000;

const formatUrl = (u: string) => (u.startsWith('http') ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`);

function authorized(req: Request): boolean {
  const secret = process.env.PSEO_CRON_SECRET;
  if (!secret) return true; // no secret configured → open (queue actions are idempotent)
  const header = req.headers.get('authorization') ?? '';
  const key = new URL(req.url).searchParams.get('key');
  return header === `Bearer ${secret}` || key === secret;
}

export async function GET(req: Request) {
  return handle(req);
}
export async function POST(req: Request) {
  return handle(req);
}

async function handle(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { dripBatch, markPushed, logDrip, dripStats } = await import('@/lib/pseo');
  const stats = await dripStats();

  const results: Record<string, unknown> = { queuedRemaining: stats.queued, pushedToDate: { google: stats.google, bing: stats.bing } };

  // ── IndexNow (Bing/Yandex/Seznam) — up to 2,000 URLs per call ──
  const indexNowKey = process.env.INDEXNOW_KEY;
  if (!indexNowKey) {
    results.indexnow = { skipped: 'INDEXNOW_KEY env not set' };
  } else {
    const batch = await dripBatch(INDEXNOW_BATCH);
    if (batch.length) {
      const payload = {
        host: 'platearchitect.com',
        key: indexNowKey,
        keyLocation: `https://platearchitect.com/${indexNowKey}.txt`,
        urlList: batch.map((r) => formatUrl(r.url)),
      };
      const res = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const ok = res.status >= 200 && res.status < 300;
      if (ok) await markPushed(batch.map((b) => b.url), 'bing');
      await logDrip('indexnow', batch.length, res.status, (await res.text().catch(() => '')).slice(0, 400));
      results.indexnow = { pushed: batch.length, http: res.status };
    } else {
      results.indexnow = { pushed: 0, note: 'queue empty' };
    }
  }

  // ── Google Indexing API — ≤150/day, requires a service account ──
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!email || !privateKey) {
    results.google = { skipped: 'GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY env not set (≤150/day cap applies when enabled)' };
  } else {
    const batch = (await dripBatch(GOOGLE_DAILY_CAP)).filter((b) => b.url.includes('/guides/') || b.url.includes('/diets/'));
    if (!batch.length) {
      results.google = { pushed: 0, note: 'no indexing-api-eligible URLs queued' };
    } else {
      try {
        const { importPKCS8 } = await import('node:crypto') as never as { importPKCS8: unknown };
        void importPKCS8;
      } catch { /* non-node runtime guard */ }
      // JWT via WebCrypto — sign RS256 for Google's token endpoint
      const nowSec = Math.floor(Date.now() / 1000);
      const b64 = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString('base64url');
      const header = b64({ alg: 'RS256', typ: 'JWT' });
      const claim = b64({
        iss: email,
        scope: 'https://www.googleapis.com/auth/indexing',
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec, exp: nowSec + 3600,
      });
      const data = `${header}.${claim}`;
      try {
        const keyData = await crypto.subtle.importKey(
          'pkcs8',
          pemToArrayBuffer(privateKey),
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false, ['sign'],
        );
        const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keyData, new TextEncoder().encode(data));
        const jwt = `${data}.${Buffer.from(sig).toString('base64url')}`;
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
        });
        const tokenJson = (await tokenRes.json()) as { access_token?: string };
        if (!tokenJson.access_token) throw new Error('no access token from Google');
        const urls = (await dripBatch(GOOGLE_DAILY_CAP, 'painpoints')).map((b) => formatUrl(b.url));
        let pushed = 0; let lastStatus = 0; let lastBody = '';
        for (const u of urls.slice(0, GOOGLE_DAILY_CAP)) {
          const r = await fetch('https://indexing.googleapis.com/v3/urlNotifications:publish', {
            method: 'POST',
            headers: { Authorization: `Bearer ${tokenJson.access_token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: u, type: 'URL_UPDATED' }),
          });
          lastStatus = r.status; pushed += r.ok ? 1 : 0;
          if (r.status === 429) break; // daily quota — resume tomorrow
        }
        if (pushed) await markPushed(urls.slice(0, pushed), 'google');
        await logDrip('google-indexing', pushed, lastStatus, '');
        results.google = { pushed, http: lastStatus };
      } catch (e) {
        results.google = { error: String(e).slice(0, 200) };
      }
    }
  }

  // ── sitemap pings ──
  const pingResults: Record<string, number> = {};
  for (const engine of ['www.google.com', 'www.bing.com']) {
    try {
      const r = await fetch(`https://${engine}/ping?sitemap=${encodeURIComponent(`${SITE_URL}/sitemap-index.xml`)}`);
      pingResults[engine] = r.status;
    } catch { pingResults[engine] = 0; }
  }
  results.pings = pingResults;
  await logDrip('sitemap-ping', 2, 200, JSON.stringify(pingResults));

  return NextResponse.json({ ok: true, ...results });
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem.replace(/-----BEGIN PRIVATE KEY-----/, '').replace(/-----END PRIVATE KEY-----/, '').replace(/\s+/g, '');
  const buf = Buffer.from(b64, 'base64');
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}
