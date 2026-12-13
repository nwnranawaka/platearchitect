-- P0 2026-12-13: entitlement + verified email. Apply to D1 BEFORE deploying p0 branch. Backup first.
ALTER TABLE Profile ADD COLUMN emailVerifiedAt DATETIME;
ALTER TABLE Profile ADD COLUMN selectedPlan TEXT;
ALTER TABLE Profile ADD COLUMN planTier TEXT;
ALTER TABLE Profile ADD COLUMN subscriptionStatus TEXT;
ALTER TABLE Profile ADD COLUMN currentPeriodEnd DATETIME;
ALTER TABLE Profile ADD COLUMN guaranteeEndsAt DATETIME;
ALTER TABLE Profile ADD COLUMN stripeCustomerId TEXT;
ALTER TABLE Profile ADD COLUMN stripeSubscriptionId TEXT;
ALTER TABLE Profile ADD COLUMN compReason TEXT;
ALTER TABLE Profile ADD COLUMN compExpiresAt DATETIME;
ALTER TABLE Payment ADD COLUMN plan TEXT;
ALTER TABLE Payment ADD COLUMN orderRef TEXT;
ALTER TABLE Payment ADD COLUMN currentPeriodEnd DATETIME;
