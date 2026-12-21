import { createHash } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Invoice } from "@prisma/client";
import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { categorize } from "./domain/categorize";
import { findDuplicate } from "./domain/duplicates";
import { merchantKey } from "./domain/party";
import { statusFor } from "./domain/status";
import type { ExtractedInvoice, InvoiceFile, ValidationIssue } from "./domain/types";
import { validateInvoice } from "./domain/validation";
import { getExtractor } from "./extraction";
import { syncInvoiceArticles } from "./articles";
import { createWarrantiesForInvoice, defaultAccountFor } from "./premium";
import { CompanyValidationError, createCompanyFromInvoice, findCompanyByKey } from "./companies";

export const STORAGE_DIR = path.join(process.cwd(), "storage", "uploads");

export const MAX_FILE_BYTES = 15 * 1024 * 1024;

export function parseIssues(inv: Pick<Invoice, "issues">): ValidationIssue[] {
  try {
    return JSON.parse(inv.issues) as ValidationIssue[];
  } catch {
    return [];
  }
}

async function duplicateCandidates(excludeId?: string) {
  return prisma.invoice.findMany({
    where: excludeId ? { id: { not: excludeId } } : {},
    select: { id: true, supplierKey: true, invoiceNumber: true, totalAmount: true, issueDate: true, contentHash: true },
  });
}

export interface UploadOptions {
  /** Dar de alta sin preguntar el comercio y los productos nuevos. */
  autoCreate?: boolean;
}

export interface UploadOutcome {
  invoice: Invoice;
  /** El comercio no está dado de alta (tras el alta automática, si se pidió). */
  unknownMerchant: boolean;
  /** Comercio dado de alta automáticamente. */
  createdMerchant: { id: string; name: string } | null;
  articles: { created: number; linked: number; pending: number };
}

/**
 * Procesa un ticket o factura: lo lee, lo comprueba, lo clasifica, busca duplicados, lo guarda
 * y lo vincula con el comercio y los productos que ya existen. Con `autoCreate`, da de alta los nuevos.
 */
export async function processUpload(file: InvoiceFile, options: UploadOptions = {}): Promise<UploadOutcome> {
  const extractor = getExtractor();
  return storeInvoice(file, await extractor.extract(file), extractor.name, options);
}

/**
 * Guarda un gasto ya leído: comprueba, clasifica, busca duplicados, lo vincula y guarda el
 * documento. La usan la subida y los scripts que cargan datos de ejemplo.
 */
export async function storeInvoice(file: InvoiceFile, data: ExtractedInvoice, extractorName: string, options: UploadOptions = {}): Promise<UploadOutcome> {
  const contentHash = createHash("sha256").update(file.bytes).digest("hex");
  const key = merchantKey(data.supplierName, data.supplierTaxId);
  const merchant = await findCompanyByKey(key);
  // Si el comercio tiene una categoría propia, manda sobre la clasificación por palabras clave.
  const category = merchant?.defaultCategory ?? categorize(data.supplierName, data.lineDescriptions);
  const issues = validateInvoice({ ...data, lines: data.lines });
  const dup = findDuplicate({ ...data, supplierKey: key, contentHash }, await duplicateCandidates());
  const accountId = await defaultAccountFor(data.paymentMethod);

  const created = await prisma.invoice.create({
    data: { userId: await currentUserId(), 
      fileName: file.name,
      mimeType: file.mimeType,
      contentHash,
      docType: data.docType,
      supplierName: data.supplierName,
      supplierTaxId: data.supplierTaxId,
      supplierKey: key,
      supplierDetails: data.supplierDetails ? JSON.stringify(data.supplierDetails) : null,
      supplierId: merchant?.id ?? null,
      invoiceNumber: data.invoiceNumber,
      issueDate: data.issueDate,
      baseAmount: data.baseAmount,
      vatRate: data.vatRate,
      vatAmount: data.vatAmount,
      totalAmount: data.totalAmount,
      currency: data.currency,
      paymentMethod: data.paymentMethod,
      accountId,
      confidence: data.confidence,
      extractor: extractorName,
      category,
      issues: JSON.stringify(issues),
      duplicateOfId: dup?.id ?? null,
      status: statusFor(issues, dup?.id ?? null, false),
      lines: {
        create: data.lines.map((l, i) => ({
          position: i,
          code: l.code,
          description: l.description,
          quantity: l.quantity,
          unit: l.unit,
          unitPrice: l.unitPrice,
          amount: l.amount,
        })),
      },
    },
  });

  await mkdir(STORAGE_DIR, { recursive: true });
  const ext = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "") || "";
  const storedPath = path.join(STORAGE_DIR, `${created.id}${ext}`);
  await writeFile(storedPath, file.bytes);
  await prisma.invoice.update({ where: { id: created.id }, data: { storedPath } });

  let createdMerchant: UploadOutcome["createdMerchant"] = null;
  if (options.autoCreate && !merchant && key) {
    try {
      const r = await createCompanyFromInvoice(created.id);
      if (r.created) createdMerchant = { id: r.company.id, name: r.company.name };
    } catch (e) {
      // Datos insuficientes (p. ej. sin nombre): queda pendiente de alta manual.
      if (!(e instanceof CompanyValidationError)) throw e;
    }
  }
  const articles = await syncInvoiceArticles(created.id, { autoCreate: !!options.autoCreate });
  await createWarrantiesForInvoice(created.id);

  const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: created.id } });
  return { invoice, unknownMerchant: !invoice.supplierId && !!invoice.supplierKey, createdMerchant, articles };
}

export type EditableFields = Pick<
  Invoice,
  "docType" | "supplierName" | "supplierTaxId" | "invoiceNumber" | "issueDate" | "baseAmount" | "vatRate" | "vatAmount" | "totalAmount" | "category" | "paymentMethod"
>;

/**
 * Guarda las correcciones del usuario y vuelve a pasar las comprobaciones.
 * Guardar cuenta como revisión: los avisos quedan aceptados, los errores no.
 */
export async function updateInvoiceData(id: string, fields: EditableFields): Promise<Invoice> {
  const current = await prisma.invoice.findUniqueOrThrow({ where: { id }, include: { lines: { select: { amount: true } } } });
  // Tras una corrección manual ya no aplica la confianza de la lectura.
  const issues = validateInvoice({ ...fields, confidence: null, lines: current.lines });
  const key = merchantKey(fields.supplierName, fields.supplierTaxId);
  const dup = current.duplicateDismissed ? null : findDuplicate({ ...fields, supplierKey: key, contentHash: current.contentHash }, await duplicateCandidates(id));
  // Si cambia el comercio, el gasto pasa al comercio que corresponda (o a ninguno).
  const merchant = await findCompanyByKey(key);
  return prisma.invoice.update({
    where: { id },
    data: {
      ...fields,
      supplierKey: key,
      supplierId: merchant?.id ?? null,
      issues: JSON.stringify(issues),
      reviewedAt: new Date(),
      duplicateOfId: dup?.id ?? null,
      status: statusFor(issues, dup?.id ?? null, true),
    },
  });
}

/** Da por bueno el gasto tal como está: acepta los avisos (los errores siguen pidiendo revisión). */
export async function markReviewed(id: string): Promise<Invoice> {
  const current = await prisma.invoice.findUniqueOrThrow({ where: { id } });
  return prisma.invoice.update({
    where: { id },
    data: { reviewedAt: new Date(), status: statusFor(parseIssues(current), current.duplicateOfId, true) },
  });
}

/** El usuario indica que no es un duplicado. */
export async function dismissDuplicate(id: string): Promise<Invoice> {
  const current = await prisma.invoice.findUniqueOrThrow({ where: { id } });
  return prisma.invoice.update({
    where: { id },
    data: { duplicateDismissed: true, duplicateOfId: null, status: statusFor(parseIssues(current), null, current.reviewedAt !== null) },
  });
}

/** Borra un gasto y su documento. Sus productos y su comercio se conservan. */
export async function deleteInvoice(id: string): Promise<void> {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id } });
  await prisma.invoice.delete({ where: { id } });
  if (inv.storedPath) {
    await rm(inv.storedPath, { force: true });
    await rm(`${inv.storedPath}.preview.png`, { force: true });
  }
}

/** «Ahora no» al aviso de comercio nuevo. */
export async function dismissMerchantPrompt(id: string): Promise<void> {
  await prisma.invoice.update({ where: { id }, data: { merchantPromptDismissed: true } });
}
