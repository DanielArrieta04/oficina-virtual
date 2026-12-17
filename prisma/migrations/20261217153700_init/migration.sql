-- CreateTable
CREATE TABLE "Prospect" (
    "slug" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "website" TEXT,
    "rating" REAL,
    "reviews" INTEGER,
    "source" TEXT NOT NULL,
    "mapsUrl" TEXT,
    "diagnosis" TEXT NOT NULL,
    "services" JSONB NOT NULL,
    "stage" TEXT NOT NULL,
    "verdict" TEXT,
    "approvedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agent" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "output" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "Activity_agent_createdAt_idx" ON "Activity"("agent", "createdAt");

