-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "cancelReason" TEXT;
ALTER TABLE "Booking" ADD COLUMN "cancelledAt" DATETIME;
ALTER TABLE "Booking" ADD COLUMN "cancelledBy" TEXT;

-- CreateTable
CREATE TABLE "BookingAttachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BookingAttachment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Room" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subCategory" TEXT NOT NULL,
    "authority" TEXT NOT NULL,
    "building" TEXT NOT NULL,
    "floor" INTEGER NOT NULL,
    "capacity" INTEGER NOT NULL,
    "areaSqm" REAL NOT NULL,
    "facilitiesJson" TEXT NOT NULL,
    "openingTime" TEXT NOT NULL DEFAULT '07:00',
    "closingTime" TEXT NOT NULL DEFAULT '21:00',
    "isDosenOnly" BOOLEAN NOT NULL DEFAULT false,
    "imageUrl" TEXT
);
INSERT INTO "new_Room" ("areaSqm", "authority", "building", "capacity", "category", "code", "facilitiesJson", "floor", "id", "imageUrl", "isDosenOnly", "name", "subCategory")
SELECT "areaSqm", "authority", "building", "capacity", "category", "code", "facilitiesJson", "floor", "id", "imageUrl", "isDosenOnly", "name", "subCategory" FROM "Room";
DROP TABLE "Room";
ALTER TABLE "new_Room" RENAME TO "Room";
CREATE UNIQUE INDEX "Room_code_key" ON "Room"("code");
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "unit" TEXT,
    "department" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "facultyId" TEXT,
    CONSTRAINT "User_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_User" ("department", "email", "facultyId", "id", "identifier", "initials", "name", "passwordHash", "phone", "role", "unit")
SELECT "department", "email", "facultyId", "id", "identifier", "initials", "name", '', "phone", "role", "unit" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "BookingAttachment_storageKey_key" ON "BookingAttachment"("storageKey");

-- CreateIndex
CREATE INDEX "BookingAttachment_bookingId_idx" ON "BookingAttachment"("bookingId");

-- CreateIndex
CREATE INDEX "Booking_roomId_date_status_idx" ON "Booking"("roomId", "date", "status");

-- CreateIndex
CREATE INDEX "Booking_authority_status_idx" ON "Booking"("authority", "status");
