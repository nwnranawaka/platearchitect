-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "goal" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "diet" TEXT NOT NULL,
    "allergies" TEXT NOT NULL DEFAULT '[]',
    "age" INTEGER NOT NULL,
    "gender" TEXT NOT NULL,
    "weightKg" REAL NOT NULL,
    "heightCm" REAL NOT NULL,
    "workoutFreq" TEXT NOT NULL,
    "workoutType" TEXT,
    "sleepHours" REAL NOT NULL,
    "stressLevel" TEXT NOT NULL,
    "cyclePhase" TEXT,
    "macroPref" TEXT NOT NULL,
    "cookingTime" INTEGER NOT NULL,
    "deepScan" TEXT,
    "likedRecipes" TEXT NOT NULL DEFAULT '[]',
    "fullName" TEXT,
    "email" TEXT,
    "whatsapp" TEXT,
    "emailOptOut" BOOLEAN NOT NULL DEFAULT false,
    "consentAt" DATETIME,
    "pregnancy" TEXT,
    "authProvider" TEXT,
    "authSubject" TEXT,
    "cuisinePref" TEXT,
    "bmr" REAL NOT NULL DEFAULT 0,
    "tdee" REAL NOT NULL DEFAULT 0,
    "targetCalories" REAL NOT NULL DEFAULT 0,
    "proteinTarget" REAL NOT NULL DEFAULT 0,
    "carbTarget" REAL NOT NULL DEFAULT 0,
    "fatTarget" REAL NOT NULL DEFAULT 0,
    "waterTarget" REAL NOT NULL DEFAULT 0,
    "weather" TEXT,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CheckIn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "energy" INTEGER NOT NULL DEFAULT 3,
    "mood" TEXT NOT NULL DEFAULT 'okay',
    "weightKg" REAL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CheckIn_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PhotoLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "aiSummary" TEXT,
    "calories" INTEGER,
    "protein" REAL,
    "carbs" REAL,
    "fat" REAL,
    "verdict" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PhotoLog_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MealPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "engine" TEXT NOT NULL DEFAULT 'database',
    "weatherNote" TEXT,
    "planJson" TEXT NOT NULL,
    "auditJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MealPlan_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Recipe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "localName" TEXT,
    "country" TEXT NOT NULL,
    "cuisine" TEXT NOT NULL,
    "mealType" TEXT NOT NULL,
    "diet" TEXT NOT NULL,
    "calories" INTEGER NOT NULL,
    "protein" REAL NOT NULL,
    "carbs" REAL NOT NULL,
    "fat" REAL NOT NULL,
    "fiber" REAL NOT NULL DEFAULT 0,
    "prepMinutes" INTEGER NOT NULL DEFAULT 20,
    "ingredients" TEXT NOT NULL DEFAULT '[]',
    "instructions" TEXT NOT NULL DEFAULT '[]',
    "tags" TEXT NOT NULL DEFAULT '[]',
    "emoji" TEXT NOT NULL DEFAULT '🍽️',
    "tempFit" TEXT NOT NULL DEFAULT 'any',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ScarcityState" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "totalSpots" INTEGER NOT NULL DEFAULT 500,
    "claimed" INTEGER NOT NULL DEFAULT 0,
    "lifetimeSpots" INTEGER NOT NULL DEFAULT 100,
    "lifetimeClaimed" INTEGER NOT NULL DEFAULT 0,
    "campaignStart" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "launchEndsAt" TEXT,
    "launchStartsAt" TEXT,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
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

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'stripe',
    "amountCents" INTEGER NOT NULL DEFAULT 500,
    "currency" TEXT NOT NULL DEFAULT 'usd',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "sessionRef" TEXT,
    "paymentIntentId" TEXT,
    "method" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Payment_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmailLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "to" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "providerId" TEXT,
    "error" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SupportMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "whatsapp" TEXT,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "adminReply" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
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

-- CreateTable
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

-- CreateTable
CREATE TABLE "Household" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "ownerProfileId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "HouseholdMember" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "householdId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'adult',
    "addedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PlanRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "profileId" TEXT NOT NULL,
    "planJson" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "CheckIn_profileId_date_key" ON "CheckIn"("profileId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "MealPlan_profileId_key" ON "MealPlan"("profileId");

-- CreateIndex
CREATE INDEX "CampaignEvent_name_createdAt_idx" ON "CampaignEvent"("name", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_profileId_key" ON "Payment"("profileId");

-- CreateIndex
CREATE INDEX "PlateSave_profileId_createdAt_idx" ON "PlateSave"("profileId", "createdAt");

-- CreateIndex
CREATE INDEX "MealLog_profileId_date_idx" ON "MealLog"("profileId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "HouseholdMember_householdId_profileId_key" ON "HouseholdMember"("householdId", "profileId");

-- CreateIndex
CREATE INDEX "PlanRevision_profileId_createdAt_idx" ON "PlanRevision"("profileId", "createdAt");

