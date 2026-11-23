// ─────────────────────────────────────────────────────────────
// AUDIT META — the single source of truth for the gate count
// used in ALL user-facing copy (landing, paywall, /lk, /jog,
// pricing perks). Kept in sync with AUDIT_CHECK_NAMES by
// tests/audit-meta.test.mjs (fails the build if they drift).
// RECIPE_COUNT is the recipe-pool number quoted in marketing
// copy; tests/audit-meta.test.mjs pins it to the D1 snapshot.
// ─────────────────────────────────────────────────────────────
export const AUDIT_GATE_COUNT = 29;
/** 2026-11 SL Catalog V2 (+139 LK dishes) + Western 500 (west-001..500):
 *  310 → 810 total, 229 Sri Lankan, 500 Western (US/UK/CA/AU/EU markets). */
export const RECIPE_COUNT = 810;
/** Sri-Lanka-only dish count quoted on the SL-first landing blocks. */
export const SL_RECIPE_COUNT = 229;
/** Western Expansion catalog count (2026-11 Global Expansion). */
export const WESTERN_RECIPE_COUNT = 500;
/** Markets served — computed from the COUNTRIES table so copy can never drift. */
export const COUNTRY_COUNT = 47;
