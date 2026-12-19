ALTER TABLE "Prospect" ADD COLUMN "diagnosticoComercial" TEXT;
ALTER TABLE "Prospect" ADD COLUMN "commercialStatus" TEXT NOT NULL DEFAULT 'listo';
ALTER TABLE "Prospect" ADD COLUMN "latitude" REAL;
ALTER TABLE "Prospect" ADD COLUMN "longitude" REAL;
ALTER TABLE "Prospect" ADD COLUMN "placeType" TEXT;
ALTER TABLE "Prospect" ADD COLUMN "openingPeriods" JSONB;

CREATE TABLE "DemoMetric" (
    "slug" TEXT NOT NULL PRIMARY KEY,
    "views" INTEGER NOT NULL DEFAULT 0,
    "whatsappClicks" INTEGER NOT NULL DEFAULT 0,
    "mapsClicks" INTEGER NOT NULL DEFAULT 0,
    "formSubmits" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "DemoMetric_slug_fkey" FOREIGN KEY ("slug") REFERENCES "Prospect" ("slug") ON DELETE CASCADE ON UPDATE CASCADE
);
