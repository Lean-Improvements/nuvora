/*
  Warnings:

  - You are about to drop the column `supplierTaxId` on the `Article` table. All the data in the column will be lost.
  - You are about to drop the column `vatRate` on the `Article` table. All the data in the column will be lost.
  - You are about to drop the column `isCustomer` on the `Company` table. All the data in the column will be lost.
  - You are about to drop the column `isSupplier` on the `Company` table. All the data in the column will be lost.
  - You are about to drop the column `customerDetails` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `customerId` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `customerName` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `customerTaxId` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `decidedAt` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `decidedBy` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `partiesPromptDismissed` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `withholdingAmount` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `withholdingRate` on the `Invoice` table. All the data in the column will be lost.
  - Added the required column `key` to the `Company` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "Person" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "isMe" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "ExpenseShare" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    CONSTRAINT "ExpenseShare_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExpenseShare_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "updatedAt" DATETIME NOT NULL,
    "category" TEXT NOT NULL,
    "monthlyLimit" INTEGER NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Article" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "matchKey" TEXT NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'ud',
    "unitPrice" INTEGER,
    "category" TEXT,
    "merchantKey" TEXT,
    "supplierId" TEXT,
    "lastPurchasedAt" DATETIME,
    "notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    CONSTRAINT "Article_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Article" ("category", "code", "createdAt", "id", "lastPurchasedAt", "matchKey", "name", "notes", "source", "supplierId", "unit", "unitPrice", "updatedAt") SELECT "category", "code", "createdAt", "id", "lastPurchasedAt", "matchKey", "name", "notes", "source", "supplierId", "unit", "unitPrice", "updatedAt" FROM "Article";
DROP TABLE "Article";
ALTER TABLE "new_Article" RENAME TO "Article";
CREATE UNIQUE INDEX "Article_matchKey_key" ON "Article"("matchKey");
CREATE INDEX "Article_supplierId_idx" ON "Article"("supplierId");
CREATE TABLE "new_Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "taxId" TEXT,
    "address" TEXT,
    "postalCode" TEXT,
    "city" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "iban" TEXT,
    "defaultCategory" TEXT,
    "notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual'
);
INSERT INTO "new_Company" ("address", "city", "createdAt", "defaultCategory", "email", "iban", "id", "name", "notes", "phone", "postalCode", "source", "taxId", "updatedAt") SELECT "address", "city", "createdAt", "defaultCategory", "email", "iban", "id", "name", "notes", "phone", "postalCode", "source", "taxId", "updatedAt" FROM "Company";
DROP TABLE "Company";
ALTER TABLE "new_Company" RENAME TO "Company";
CREATE UNIQUE INDEX "Company_key_key" ON "Company"("key");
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
    CONSTRAINT "Invoice_duplicateOfId_fkey" FOREIGN KEY ("duplicateOfId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "Person" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Invoice" ("baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "mimeType", "reviewedAt", "status", "storedPath", "supplierDetails", "supplierId", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate") SELECT "baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "mimeType", "reviewedAt", "status", "storedPath", "supplierDetails", "supplierId", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate" FROM "Invoice";
DROP TABLE "Invoice";
ALTER TABLE "new_Invoice" RENAME TO "Invoice";
CREATE INDEX "Invoice_supplierKey_invoiceNumber_idx" ON "Invoice"("supplierKey", "invoiceNumber");
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");
CREATE INDEX "Invoice_supplierId_idx" ON "Invoice"("supplierId");
CREATE INDEX "Invoice_issueDate_idx" ON "Invoice"("issueDate");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ExpenseShare_personId_idx" ON "ExpenseShare"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseShare_invoiceId_personId_key" ON "ExpenseShare"("invoiceId", "personId");

-- CreateIndex
CREATE UNIQUE INDEX "Budget_category_key" ON "Budget"("category");
