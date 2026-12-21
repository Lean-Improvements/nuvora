/**
 * Presupuesto mensual por categoría: cuánto llevas gastado este mes, a qué ritmo, cuánto
 * acabarás gastando si sigues así y cómo vas frente a tu límite. Función pura.
 */

export interface BudgetExpense {
  date: Date;
  category: string;
  /** Lo que te toca pagar a ti (si el gasto es compartido, tu parte). */
  amount: number;
}

export type BudgetState = "sin-limite" | "bien" | "cerca" | "pasado";

export interface BudgetLine {
  category: string;
  limit: number | null;
  spent: number;
  /** Proyección a fin de mes al ritmo actual. */
  projected: number;
  /** Media de los tres meses anteriores, para tener referencia. */
  previousAverage: number;
  /** Porcentaje gastado del límite (0,85 = 85 %). */
  ratio: number | null;
  state: BudgetState;
  count: number;
}

export interface BudgetReport {
  month: string; // AAAA-MM
  lines: BudgetLine[];
  totalLimit: number;
  totalSpent: number;
  totalProjected: number;
  daysElapsed: number;
  daysInMonth: number;
}

/** A partir de este porcentaje se avisa de que te acercas al límite. */
export const WARN_RATIO = 0.8;

const monthOf = (d: Date) => d.toISOString().slice(0, 7);

export function budgetReport(expenses: BudgetExpense[], limits: Record<string, number>, now = new Date(), categories: readonly string[] = []): BudgetReport {
  const month = monthOf(now);
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const daysElapsed = now.getUTCDate();
  const previousMonths = [1, 2, 3].map((k) => monthOf(new Date(Date.UTC(y, m - 1 - k, 15))));

  const cats = new Set<string>([...categories, ...Object.keys(limits)]);
  for (const e of expenses) if (monthOf(e.date) === month) cats.add(e.category);

  const lines: BudgetLine[] = [...cats].map((category) => {
    const mine = expenses.filter((e) => e.category === category);
    const thisMonth = mine.filter((e) => monthOf(e.date) === month);
    const spent = thisMonth.reduce((s, e) => s + e.amount, 0);
    const previousAverage = Math.round(previousMonths.reduce((s, pm) => s + mine.filter((e) => monthOf(e.date) === pm).reduce((a, e) => a + e.amount, 0), 0) / 3);
    const projected = daysElapsed > 0 ? Math.round((spent / daysElapsed) * daysInMonth) : spent;
    const limit = limits[category] ?? null;
    const ratio = limit ? spent / limit : null;
    const state: BudgetState = limit == null ? "sin-limite" : spent > limit ? "pasado" : ratio! >= WARN_RATIO ? "cerca" : "bien";
    return { category, limit, spent, projected, previousAverage, ratio, state, count: thisMonth.length };
  });

  const order: Record<BudgetState, number> = { pasado: 0, cerca: 1, bien: 2, "sin-limite": 3 };
  lines.sort((a, b) => order[a.state] - order[b.state] || (b.ratio ?? 0) - (a.ratio ?? 0) || b.spent - a.spent);

  const withLimit = lines.filter((l) => l.limit != null);
  return {
    month,
    lines,
    totalLimit: withLimit.reduce((s, l) => s + l.limit!, 0),
    totalSpent: lines.reduce((s, l) => s + l.spent, 0),
    totalProjected: lines.reduce((s, l) => s + l.projected, 0),
    daysElapsed,
    daysInMonth,
  };
}
