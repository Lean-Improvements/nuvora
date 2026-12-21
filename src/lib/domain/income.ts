/**
 * Ingresos: lo que entra, lo que te queda hasta el próximo cobro y cuánto ahorras de lo que ganas.
 * Funciones puras (sin base de datos), con tests en income.test.ts.
 */
import { normalizeText } from "./article";

const DAY = 86400000;

export const INCOME_KINDS = ["NOMINA", "EXTRA", "AUTONOMO", "ALQUILER", "DEVOLUCION", "VENTA", "OTRO"] as const;
export type IncomeKind = (typeof INCOME_KINDS)[number];
export const INCOME_KIND_LABELS: Record<IncomeKind, string> = {
  NOMINA: "Nómina",
  EXTRA: "Paga extra",
  AUTONOMO: "Trabajo por tu cuenta",
  ALQUILER: "Alquiler que cobras",
  DEVOLUCION: "Devolución",
  VENTA: "Venta de segunda mano",
  OTRO: "Otro ingreso",
};
export const INCOME_KIND_COLORS: Record<IncomeKind, string> = {
  NOMINA: "#0B8574",
  EXTRA: "#D9A21B",
  AUTONOMO: "#5B8DEF",
  ALQUILER: "#8E6BD1",
  DEVOLUCION: "#3AA3C2",
  VENTA: "#E07A5F",
  OTRO: "#7D8E8A",
};

export interface IncomeEntry {
  id?: string;
  date: Date;
  amount: number;
  kind: string;
  source: string;
  recurring?: boolean;
  gross?: number | null;
  withheld?: number | null;
}

/** Gasto mínimo para el balance: fecha y tu parte. */
export interface SpendEntry {
  date: Date;
  amount: number;
}

const monthKey = (d: Date) => d.toISOString().slice(0, 7);
const addMonths = (d: Date, n: number) => {
  const r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  // Mismo día, o el último del mes si no existe (31 → 30, 28…).
  const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), Math.min(d.getUTCDate(), last)));
};

export interface MonthFlow {
  month: string; // AAAA-MM
  income: number;
  spent: number;
  /** Lo que te queda: ingresos − gastos (negativo si gastas más). */
  saved: number;
  /** Parte de lo ingresado que ahorras (0,2 = 20 %), o null sin ingresos. */
  rate: number | null;
}

/** Ingresos, gastos y ahorro de los últimos `months` meses (el actual incluido), del más antiguo al más reciente. */
export function monthlyFlow(incomes: IncomeEntry[], spends: SpendEntry[], now: Date, months = 12): MonthFlow[] {
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) keys.push(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))));
  return keys.map((month) => {
    const income = incomes.filter((x) => monthKey(x.date) === month && x.date <= now).reduce((s, x) => s + x.amount, 0);
    const spent = spends.filter((x) => monthKey(x.date) === month && x.date <= now).reduce((s, x) => s + x.amount, 0);
    return { month, income, spent, saved: income - spent, rate: income > 0 ? (income - spent) / income : null };
  });
}

/** Tasa de ahorro de un periodo: lo que no gastas de lo que ingresas. */
export function savingsRate(flows: MonthFlow[]): number | null {
  const income = flows.reduce((s, f) => s + f.income, 0);
  const spent = flows.reduce((s, f) => s + f.spent, 0);
  return income > 0 ? (income - spent) / income : null;
}

/** Ingreso que se repite: la misma fuente y el mismo tipo, marcado como periódico. */
export interface RecurringIncome {
  key: string;
  source: string;
  kind: string;
  lastDate: Date;
  lastAmount: number;
  nextDate: Date;
  /** Ya debería haber llegado (más de 3 días de retraso). */
  late: boolean;
}

const sourceKey = (x: Pick<IncomeEntry, "source" | "kind">) => `${x.kind}|${normalizeText(x.source)}`;

/** Ingresos periódicos y cuándo esperar el siguiente (un mes después del último). */
export function recurringIncomes(incomes: IncomeEntry[], now: Date): RecurringIncome[] {
  const groups = new Map<string, IncomeEntry[]>();
  for (const x of incomes) if (x.recurring && x.date <= now) groups.set(sourceKey(x), [...(groups.get(sourceKey(x)) ?? []), x]);
  return [...groups.entries()]
    .map(([key, xs]) => {
      const last = xs.reduce((a, b) => (b.date > a.date ? b : a));
      const nextDate = addMonths(last.date, 1);
      return { key, source: last.source, kind: last.kind, lastDate: last.date, lastAmount: last.amount, nextDate, late: now.getTime() - nextDate.getTime() > 3 * DAY };
    })
    .sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime());
}

export interface PaydayStatus {
  /** Fecha del último cobro de nómina (o del primer día del mes si no hay nóminas). */
  since: Date;
  /** Cuándo llega la siguiente nómina (estimado). */
  nextPayday: Date;
  income: number;
  spent: number;
  /** Lo que te queda hasta el próximo cobro. */
  left: number;
  daysLeft: number;
  /** Lo que puedes gastar al día para llegar (0 si ya no te queda). */
  perDay: number;
  /** Si sigues gastando al ritmo de este periodo, lo que te sobraría (o faltaría) al llegar la nómina. */
  projected: number;
  /** Hay nóminas: se cuenta de cobro a cobro. Si no, por mes natural. */
  payday: boolean;
}

/**
 * «Cuánto te queda»: de la última nómina hasta la siguiente, que es como se vive el mes.
 * Sin nóminas, cuenta el mes natural.
 */
export function untilPayday(incomes: IncomeEntry[], spends: SpendEntry[], now: Date): PaydayStatus {
  const salaries = incomes.filter((x) => x.kind === "NOMINA" && x.date <= now).sort((a, b) => b.date.getTime() - a.date.getTime());
  const payday = salaries.length > 0;
  const since = payday ? salaries[0].date : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextPayday = payday ? addMonths(since, 1) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const inPeriod = (d: Date) => d >= since && d <= now;
  const income = incomes.filter((x) => inPeriod(x.date)).reduce((s, x) => s + x.amount, 0);
  const spent = spends.filter((x) => inPeriod(x.date)).reduce((s, x) => s + x.amount, 0);
  const left = income - spent;
  const daysLeft = Math.max(1, Math.ceil((nextPayday.getTime() - now.getTime()) / DAY));
  const daysGone = Math.max(1, Math.ceil((now.getTime() - since.getTime()) / DAY));
  const projected = Math.round(income - spent - (spent / daysGone) * daysLeft);
  return { since, nextPayday, income, spent, left, daysLeft, perDay: Math.max(0, Math.floor(left / daysLeft)), projected, payday };
}

/** Ingresos de un año por tipo, con el bruto y la retención de las nóminas (para la renta). */
export function yearIncome(incomes: IncomeEntry[], year: number) {
  const xs = incomes.filter((x) => x.date.getUTCFullYear() === year);
  const byKind = new Map<string, number>();
  for (const x of xs) byKind.set(x.kind, (byKind.get(x.kind) ?? 0) + x.amount);
  const work = xs.filter((x) => x.kind === "NOMINA" || x.kind === "EXTRA");
  return {
    net: xs.reduce((s, x) => s + x.amount, 0),
    byKind: [...byKind.entries()].map(([kind, amount]) => ({ kind, amount })).sort((a, b) => b.amount - a.amount),
    /** Bruto de las nóminas que lo tienen apuntado. */
    gross: work.reduce((s, x) => s + (x.gross ?? 0), 0),
    withheld: work.reduce((s, x) => s + (x.withheld ?? 0), 0),
    /** Nóminas sin bruto apuntado: el bruto del año está incompleto. */
    missingGross: work.filter((x) => x.gross == null).length,
  };
}

/** Ingreso medio al mes en los últimos meses completos (sin contar el actual). */
export function averageMonthlyIncome(incomes: IncomeEntry[], now: Date, months = 3): number {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months, 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return Math.round(incomes.filter((x) => x.date >= from && x.date < to).reduce((s, x) => s + x.amount, 0) / months);
}
