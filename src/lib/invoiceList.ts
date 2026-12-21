import { applyFilters, type FilterableInvoice, type InvoiceFilters } from "./domain/invoiceFilters";
import { loadExpenses, me, myAmount } from "./expenses";
import { prisma } from "./db";
import { parseIssues } from "./invoices";

export interface ListedInvoice extends FilterableInvoice {
  id: string;
  supplierId: string | null;
  baseAmount: number | null;
  vatAmount: number | null;
  /** Lo que te toca a ti (tu parte si es compartido). */
  myAmount: number;
  createdAt: Date;
}

export interface Option {
  value: string;
  label: string;
  count: number;
}

/**
 * Carga todos los gastos y aplica los filtros en memoria. Así la búsqueda ignora tildes
 * (SQLite no lo hace) y los filtros son los mismos que se prueban en invoiceFilters.test.ts.
 * Con decenas de miles de gastos habría que llevar los filtros a la consulta.
 */
export async function listInvoices(f: InvoiceFilters) {
  const [rows, yo, accs] = await Promise.all([loadExpenses(), me(), prisma.account.findMany({ orderBy: { createdAt: "asc" } })]);
  const list: ListedInvoice[] = rows.map((i) => {
    const issues = parseIssues(i);
    return {
      id: i.id,
      supplierId: i.supplierId,
      supplierName: i.supplierName,
      supplierKey: i.supplierKey,
      supplierTaxId: i.supplierTaxId,
      invoiceNumber: i.invoiceNumber,
      fileName: i.fileName,
      issueDate: i.issueDate,
      createdAt: i.createdAt,
      baseAmount: i.baseAmount,
      vatAmount: i.vatAmount,
      totalAmount: i.totalAmount,
      myAmount: myAmount(i, yo.id),
      category: i.category,
      status: i.status,
      docType: i.docType,
      paymentMethod: i.paymentMethod,
      accountId: i.accountId,
      shared: i.shares.length > 0,
      errorCount: issues.filter((x) => x.severity === "error").length,
      warningCount: issues.filter((x) => x.severity === "warning").length,
    };
  });

  const result = applyFilters(list, f);
  const sum = (k: "totalAmount" | "myAmount") => result.all.reduce((s, i) => s + (i[k] ?? 0), 0);

  // Opciones de los desplegables: solo lo que aparece en los gastos, con cuántos hay.
  const options = (key: (i: ListedInvoice) => string | null, label: (i: ListedInvoice) => string | null): Option[] => {
    const m = new Map<string, Option>();
    for (const i of list) {
      const v = key(i);
      if (!v) continue;
      const o = m.get(v) ?? { value: v, label: label(i) ?? v, count: 0 };
      o.count++;
      m.set(v, o);
    }
    return [...m.values()].sort((a, b) => a.label.localeCompare(b.label, "es"));
  };

  return {
    ...result,
    totalCount: list.length,
    totals: { total: sum("totalAmount"), mine: sum("myAmount") },
    merchants: options((i) => i.supplierKey, (i) => i.supplierName),
    categories: options((i) => i.category, (i) => i.category),
    payments: options((i) => i.paymentMethod, (i) => i.paymentMethod),
    accounts: [
      ...accs.map((a) => ({ value: a.id, label: a.last4 ? `${a.name} ·· ${a.last4}` : a.name, count: list.filter((i) => i.accountId === a.id).length })),
      { value: "ninguna", label: "Sin cuenta", count: list.filter((i) => !i.accountId).length },
    ].filter((o) => o.count > 0),
  };
}
