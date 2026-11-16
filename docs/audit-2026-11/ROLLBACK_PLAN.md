# ROLLBACK_PLAN.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108` (candidate release)

## 1. Rollback surfaces and their mechanics

| Change class | Rollback |
|---|---|
| **Worker code deploy** | `git checkout v3/smart-plate && OPENNEXT_DISABLE_DEV_BINDINGS=1 npm run cf:build && npm run cf:deploy` — single-command revert to the pre-audit production line (workers.dev fallback serves the same worker; no separate staging worker exists). Time ≈ one build (~3-5 min). |
| **Campaign window** | Cockpit Campaign tab → clear START + END overrides (and no deploy vars) → offer closes instantly site-wide, fail-closed. No deploy needed. |
| **D1 migration (additive)** | NO reversal required — five nullable columns (`Profile.consentAt/pregnancy`, `ScarcityState.launchStartsAt`, `Payment.paymentIntentId/method`). Old code ignores them; new code tolerates NULLs. If you insist on physical removal (unnecessary): `ALTER TABLE … DROP COLUMN` × 5 after reverting code. |
| **Stripe webhook event set** | Removing `charge.refunded` from the dashboard only stops NEW refund revocations — already-revoked entitlements stay revoked (policy-correct). No code rollback needed. |
| **Security fixes** | DO NOT roll back (P0s). If a login-path regression appears, the targeted mitigation is `authProvider`-binding flags, not wholesale revert — escalate to the owner first. |
| **Scarcity counters** | Stored reserves are admin-settable in the cockpit; real-paid counts derive from immutable Payment rows — no rollback concept needed. |

## 2. Emergency kill switch (keep the site, kill the risk)
Cockpit → clear campaign window (§1 row 2). If the Worker itself is misbehaving: redeploy `v3/smart-plate` (§1 row 1). workers.dev keeps serving whatever the Worker serves — there is no independent static fallback by design (AGENTS.md).

## 3. Trigger criteria (from PRODUCTION_RELEASE_CHECKLIST §7)
health not-ok · auth-flow failures on the mailbox-code path (e.g. Resend undeliverable AND users lock out → expected fail-closed behavior is "social login still works"; only treat as rollback if BOUND-session restore also breaks) · amount-gate rejections for the standard offers · CSP-induced client breakage observed in audit-mobile.

## 4. Post-rollback duties
1. Re-run `node scripts/e2e-live.mjs` + `/api/health` to confirm the reverted line is healthy.
2. Re-apply the D1 migration state check (columns may remain — harmless).
3. Record the incident in `worklog.md` with trigger evidence.
4. Re-audit the failing surface before the next release attempt; do not re-arm the campaign until the trigger is understood.

## 5. Backup facts (pre-engagement)
- Recipe snapshot pinned: `backups/local-d1-recipes-snapshot-2026-09-24.json` (171 rows — test-locked).
- Remote D1 was NOT modified by this engagement (migration applied LOCAL only; remote application is an explicit release step).
- No Stripe products/prices were created or changed (sessions use inline price_data).
- Prior production line: branch `v3/smart-plate` @ `b5dfff9` (deployed before this audit).
