-- V3 Smart Plate additive migration (reversible: DROP TABLE).
-- Extracted from prisma migrate diff (d1-schema.sql) — new tables only.
CREATE TABLE "PlateSave" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "componentsJson" TEXT NOT NULL,
    "totalsJson" TEXT,
    "engineVersion" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PlateSave_profileId_createdAt_idx" ON "PlateSave"("profileId", "createdAt");

CREATE TABLE "MealLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'plate',
    "componentsJson" TEXT NOT NULL,
    "totalsJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "MealLog_profileId_date_idx" ON "MealLog"("profileId", "date");
