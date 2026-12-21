-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TARJETA',
    "last4" TEXT,
    "color" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "Warranty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "invoiceId" TEXT NOT NULL,
    "lineId" TEXT,
    "productName" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "purchaseDate" DATETIME NOT NULL,
    "returnUntil" DATETIME,
    "warrantyUntil" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    CONSTRAINT "Warranty_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Claim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BORRADOR',
    "sourceKey" TEXT NOT NULL,
    "invoiceId" TEXT,
    "merchantName" TEXT NOT NULL,
    "merchantKey" TEXT,
    "amount" INTEGER,
    "recovered" INTEGER,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sentAt" DATETIME,
    "resolvedAt" DATETIME,
    "notes" TEXT,
    CONSTRAINT "Claim_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SubscriptionCancel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "merchantKey" TEXT NOT NULL,
    "merchantName" TEXT NOT NULL,
    "monthlyAmount" INTEGER NOT NULL,
    "cancelledAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "deadline" DATETIME,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'meta'
);

-- CreateTable
CREATE TABLE "GoalContribution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "goalId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "note" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    CONSTRAINT "GoalContribution_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Invoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "storedPath" TEXT,
    "contentHash" TEXT NOT NULL,
    "docType" TEXT NOT NULL DEFAULT 'TICKET',
    "supplierName" TEXT,
    "supplierTaxId" TEXT,
    "supplierKey" TEXT,
    "invoiceNumber" TEXT,
    "issueDate" DATETIME,
    "baseAmount" INTEGER,
    "vatRate" INTEGER,
    "vatAmount" INTEGER,
    "totalAmount" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "paymentMethod" TEXT,
    "confidence" REAL,
    "extractor" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OK',
    "issues" TEXT NOT NULL DEFAULT '[]',
    "duplicateDismissed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedAt" DATETIME,
    "duplicateOfId" TEXT,
    "supplierDetails" TEXT,
    "supplierId" TEXT,
    "merchantPromptDismissed" BOOLEAN NOT NULL DEFAULT false,
    "paidById" TEXT,
    "accountId" TEXT,
    CONSTRAINT "Invoice_duplicateOfId_fkey" FOREIGN KEY ("duplicateOfId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "Person" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Invoice" ("baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "docType", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "merchantPromptDismissed", "mimeType", "paidById", "paymentMethod", "reviewedAt", "status", "storedPath", "supplierDetails", "supplierId", "supplierKey", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate") SELECT "baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "docType", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "merchantPromptDismissed", "mimeType", "paidById", "paymentMethod", "reviewedAt", "status", "storedPath", "supplierDetails", "supplierId", "supplierKey", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate" FROM "Invoice";
DROP TABLE "Invoice";
ALTER TABLE "new_Invoice" RENAME TO "Invoice";
CREATE INDEX "Invoice_supplierKey_invoiceNumber_idx" ON "Invoice"("supplierKey", "invoiceNumber");
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");
CREATE INDEX "Invoice_supplierId_idx" ON "Invoice"("supplierId");
CREATE INDEX "Invoice_issueDate_idx" ON "Invoice"("issueDate");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Warranty_invoiceId_idx" ON "Warranty"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_sourceKey_key" ON "Claim"("sourceKey");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionCancel_merchantKey_key" ON "SubscriptionCancel"("merchantKey");

-- CreateIndex
CREATE INDEX "GoalContribution_goalId_idx" ON "GoalContribution"("goalId");
