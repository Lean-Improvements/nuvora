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
    "supplierName" TEXT,
    "supplierTaxId" TEXT,
    "invoiceNumber" TEXT,
    "issueDate" DATETIME,
    "baseAmount" INTEGER,
    "vatRate" INTEGER,
    "vatAmount" INTEGER,
    "withholdingRate" INTEGER,
    "withholdingAmount" INTEGER,
    "totalAmount" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "confidence" REAL,
    "extractor" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "issues" TEXT NOT NULL DEFAULT '[]',
    "duplicateDismissed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedAt" DATETIME,
    "duplicateOfId" TEXT,
    "decidedAt" DATETIME,
    "decidedBy" TEXT,
    CONSTRAINT "Invoice_duplicateOfId_fkey" FOREIGN KEY ("duplicateOfId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Invoice" ("baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "decidedAt", "decidedBy", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "mimeType", "status", "storedPath", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate", "withholdingAmount", "withholdingRate") SELECT "baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "decidedAt", "decidedBy", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "mimeType", "status", "storedPath", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate", "withholdingAmount", "withholdingRate" FROM "Invoice";
DROP TABLE "Invoice";
ALTER TABLE "new_Invoice" RENAME TO "Invoice";
CREATE INDEX "Invoice_supplierTaxId_invoiceNumber_idx" ON "Invoice"("supplierTaxId", "invoiceNumber");
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
