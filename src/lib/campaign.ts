'use client';

// ─────────────────────────────────────────────────────────────
// CAMPAIGN ANALYTICS (founder-48 launch + future campaigns)
//  · captureUtm() — first-touch UTM from the URL, persisted 30 days
//    (localStorage + pa_utm cookie) so server events and CTA hops
//    carry attribution across the whole funnel.
//  · track(name) — fire-and-forget POST to /api/track (allowlisted
//    server-side). Never blocks, never breaks the page.
//  · fbq mirror — no-op until NEXT_PUBLIC_META_PIXEL_ID exists.
// ─────────────────────────────────────────────────────────────

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
export type UtmKey = (typeof UTM_KEYS)[number];
export type Utm = Partial<Record<UtmKey, string>>;

export const CAMPAIGN_EVENTS = [
  'founder_page_view',
  'founder_cta_click',
  'assessment_start',
  'assessment_complete',
  'founder_offer_view',
  'stripe_checkout_start',
  'stripe_payment_success',
  'bank_transfer_start',
  'bank_transfer_receipt_submitted',
  'founder_activation',
  'whatsapp_click',
] as const;
export type CampaignEventName = (typeof CAMPAIGN_EVENTS)[number];

export function loadUtm(): Utm {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('pa_utm');
    if (!raw) return {};
    const j = JSON.parse(raw) as Record<string, unknown>;
    const out: Utm = {};
    for (const k of UTM_KEYS) if (typeof j[k] === 'string' && j[k]) out[k] = j[k] as string;
    return out;
  } catch {
    return {};
  }
}

/** Call once on campaign mount: stores fresh URL UTMs (first-touch wins). */
export function captureUtm(): Utm {
  if (typeof window === 'undefined') return {};
  try {
    const p = new URLSearchParams(window.location.search);
    const fresh: Utm = {};
    for (const k of UTM_KEYS) {
      const v = p.get(k);
      if (v) fresh[k] = v.slice(0, 120);
    }
    if (Object.keys(fresh).length) {
      const json = JSON.stringify(fresh);
      window.localStorage.setItem('pa_utm', json);
      document.cookie = `pa_utm=${encodeURIComponent(json)}; path=/; max-age=${30 * 24 * 3600}; SameSite=Lax`;
      return fresh;
    }
    return loadUtm();
  } catch {
    return {};
  }
}

/** '&utm_source=…' — append to on-site CTA hrefs so attribution survives the hop. */
export function utmQueryString(): string {
  const u = loadUtm();
  const q = new URLSearchParams();
  for (const k of UTM_KEYS) if (u[k]) q.set(k, u[k]!);
  const s = q.toString();
  return s ? `&${s}` : '';
}

export function track(name: CampaignEventName, props: Record<string, string | number | boolean> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ name, props, path: window.location.pathname, utm: loadUtm() }),
    }).catch(() => {});
    const w = window as unknown as { fbq?: (...a: unknown[]) => void };
    if (typeof w.fbq === 'function') w.fbq('trackCustom', name, props);
  } catch {
    /* analytics must never break UX */
  }
}
