import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { articleMatchKey, articleNameFromLine } from "./domain/article";
import type { SavingsInvoice, SavingsLine } from "./domain/savings";
import type { RecurringCharge } from "./domain/subscriptions";
import type { PricePoint } from "./domain/prices";
import type { BudgetExpense } from "./domain/budgets";

/**
 * Carga todos los gastos con sus productos y su reparto, y los adapta a lo que necesitan el
 * asesor de ahorro, las suscripciones, el presupuesto y el comparador de precios.
 */
export async function loadExpenses() {
  return prisma.invoice.findMany({
    orderBy: { issueDate: "desc" },
    include: {
      lines: { orderBy: { position: "asc" }, include: { article: { select: { id: true, name: true, unit: true, matchKey: true } } } },
      shares: true,
    },
  });
}
export type LoadedExpense = Awaited<ReturnType<typeof loadExpenses>>[number];

/** Gastos que cuentan (los duplicados no). */
export const counts = (e: Pick<LoadedExpense, "status">) => e.status !== "DUPLICATE";

/** La persona «yo» (se crea si no existe). */
export async function me() {
  return (await prisma.person.findFirst({ where: { isMe: true } })) ?? prisma.person.create({ data: { userId: await currentUserId(),  name: "Yo", color: "#0B8574", isMe: true } });
}

/**
 * Lo que te toca pagar de un gasto: tu parte si está repartido; si no, el total.
 * Si lo repartiste y no participas, 0.
 */
export function myAmount(e: Pick<LoadedExpense, "totalAmount" | "shares">, meId: string): number {
  if (e.shares.length === 0) return e.totalAmount ?? 0;
  return e.shares.find((s) => s.personId === meId)?.amount ?? 0;
}

export function savingsInputs(list: LoadedExpense[]): { invoices: SavingsInvoice[]; lines: SavingsLine[] } {
  return {
    invoices: list.map((i) => ({
      id: i.id,
      number: i.invoiceNumber,
      issueDate: i.issueDate,
      status: i.status,
      supplierKey: i.supplierKey,
      supplierName: i.supplierName,
      supplierId: i.supplierId,
      baseAmount: i.baseAmount,
      vatRate: i.vatRate,
      vatAmount: i.vatAmount,
      totalAmount: i.totalAmount,
      linesTotal: i.lines.length ? i.lines.reduce((s, l) => s + l.amount, 0) : null,
      category: i.category,
      text: i.lines.map((l) => l.description).join(" "),
    })),
    lines: list.flatMap((i) =>
      i.lines.map((l) => ({
        invoiceId: i.id,
        // Misma clave tanto si la línea ya está vinculada a un producto como si no.
        itemKey: l.article?.matchKey ?? articleMatchKey(i.supplierKey, l.code, l.description),
        itemName: l.article?.name ?? articleNameFromLine(l.description),
        articleId: l.article?.id ?? null,
        unit: l.article?.unit ?? l.unit,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
      })),
    ),
  };
}

export function recurringCharges(list: LoadedExpense[]): RecurringCharge[] {
  return list
    .filter((i) => counts(i) && i.issueDate && i.supplierKey && i.totalAmount != null)
    .map((i) => ({
      invoiceId: i.id,
      merchantKey: i.supplierKey!,
      merchantName: i.supplierName ?? i.supplierKey!,
      merchantId: i.supplierId,
      date: i.issueDate!,
      amount: i.totalAmount!,
      category: i.category,
      text: i.lines.map((l) => l.description).join(" "),
    }));
}

export function pricePoints(list: LoadedExpense[]): PricePoint[] {
  return list
    .filter((i) => counts(i) && i.issueDate && i.supplierKey)
    .flatMap((i) =>
      i.lines
        .filter((l) => l.unitPrice != null)
        .map((l) => ({
          name: l.article?.name ?? articleNameFromLine(l.description),
          unit: l.article?.unit ?? l.unit,
          unitPrice: l.unitPrice!,
          quantity: l.quantity,
          date: i.issueDate!,
          merchantKey: i.supplierKey!,
          merchantName: i.supplierName ?? i.supplierKey!,
          articleId: l.article?.id ?? null,
          invoiceId: i.id,
          category: i.category,
        })),
    );
}

export function budgetExpenses(list: LoadedExpense[], meId: string): BudgetExpense[] {
  return list.filter((i) => counts(i) && i.issueDate).map((i) => ({ date: i.issueDate!, category: i.category, amount: myAmount(i, meId) }));
}
