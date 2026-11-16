// ─────────────────────────────────────────────────────────────
// AUDIT META — the single source of truth for the gate count
// used in ALL user-facing copy (landing, paywall, /lk, /jog,
// pricing perks). Kept in sync with AUDIT_CHECK_NAMES by
// tests/audit-meta.test.mjs (fails the build if they drift).
// RECIPE_COUNT is the recipe-pool number quoted in marketing
// copy; tests/audit-meta.test.mjs pins it to the D1 snapshot.
// ─────────────────────────────────────────────────────────────
export const AUDIT_GATE_COUNT = 29;
export const RECIPE_COUNT = 171;
