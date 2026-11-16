// ─────────────────────────────────────────────────────────────
// RATE LIMIT — fixed-window limiter for abuse-sensitive API
// routes (audit P1: auth/email, admin/login, generate-plan,
// photolog, checkout, profile).
//
// MECHANISM: per-Worker-isolate in-memory map (same pattern the
// /api/track limiter uses). Honest limitation: Workers may run
// several isolates, so the effective ceiling is N × isolates —
// this blunts scripted abuse and cost bombs without adding a D1
// round-trip to hot paths. Elevated intervals stay documented in
// SECURITY_AND_PRIVACY_AUDIT.md.
// ─────────────────────────────────────────────────────────────

const buckets = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 10_000;

/**
 * Consume one unit for `key`. Returns false when the caller has
 * exceeded `max` events inside `windowMs` and must be rejected.
 */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    if (buckets.size >= MAX_KEYS) buckets.clear(); // hard memory guard
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}

/** Client identity for limiting: edge IP header, fall back to IP. */
export function clientKey(req: Request, scope: string): string {
  const ip =
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown';
  return `${scope}:${ip}`;
}
