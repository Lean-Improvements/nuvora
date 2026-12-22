/**
 * Ingresos: carga, altas y el balance (lo que entra frente a lo que gastas).
 * La lógica está en src/lib/domain/income.ts.
 */
import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { counts, loadExpenses, me, myAmount } from "./expenses";
import { averageMonthlyIncome, INCOME_KINDS, monthlyFlow, recurringIncomes, savingsRate, untilPayday, yearIncome, type IncomeKind } from "./domain/income";

export async function incomeList() {
  return prisma.income.findMany({ orderBy: { date: "desc" }, include: { account: { select: { id: true, name: true, last4: true, color: true } } } });
}

/** Tu parte de cada gasto con fecha (lo que sale de tu bolsillo). */
export async function spendEntries() {
  const [list, yo] = await Promise.all([loadExpenses(), me()]);
  return list.filter((e) => counts(e) && e.issueDate).map((e) => ({ date: e.issueDate!, amount: myAmount(e, yo.id) }));
}

/** Todo lo necesario para Inicio, Ingresos, Metas y Presupuesto. */
export async function cashflow(now = new Date()) {
  const [incomes, spends] = await Promise.all([incomeList(), spendEntries()]);
  const months = monthlyFlow(incomes, spends, now, 12);
  const complete = months.slice(0, -1);
  const last3 = complete.slice(-3);
  return {
    incomes,
    months,
    payday: untilPayday(incomes, spends, now),
    recurring: recurringIncomes(incomes, now),
    year: yearIncome(incomes, now.getUTCFullYear()),
    averageIncome: averageMonthlyIncome(incomes, now, 3),
    /** Lo que te sobra de media al mes en los tres últimos meses completos. */
    averageLeft: Math.round(last3.reduce((s, m) => s + m.saved, 0) / Math.max(1, last3.length)),
    rate3: savingsRate(last3),
    rate12: savingsRate(complete),
    hasIncome: incomes.length > 0,
  };
}

export interface IncomeInput {
  date: Date;
  amount: number;
  kind: string;
  source: string;
  gross: number | null;
  withheld: number | null;
  recurring: boolean;
  accountId: string | null;
  notes: string | null;
}

function check(input: IncomeInput) {
  if (!input.source.trim()) throw new Error("¿De quién es el ingreso? (la empresa, el inquilino, Hacienda…)");
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error("Escribe el importe que te ha entrado.");
  if (!INCOME_KINDS.includes(input.kind as IncomeKind)) throw new Error("Elige el tipo de ingreso.");
  if (Number.isNaN(input.date.getTime())) throw new Error("Pon la fecha del ingreso.");
  if (input.gross != null && input.gross < input.amount) throw new Error("El bruto no puede ser menor que lo que te ha entrado.");
}

export async function saveIncome(id: string | null, input: IncomeInput) {
  check(input);
  const data = { ...input, source: input.source.trim() };
  return id ? prisma.income.update({ where: { id }, data }) : prisma.income.create({ data: { ...data, userId: await currentUserId() } });
}

export async function deleteIncome(id: string) {
  await prisma.income.delete({ where: { id } });
}

/** «Ya lo he cobrado»: apunta el ingreso periódico esperado, igual que el último, con fecha de hoy. */
export async function receiveExpected(key: string, now = new Date()) {
  const r = recurringIncomes(await incomeList(), now).find((x) => x.key === key);
  if (!r) throw new Error("No encuentro ese ingreso periódico.");
  const last = await prisma.income.findFirstOrThrow({ where: { source: r.source, kind: r.kind, recurring: true }, orderBy: { date: "desc" } });
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return prisma.income.create({
    data: { userId: await currentUserId(),  date: today, amount: last.amount, gross: last.gross, withheld: last.withheld, kind: last.kind, source: last.source, recurring: true, accountId: last.accountId },
  });
}

/** Cuenta en la que suele entrar el dinero: la bancaria, si hay. */
export async function defaultIncomeAccount(): Promise<string | null> {
  const acc = await prisma.account.findFirst({ where: { kind: "CUENTA" }, orderBy: { createdAt: "asc" } });
  return acc?.id ?? null;
}
