# SECURITY_AND_SECRETS — V3.1 posture and owner-gated actions

## Shipped in V3.1 (deploy d324c81b)
1. **SESSION_SECRET is the sole user-session signer** — the ADMIN_TOKEN verification
   fallback is REMOVED (`social-auth.ts verifyHmac`). Rotation-safe: new cookies sign
   with SESSION_SECRET only; no persistent second key remains.
2. **Ownership guards** (`sessionOwnsProfile`): a bound session can only act on its own
   profile — enforced on /api/plate/save, /api/plate/log, /api/plan/replace,
   /api/plan/undo, /api/family (GET + POST). Anonymous callers keep the
   unguessable-cuid pattern used app-wide. Mismatch → 403.
3. Profile-input enum guards (V3) retained; PlanRevision/undo is ownership-guarded.
4. Secrets remain Workers-secrets only (`SESSION_SECRET`, `ADMIN_TOKEN`, Stripe, z.ai,
   OAuth, Resend); repo scanned — no credentials committed (`.env*` gitignored).

## Owner decisions required (NOT executed autonomously)
| # | Item | Required owner action | Risk if deferred |
|---|---|---|---|
| 1 | ~~ADMIN_TOKEN rotation~~ **DONE 2026-10-27**: new 256-bit value generated server-side, piped to wrangler (never in chat/repo), owner copy in `.secrets/admin-token.txt` (gitignored, mode 600); pre-rotation the email-unsub + jog HMACs were migrated to SESSION_SECRET signing with dual-key verify (deploy df794213) so old links/cookies survive. Verified 7/7 (`.zscripts/verify-token-rotation.mjs`). | none |
| 2 | **Private git remote** (no remote configured; history local) | create owner-approved private repo; we then push verified history after a final secret scan | single-machine history loss risk |
| 3 | **Family Kitchen go-live** | set `FAMILY_KITCHEN_ENABLED=1` + approve family pricing | none (dark by design) |
| 4 | **Narrated video VO** | commission licensed EN/SI narration | none (captioned by design) |

## Session-cookie semantics (unchanged, re-verified)
`pa_user` = `p.<profileId>.<expiry>.<sig>` (bound) / `n.<b64url blob>.<expiry>.<sig>`
(pending); 30 d; HMAC-SHA256(SESSION_SECRET). audit-auth-flow 13/13 against V3.1 prod.

## Payments integrity
Webhook HMAC + amount gates unchanged; verify-payments + audit-links-payments green
(V3.1 harness); no pricing/entitlement changes in V3.1.
