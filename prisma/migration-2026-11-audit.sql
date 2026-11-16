-- AUDIT 2026-11 — additive migration (apply local + remote BEFORE deploy).
-- Every statement is additive (new nullable columns / harmless); safe to
-- re-run? No — ALTER TABLE ADD COLUMN fails if applied twice; that is the
-- signal it is already applied (treat "duplicate column name" as success).
-- Profile: explicit health-data consent + pregnancy guard input
ALTER TABLE "Profile" ADD COLUMN "consentAt" DATETIME;
ALTER TABLE "Profile" ADD COLUMN "pregnancy" TEXT;
-- ScarcityState: configurable founder-campaign START boundary
ALTER TABLE "ScarcityState" ADD COLUMN "launchStartsAt" TEXT;
-- Payment: refund/cancel lifecycle + Stripe payment_intent linkage + method
ALTER TABLE "Payment" ADD COLUMN "paymentIntentId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "method" TEXT;
