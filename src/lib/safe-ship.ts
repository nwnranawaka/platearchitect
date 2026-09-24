// ─────────────────────────────────────────────────────────────
// SAFE-SHIP GATE (ADR-0005) — shared route/test definition of the
// audit codes that BLOCK baseline delivery, plus the deterministic
// rotation-salt used by the safe-retry ladder.
// ─────────────────────────────────────────────────────────────
import type { AuditIssue, AuditReport } from './types';

/** Genuinely dangerous audit findings — a baseline attempt with any of
 *  these is rejected by the safe-retry ladder (up to 3 deterministic
 *  re-compositions). Quality-band majors stay visible warnings (ADR-0005). */
export const BLOCKING_CODES: ReadonlySet<string> = new Set([
  'ALLERGEN_DETECTED',
  'DIET_VIOLATION',
  'SAFETY_CALORIE_FLOOR',
  'TARGET_SAFETY',
  'PROTEIN_SAFETY',
]);

/** Accepts a full AuditReport OR a raw `{ issues }` audit result. */
export function blockingCodesOf(audit: AuditReport | { issues: AuditIssue[] }): string[] {
  const issues = Array.isArray((audit as { issues?: AuditIssue[] }).issues)
    ? (audit as { issues: AuditIssue[] }).issues
    : ((audit as AuditReport).deterministic?.issues ?? []);
  return [...new Set(issues.filter((i) => BLOCKING_CODES.has(i.code)).map((i) => i.code))];
}

/** Deterministic per-profile salt → the safe-retry ladder explores a
 *  different (still fully ordered) rotation of the same pools. */
export function rotationSaltFor(profileId: string): number {
  let h = 0;
  for (let i = 0; i < profileId.length; i++) h = (h * 31 + profileId.charCodeAt(i)) >>> 0;
  return h % 9973;
}
