-- V3.1 additive: plan version history (reversible: DROP TABLE).
CREATE TABLE "PlanRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "planJson" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PlanRevision_profileId_createdAt_idx" ON "PlanRevision"("profileId", "createdAt");
