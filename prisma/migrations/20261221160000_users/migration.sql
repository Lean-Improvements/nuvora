-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT,
    "googleId" TEXT,
    "image" TEXT
);

-- Los datos que ya había pasan a ser del usuario de demostración (src/lib/demoUser.ts).
INSERT INTO "User" ("id", "createdAt", "updatedAt", "email", "name", "passwordHash") VALUES ('usuario-demo', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'demo@nuvora.test', 'Alex García', 'scrypt$c2472893fadb19e8ec005d2bba3e431a$404c1992324a62f79e1339ac7d076057f2f4beb532fb3521743ed1151b3283a93543f88e639588f4f28d4610ab0ab84e6b31e61e02786e7548aeef379e64a489');

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TARJETA',
    "last4" TEXT,
    "color" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Account" ("userId", "color", "createdAt", "id", "isDefault", "kind", "last4", "name") SELECT 'usuario-demo', "color", "createdAt", "id", "isDefault", "kind", "last4", "name" FROM "Account";
DROP TABLE "Account";
ALTER TABLE "new_Account" RENAME TO "Account";
CREATE INDEX "Account_userId_idx" ON "Account"("userId");
CREATE TABLE "new_Article" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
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
    CONSTRAINT "Article_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Article_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Article" ("userId", "category", "code", "createdAt", "id", "lastPurchasedAt", "matchKey", "merchantKey", "name", "notes", "source", "supplierId", "unit", "unitPrice", "updatedAt") SELECT 'usuario-demo', "category", "code", "createdAt", "id", "lastPurchasedAt", "matchKey", "merchantKey", "name", "notes", "source", "supplierId", "unit", "unitPrice", "updatedAt" FROM "Article";
DROP TABLE "Article";
ALTER TABLE "new_Article" RENAME TO "Article";
CREATE INDEX "Article_supplierId_idx" ON "Article"("supplierId");
CREATE UNIQUE INDEX "Article_userId_matchKey_key" ON "Article"("userId", "matchKey");
CREATE TABLE "new_Budget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "category" TEXT NOT NULL,
    "monthlyLimit" INTEGER NOT NULL,
    CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Budget" ("userId", "category", "id", "monthlyLimit", "updatedAt") SELECT 'usuario-demo', "category", "id", "monthlyLimit", "updatedAt" FROM "Budget";
DROP TABLE "Budget";
ALTER TABLE "new_Budget" RENAME TO "Budget";
CREATE UNIQUE INDEX "Budget_userId_category_key" ON "Budget"("userId", "category");
CREATE TABLE "new_Claim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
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
    CONSTRAINT "Claim_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Claim_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Claim" ("userId", "amount", "body", "createdAt", "id", "invoiceId", "kind", "merchantKey", "merchantName", "notes", "recovered", "resolvedAt", "sentAt", "sourceKey", "status", "subject", "updatedAt") SELECT 'usuario-demo', "amount", "body", "createdAt", "id", "invoiceId", "kind", "merchantKey", "merchantName", "notes", "recovered", "resolvedAt", "sentAt", "sourceKey", "status", "subject", "updatedAt" FROM "Claim";
DROP TABLE "Claim";
ALTER TABLE "new_Claim" RENAME TO "Claim";
CREATE UNIQUE INDEX "Claim_userId_sourceKey_key" ON "Claim"("userId", "sourceKey");
CREATE TABLE "new_Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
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
    "source" TEXT NOT NULL DEFAULT 'manual',
    CONSTRAINT "Company_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Company" ("userId", "address", "city", "createdAt", "defaultCategory", "email", "iban", "id", "key", "name", "notes", "phone", "postalCode", "source", "taxId", "updatedAt") SELECT 'usuario-demo', "address", "city", "createdAt", "defaultCategory", "email", "iban", "id", "key", "name", "notes", "phone", "postalCode", "source", "taxId", "updatedAt" FROM "Company";
DROP TABLE "Company";
ALTER TABLE "new_Company" RENAME TO "Company";
CREATE UNIQUE INDEX "Company_userId_key_key" ON "Company"("userId", "key");
CREATE TABLE "new_Friend" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "acceptedAt" DATETIME,
    "shareMine" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Friend_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Friend" ("userId", "acceptedAt", "code", "color", "createdAt", "id", "name", "shareMine", "status") SELECT 'usuario-demo', "acceptedAt", "code", "color", "createdAt", "id", "name", "shareMine", "status" FROM "Friend";
DROP TABLE "Friend";
ALTER TABLE "new_Friend" RENAME TO "Friend";
CREATE UNIQUE INDEX "Friend_userId_code_key" ON "Friend"("userId", "code");
CREATE TABLE "new_Goal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "deadline" DATETIME,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'meta',
    CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Goal" ("userId", "color", "createdAt", "deadline", "icon", "id", "name", "target") SELECT 'usuario-demo', "color", "createdAt", "deadline", "icon", "id", "name", "target" FROM "Goal";
DROP TABLE "Goal";
ALTER TABLE "new_Goal" RENAME TO "Goal";
CREATE INDEX "Goal_userId_idx" ON "Goal"("userId");
CREATE TABLE "new_Income" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date" DATETIME NOT NULL,
    "amount" INTEGER NOT NULL,
    "gross" INTEGER,
    "withheld" INTEGER,
    "kind" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "recurring" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "accountId" TEXT,
    CONSTRAINT "Income_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Income_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Income" ("userId", "accountId", "amount", "createdAt", "date", "gross", "id", "kind", "notes", "recurring", "source", "withheld") SELECT 'usuario-demo', "accountId", "amount", "createdAt", "date", "gross", "id", "kind", "notes", "recurring", "source", "withheld" FROM "Income";
DROP TABLE "Income";
ALTER TABLE "new_Income" RENAME TO "Income";
CREATE INDEX "Income_date_idx" ON "Income"("date");
CREATE INDEX "Income_userId_idx" ON "Income"("userId");
CREATE TABLE "new_Invoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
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
    CONSTRAINT "Invoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Invoice_duplicateOfId_fkey" FOREIGN KEY ("duplicateOfId") REFERENCES "Invoice" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_paidById_fkey" FOREIGN KEY ("paidById") REFERENCES "Person" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Invoice_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Invoice" ("userId", "accountId", "baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "docType", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "merchantPromptDismissed", "mimeType", "paidById", "paymentMethod", "reviewedAt", "status", "storedPath", "supplierDetails", "supplierId", "supplierKey", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate") SELECT 'usuario-demo', "accountId", "baseAmount", "category", "confidence", "contentHash", "createdAt", "currency", "docType", "duplicateDismissed", "duplicateOfId", "extractor", "fileName", "id", "invoiceNumber", "issueDate", "issues", "merchantPromptDismissed", "mimeType", "paidById", "paymentMethod", "reviewedAt", "status", "storedPath", "supplierDetails", "supplierId", "supplierKey", "supplierName", "supplierTaxId", "totalAmount", "updatedAt", "vatAmount", "vatRate" FROM "Invoice";
DROP TABLE "Invoice";
ALTER TABLE "new_Invoice" RENAME TO "Invoice";
CREATE INDEX "Invoice_supplierKey_invoiceNumber_idx" ON "Invoice"("supplierKey", "invoiceNumber");
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");
CREATE INDEX "Invoice_supplierId_idx" ON "Invoice"("supplierId");
CREATE INDEX "Invoice_issueDate_idx" ON "Invoice"("issueDate");
CREATE INDEX "Invoice_userId_idx" ON "Invoice"("userId");
CREATE TABLE "new_Person" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "isMe" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Person_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Person" ("userId", "color", "createdAt", "id", "isMe", "name") SELECT 'usuario-demo', "color", "createdAt", "id", "isMe", "name" FROM "Person";
DROP TABLE "Person";
ALTER TABLE "new_Person" RENAME TO "Person";
CREATE INDEX "Person_userId_idx" ON "Person"("userId");
CREATE TABLE "new_SavingsSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trigger" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "yearly" INTEGER NOT NULL,
    "once" INTEGER NOT NULL,
    "opportunities" INTEGER NOT NULL,
    "report" TEXT NOT NULL,
    CONSTRAINT "SavingsSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SavingsSnapshot" ("userId", "createdAt", "id", "once", "opportunities", "reason", "report", "trigger", "yearly") SELECT 'usuario-demo', "createdAt", "id", "once", "opportunities", "reason", "report", "trigger", "yearly" FROM "SavingsSnapshot";
DROP TABLE "SavingsSnapshot";
ALTER TABLE "new_SavingsSnapshot" RENAME TO "SavingsSnapshot";
CREATE INDEX "SavingsSnapshot_createdAt_idx" ON "SavingsSnapshot"("createdAt");
CREATE INDEX "SavingsSnapshot_userId_idx" ON "SavingsSnapshot"("userId");
CREATE TABLE "new_SubscriptionCancel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "merchantKey" TEXT NOT NULL,
    "merchantName" TEXT NOT NULL,
    "monthlyAmount" INTEGER NOT NULL,
    "cancelledAt" DATETIME NOT NULL,
    CONSTRAINT "SubscriptionCancel_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SubscriptionCancel" ("userId", "cancelledAt", "createdAt", "id", "merchantKey", "merchantName", "monthlyAmount") SELECT 'usuario-demo', "cancelledAt", "createdAt", "id", "merchantKey", "merchantName", "monthlyAmount" FROM "SubscriptionCancel";
DROP TABLE "SubscriptionCancel";
ALTER TABLE "new_SubscriptionCancel" RENAME TO "SubscriptionCancel";
CREATE UNIQUE INDEX "SubscriptionCancel_userId_merchantKey_key" ON "SubscriptionCancel"("userId", "merchantKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");

