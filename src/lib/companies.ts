import type { Company, Invoice } from "@prisma/client";
import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { fillEmpty, merchantKey, parseDetails, validateCompany, type CompanyField, type CompanyInput } from "./domain/party";

/** Comercios: dónde gastas. Se reconocen por su clave (NIF o nombre normalizado). */

export type CompanySource = "manual" | "invoice";

export class CompanyValidationError extends Error {
  constructor(readonly errors: Partial<Record<CompanyField, string>>) {
    super(Object.values(errors)[0] ?? "Datos no válidos.");
  }
}

export async function findCompanyByKey(key: string | null | undefined): Promise<Company | null> {
  return key ? prisma.company.findFirst({ where: { key } }) : null;
}

/** Ficha de comercio rellena con lo que se leyó del ticket o factura. */
export function draftFromInvoice(inv: Invoice): CompanyInput {
  return {
    name: inv.supplierName,
    taxId: inv.supplierTaxId,
    ...parseDetails(inv.supplierDetails),
    defaultCategory: inv.category,
    notes: null,
  };
}

/** Vincula al comercio los gastos y productos que aún no lo están y llevan su clave. */
export async function linkToCompany(company: Company): Promise<void> {
  await prisma.invoice.updateMany({ where: { supplierId: null, supplierKey: company.key }, data: { supplierId: company.id } });
  await prisma.article.updateMany({ where: { supplierId: null, merchantKey: company.key }, data: { supplierId: company.id } });
}

export interface UpsertResult {
  company: Company;
  created: boolean;
  /** Campos que estaban vacíos y se han completado (si ya existía). */
  filled: string[];
}

/** Da de alta un comercio. Si ya existe, completa los campos vacíos y vincula sus gastos. */
export async function upsertCompany(input: CompanyInput, source: CompanySource): Promise<UpsertResult> {
  const { data, errors } = validateCompany(input);
  if (Object.keys(errors).length) throw new CompanyValidationError(errors);

  const existing = await prisma.company.findFirst({ where: { key: data.key } });
  if (existing) {
    const { taxId, address, postalCode, city, email, phone, iban, defaultCategory, notes } = data;
    const changes: Record<string, unknown> = fillEmpty(existing, { taxId, address, postalCode, city, email, phone, iban, defaultCategory, notes });
    const company = Object.keys(changes).length ? await prisma.company.update({ where: { id: existing.id }, data: changes }) : existing;
    await linkToCompany(company);
    return { company, created: false, filled: Object.keys(changes) };
  }

  const company = await prisma.company.create({ data: { userId: await currentUserId(),  ...data, source } });
  await linkToCompany(company);
  return { company, created: true, filled: [] };
}

export async function createCompanyFromInvoice(invoiceId: string): Promise<UpsertResult> {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
  return upsertCompany(draftFromInvoice(inv), "invoice");
}

export async function updateCompany(id: string, input: CompanyInput): Promise<Company> {
  const { data, errors } = validateCompany(input);
  if (Object.keys(errors).length) throw new CompanyValidationError(errors);
  const clash = await prisma.company.findFirst({ where: { key: data.key } });
  if (clash && clash.id !== id) throw new CompanyValidationError({ name: `Ya existe ese comercio: ${clash.name}.` });
  const company = await prisma.company.update({ where: { id }, data });
  await linkToCompany(company);
  return company;
}

/** Borra la ficha. Sus gastos y productos se conservan, solo dejan de estar vinculados. */
export async function deleteCompany(id: string): Promise<void> {
  await prisma.company.delete({ where: { id } });
}

export interface UnknownMerchant {
  key: string;
  name: string;
  invoiceCount: number;
  total: number;
  /** Gasto más reciente: de él se toman los datos para el alta. */
  invoiceId: string;
}

/** Comercios que aparecen en gastos pero no están dados de alta. */
export async function unknownMerchants(): Promise<UnknownMerchant[]> {
  const invoices = await prisma.invoice.findMany({ where: { supplierId: null, supplierKey: { not: null } }, orderBy: { createdAt: "desc" } });
  const groups = new Map<string, UnknownMerchant>();
  for (const inv of invoices) {
    const key = inv.supplierKey ?? merchantKey(inv.supplierName, inv.supplierTaxId)!;
    const g = groups.get(key);
    if (g) {
      g.invoiceCount++;
      g.total += inv.totalAmount ?? 0;
    } else {
      groups.set(key, { key, name: inv.supplierName ?? key, invoiceCount: 1, total: inv.totalAmount ?? 0, invoiceId: inv.id });
    }
  }
  return [...groups.values()];
}
