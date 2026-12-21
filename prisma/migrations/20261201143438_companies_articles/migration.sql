-- CreateTable
CREATE TABLE "InvoiceLine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "code" TEXT,
    "description" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'ud',
    "unitPrice" INTEGER,
    "amount" INTEGER NOT NULL,
    "articleId" TEXT,
    CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InvoiceLine_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "name" TEXT NOT NULL,
    "taxId" TEXT NOT NULL,
    "address" TEXT,
    "postalCode" TEXT,
    "city" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "iban" TEXT,
    "defaultCategory" TEXT,
    "notes" TEXT,
    "isSupplier" BOOLEAN NOT NULL DEFAULT false,
    "isCustomer" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'manual'
);

-- CreateTable
CREATE TABLE "Article" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "matchKey" TEXT NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'ud',
    "unitPrice" INTEGER,
    "vatRate" INTEGER,
    "category" TEXT,
    "supplierTaxId" TEXT,
    "supplierId" TEXT,
    "lastPurchasedAt" DATETIME,
    "notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    CONSTRAINT "Article_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE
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
    "supplierDetails" TEXT,
    "supplierId" TEXT,
    "customerName" TEXT,
    "customerTaxId" TEXT,
    "customerDetails" TEXT,
    "customerId" TEXT,
    "partiesPromptDismissed" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Invoice_duplicateOfId_fkey" FOREIGN KEY ("duplicateOfId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Invoice" ("baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "decidedAt", "decidedBy", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "mimeType", "reviewedAt", "status", "storedPath", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate", "withholdingAmount", "withholdingRate") SELECT "baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "decidedAt", "decidedBy", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "mimeType", "reviewedAt", "status", "storedPath", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate", "withholdingAmount", "withholdingRate" FROM "Invoice";
DROP TABLE "Invoice";
ALTER TABLE "new_Invoice" RENAME TO "Invoice";
CREATE INDEX "Invoice_supplierTaxId_invoiceNumber_idx" ON "Invoice"("supplierTaxId", "invoiceNumber");
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");
CREATE INDEX "Invoice_supplierId_idx" ON "Invoice"("supplierId");
CREATE INDEX "Invoice_customerId_idx" ON "Invoice"("customerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "InvoiceLine_invoiceId_idx" ON "InvoiceLine"("invoiceId");

-- CreateIndex
CREATE INDEX "InvoiceLine_articleId_idx" ON "InvoiceLine"("articleId");

-- CreateIndex
CREATE UNIQUE INDEX "Company_taxId_key" ON "Company"("taxId");

-- CreateIndex
CREATE UNIQUE INDEX "Article_matchKey_key" ON "Article"("matchKey");

-- CreateIndex
CREATE INDEX "Article_supplierId_idx" ON "Article"("supplierId");
