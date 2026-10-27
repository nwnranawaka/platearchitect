# DEPLOY_AND_ROLLBACK — V3.1

## Deployed
- **Version `d324c81b-a1a1-41cb-91f5-7172835a3a77`** (2026-10-27, `npm run cf:deploy`),
  Worker `ai-diet-architect` @ https://platearchitect.com (+ /lk, /jog, /lk/founder-48).
- Prior versions: V3.1 fix chain `4fa11eb0` (V3 final) — wrangler keeps version history.

## D1 changes (all ADDITIVE — code rollback needs no data rollback)
1. V3: PlateSave, MealLog, Household, HouseholdMember (pre-V3.1 deploy, backup
   `backups/d1-pre-v3-2026-10-21.sql`).
2. V3.1: **PlanRevision** table (local+remote) + **18 recipe rows** `slk-p01…p18`
   (`prisma/seed-v31-protein.sql`; remote now 171 recipes). No existing row touched;
   seed is idempotent-by-check in the source seeder.
Rollback of the data (if ever wanted): `DELETE FROM Recipe WHERE id LIKE 'slk-p%'`
(+ DROP TABLE PlanRevision) — reversible, but NOT required for code rollback.

## Code rollback
`npx wrangler rollback` (previous Worker version). Frontend-only V3.1 surface
(banner/toggle/media) reverts cleanly; engine V3.1 math also reverts with it.

## Media rollback (previous video)
V3 files remain live at `/media/*`. Rollback = point `SOURCES` in
`HowItWorksVideo.tsx` back to `/media/…` and redeploy (single-line change).

## Verification performed post-deploy (evidence in REGRESSION_RESULTS.md)
health(171) · v31 media 200s · landing sections 10/10 · responsive 36/36 ·
launch-offer 8/8 · plate replace+undo live ✓ · full harness log archived ·
2 real customer profiles untouched throughout.
