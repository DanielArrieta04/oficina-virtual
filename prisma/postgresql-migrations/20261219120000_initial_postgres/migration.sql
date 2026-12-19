-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Prospect" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "website" TEXT,
    "whatsappOverride" TEXT,
    "rating" DOUBLE PRECISION,
    "reviews" INTEGER,
    "source" TEXT NOT NULL,
    "mapsUrl" TEXT,
    "diagnosis" TEXT NOT NULL,
    "diagnosticoComercial" TEXT,
    "commercialStatus" TEXT NOT NULL DEFAULT 'listo',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "placeType" TEXT,
    "openingPeriods" JSONB,
    "services" JSONB NOT NULL,
    "demoCopy" JSONB,
    "hours" JSONB,
    "stage" TEXT NOT NULL,
    "verdict" TEXT,
    "approvedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prospect_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "DemoMetric" (
    "slug" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "whatsappClicks" INTEGER NOT NULL DEFAULT 0,
    "mapsClicks" INTEGER NOT NULL DEFAULT 0,
    "formSubmits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DemoMetric_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "agent" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "output" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Activity_agent_createdAt_idx" ON "Activity"("agent", "createdAt");

-- AddForeignKey
ALTER TABLE "DemoMetric" ADD CONSTRAINT "DemoMetric_slug_fkey" FOREIGN KEY ("slug") REFERENCES "Prospect"("slug") ON DELETE CASCADE ON UPDATE CASCADE;
