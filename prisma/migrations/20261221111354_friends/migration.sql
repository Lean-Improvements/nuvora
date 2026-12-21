-- CreateTable
CREATE TABLE "Friend" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "acceptedAt" DATETIME,
    "shareMine" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "FriendPrice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "friendId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "merchantKey" TEXT NOT NULL,
    "merchantName" TEXT NOT NULL,
    "seenAt" DATETIME NOT NULL,
    CONSTRAINT "FriendPrice_friendId_fkey" FOREIGN KEY ("friendId") REFERENCES "Friend" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Friend_code_key" ON "Friend"("code");

-- CreateIndex
CREATE INDEX "FriendPrice_friendId_idx" ON "FriendPrice"("friendId");
