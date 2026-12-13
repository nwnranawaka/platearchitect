export interface EntitlementProfile {
  isPaid: boolean; planTier?: string | null; currentPeriodEnd?: Date | string | null;
  subscriptionStatus?: string | null; compExpiresAt?: Date | string | null;
}
/** Paid access: lifetime/comp-unexpired always; subscription until period end
 *  (cancel keeps access to paid-through date); legacy isPaid with no period
 *  data is grandfathered so existing buyers never lose access on deploy. */
export function resolveEntitlement(p: EntitlementProfile | null | undefined, now = new Date()): boolean {
  if (!p?.isPaid) return false;
  if (p.subscriptionStatus === 'refunded') return false;
  if (p.planTier === 'lifetime') return true;
  if (p.planTier === 'comp' || p.subscriptionStatus === 'comp') {
    return !p.compExpiresAt || new Date(p.compExpiresAt) > now;
  }
  if (p.currentPeriodEnd) return new Date(p.currentPeriodEnd) > now;
  return true; // legacy grandfather
}
export function periodEndFor(plan: string, from = new Date()): Date | null {
  const d = new Date(from);
  if (plan === 'annual') { d.setFullYear(d.getFullYear() + 1); return d; }
  if (plan === 'monthly' || plan === 'runner') { d.setMonth(d.getMonth() + 1); return d; }
  return null; // lifetime
}
export function bankOrderRef(profileId: string): string {
  let h = 0; for (const c of profileId) h = ((h * 31) + c.charCodeAt(0)) >>> 0;
  return `PA-2026-${String(h % 1000000).padStart(6, '0')}`;
}
