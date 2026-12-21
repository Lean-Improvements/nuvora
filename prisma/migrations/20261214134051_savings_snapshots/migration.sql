-- CreateTable
CREATE TABLE "SavingsSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trigger" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "yearly" INTEGER NOT NULL,
    "once" INTEGER NOT NULL,
    "opportunities" INTEGER NOT NULL,
    "report" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "SavingsSnapshot_createdAt_idx" ON "SavingsSnapshot"("createdAt");
