import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { budgetReport } from "./domain/budgets";
import { comparePrices } from "./domain/prices";
import { balances, settle, splitEqually, validateShares } from "./domain/sharing";
import { detectSubscriptions, overlappingSubscriptions } from "./domain/subscriptions";
import { CATEGORIES } from "./domain/types";
import { budgetExpenses, counts, loadExpenses, me, pricePoints, recurringCharges } from "./expenses";

/** Funciones de gastos personales: presupuesto, suscripciones, compartidos y precios. */

// ── Presupuesto ──

export async function budgets(now = new Date()) {
  const [list, yo, rows] = await Promise.all([loadExpenses(), me(), prisma.budget.findMany()]);
  const limits = Object.fromEntries(rows.map((b) => [b.category, b.monthlyLimit]));
  return budgetReport(budgetExpenses(list, yo.id), limits, now, CATEGORIES);
}

/** Fija (o quita, con null) el límite mensual de una categoría. */
export async function setBudget(category: string, monthlyLimit: number | null): Promise<void> {
  if (!(CATEGORIES as readonly string[]).includes(category)) throw new Error("Categoría desconocida.");
  if (monthlyLimit == null || monthlyLimit <= 0) {
    await prisma.budget.deleteMany({ where: { category } });
    return;
  }
  await prisma.budget.upsert({ where: { userId_category: { userId: await currentUserId(), category } }, create: { userId: await currentUserId(), category, monthlyLimit }, update: { monthlyLimit } });
}

// ── Suscripciones y recibos ──

export async function subscriptions(now = new Date()) {
  const [list, cancels] = await Promise.all([loadExpenses(), prisma.subscriptionCancel.findMany()]);
  const cancelBy = new Map(cancels.map((c) => [c.merchantKey, c]));
  const subs = detectSubscriptions(recurringCharges(list), now).map((s) => {
    const cancel = cancelBy.get(s.merchantKey) ?? null;
    const chargesAfterCancel = cancel ? s.charges.filter((c) => c.date > cancel.cancelledAt) : [];
    return { ...s, cancel, chargesAfterCancel };
  });
  const active = subs.filter((s) => !s.overdue && !s.cancel);
  return {
    subs,
    active,
    /** Dadas de baja (por ti); las que te siguen cobrando, primero. */
    cancelled: subs.filter((s) => s.cancel).sort((a, b) => b.chargesAfterCancel.length - a.chargesAfterCancel.length),
    /** Han dejado de cobrarse sin que las marcaras como baja. */
    stopped: subs.filter((s) => s.overdue && !s.cancel),
    overlaps: overlappingSubscriptions(active),
    yearlyTotal: active.reduce((s, x) => s + x.yearlyCost, 0),
    monthlyTotal: Math.round(active.reduce((s, x) => s + x.yearlyCost, 0) / 12),
    /** Próximos cargos en los siguientes 30 días. */
    upcoming: active.filter((s) => s.nextDate.getTime() - now.getTime() <= 30 * 86400000).sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime()),
  };
}

// ── Comparador de precios ──

export async function priceComparison(now = new Date()) {
  return comparePrices(pricePoints(await loadExpenses()), now);
}

// ── Gastos compartidos ──

const COLORS = ["#0B8574", "#E07A5F", "#5B8DEF", "#8E6BD1", "#D9A21B", "#3AA3C2", "#C8443A"];

export async function people() {
  await me();
  return prisma.person.findMany({ orderBy: [{ isMe: "desc" }, { createdAt: "asc" }] });
}

export async function addPerson(name: string) {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!clean) throw new Error("Escribe un nombre.");
  const all = await people();
  if (all.some((p) => p.name.toLowerCase() === clean.toLowerCase())) throw new Error(`Ya tienes a ${clean}.`);
  return prisma.person.create({ data: { userId: await currentUserId(),  name: clean, color: COLORS[all.length % COLORS.length] } });
}

/** Borra una persona. No se puede si aparece en algún gasto compartido (quedarían cuentas sin cuadrar). */
export async function removePerson(id: string) {
  const p = await prisma.person.findUniqueOrThrow({ where: { id }, include: { _count: { select: { shares: true, paid: true } } } });
  if (p.isMe) throw new Error("No puedes borrarte a ti.");
  if (p._count.shares + p._count.paid > 0) throw new Error(`${p.name} aparece en gastos compartidos: quita primero esos repartos.`);
  await prisma.person.delete({ where: { id } });
}

/**
 * Reparte un gasto. `personIds` a partes iguales, o `amounts` con la parte de cada uno.
 * Sin personas, el gasto vuelve a ser solo tuyo.
 */
export async function shareExpense(invoiceId: string, paidById: string, split: { personIds: string[] } | { amounts: { personId: string; amount: number }[] }) {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
  const total = inv.totalAmount ?? 0;
  const shares = "personIds" in split ? splitEqually(total, split.personIds) : split.amounts.filter((a) => a.amount > 0);
  if ("personIds" in split && split.personIds.length === 0) return unshareExpense(invoiceId);
  const error = validateShares(total, shares);
  if (error) throw new Error(error);
  await prisma.$transaction([
    prisma.expenseShare.deleteMany({ where: { invoiceId } }),
    prisma.expenseShare.createMany({ data: shares.map((s) => ({ invoiceId, personId: s.personId, amount: s.amount })) }),
    prisma.invoice.update({ where: { id: invoiceId }, data: { paidById } }),
  ]);
}

export async function unshareExpense(invoiceId: string) {
  await prisma.$transaction([prisma.expenseShare.deleteMany({ where: { invoiceId } }), prisma.invoice.update({ where: { id: invoiceId }, data: { paidById: null } })]);
}

export async function sharedSummary() {
  const [list, ps] = await Promise.all([loadExpenses(), people()]);
  const yo = ps.find((p) => p.isMe)!;
  const shared = list.filter((e) => counts(e) && e.shares.length > 0);
  const bals = balances(
    shared.map((e) => ({ id: e.id, total: e.totalAmount ?? 0, paidBy: e.paidById ?? yo.id, shares: e.shares })),
    ps.map((p) => p.id),
  );
  return { people: ps, me: yo, shared, balances: bals, transfers: settle(bals) };
}
