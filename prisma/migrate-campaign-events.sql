-- Incremental migration: CampaignEvent table + ScarcityState.launchEndsAt
-- (48-hour founder campaign). Applied to LOCAL D1 for the preview build;
-- the SAME statements run against REMOTE only after owner approval.
ALTER TABLE "ScarcityState" ADD COLUMN "launchEndsAt" TEXT;
CREATE TABLE "CampaignEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "profileId" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,
    "utmTerm" TEXT,
    "path" TEXT,
    "props" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "CampaignEvent_name_createdAt_idx" ON "CampaignEvent"("name", "createdAt");
