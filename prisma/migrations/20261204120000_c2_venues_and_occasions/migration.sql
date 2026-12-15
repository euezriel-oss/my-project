-- CreateTable
CREATE TABLE "Venue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "address" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "packageId" TEXT,
    "type" TEXT NOT NULL DEFAULT 'PACKAGE',
    "eventType" TEXT NOT NULL,
    "eventDate" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "venueType" TEXT,
    "venueId" TEXT,
    "venueIsCustom" BOOLEAN NOT NULL DEFAULT false,
    "occasionCategory" TEXT,
    "eventTypeIsCustom" BOOLEAN NOT NULL DEFAULT false,
    "expectedGuestCount" INTEGER NOT NULL,
    "preferredTheme" TEXT,
    "budget" REAL,
    "budgetRange" TEXT,
    "notes" TEXT,
    "decorWishes" TEXT,
    "referencePhotos" TEXT NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "statusTimeline" TEXT NOT NULL DEFAULT '{}',
    "totalPrice" REAL,
    "downPaymentAmount" REAL,
    "amountPaid" REAL NOT NULL DEFAULT 0,
    "remainingBalance" REAL,
    "rejectionReason" TEXT,
    "cancellationAgreed" BOOLEAN NOT NULL DEFAULT false,
    "cancellationFee" REAL,
    "cancellationWaived" BOOLEAN NOT NULL DEFAULT false,
    "cancellationReason" TEXT,
    "detailsConfirmedBy" TEXT,
    "detailsConfirmedAt" DATETIME,
    "detailsSnapshot" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "EventPackage" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Booking_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("amountPaid", "budget", "budgetRange", "cancellationAgreed", "cancellationFee", "cancellationReason", "cancellationWaived", "clientId", "createdAt", "decorWishes", "detailsConfirmedAt", "detailsConfirmedBy", "detailsSnapshot", "downPaymentAmount", "eventDate", "eventType", "expectedGuestCount", "id", "notes", "packageId", "preferredTheme", "referencePhotos", "rejectionReason", "remainingBalance", "status", "statusTimeline", "totalPrice", "type", "updatedAt", "venue") SELECT "amountPaid", "budget", "budgetRange", "cancellationAgreed", "cancellationFee", "cancellationReason", "cancellationWaived", "clientId", "createdAt", "decorWishes", "detailsConfirmedAt", "detailsConfirmedBy", "detailsSnapshot", "downPaymentAmount", "eventDate", "eventType", "expectedGuestCount", "id", "notes", "packageId", "preferredTheme", "referencePhotos", "rejectionReason", "remainingBalance", "status", "statusTimeline", "totalPrice", "type", "updatedAt", "venue" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE INDEX "Booking_clientId_idx" ON "Booking"("clientId");
CREATE INDEX "Booking_packageId_idx" ON "Booking"("packageId");
CREATE INDEX "Booking_eventDate_idx" ON "Booking"("eventDate");
CREATE INDEX "Booking_status_idx" ON "Booking"("status");
CREATE INDEX "Booking_type_idx" ON "Booking"("type");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Venue_type_isActive_idx" ON "Venue"("type", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Venue_name_type_key" ON "Venue"("name", "type");
