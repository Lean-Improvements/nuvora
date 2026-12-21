/**
 * Metas de ahorro y cuentas de pago. Funciones puras.
 */

export const GOAL_ICONS = ["viaje", "casa", "coche", "colchon", "regalo", "meta"] as const;
export type GoalIcon = (typeof GOAL_ICONS)[number];
export const GOAL_ICON_LABELS: Record<GoalIcon, string> = {
  viaje: "Viaje",
  casa: "Casa",
  coche: "Coche",
  colchon: "Colchón de emergencia",
  regalo: "Regalo",
  meta: "Otra meta",
};

export type GoalState = "conseguida" | "en-camino" | "retrasada" | "sin-fecha";

export interface GoalProgress {
  saved: number;
  remaining: number;
  ratio: number;
  /** Meses hasta la fecha límite (redondeado hacia arriba). */
  monthsLeft: number | null;
  /** Lo que tendrías que apartar cada mes para llegar a tiempo. */
  monthlyNeeded: number | null;
  /** Lo que has apartado de media al mes en los últimos 3 meses. */
  pace: number;
  /** Cuándo llegarías al ritmo actual. */
  projectedDate: Date | null;
  state: GoalState;
}

const DAY = 86400000;
const MONTH = 30.4 * DAY;

export function goalProgress(goal: { target: number; deadline: Date | null }, contributions: { amount: number; date: Date }[], now = new Date()): GoalProgress {
  const saved = contributions.reduce((s, c) => s + c.amount, 0);
  const remaining = Math.max(0, goal.target - saved);
  const ratio = goal.target > 0 ? Math.min(1, saved / goal.target) : 0;
  const recent = contributions.filter((c) => c.date.getTime() >= now.getTime() - 3 * MONTH && c.date <= now).reduce((s, c) => s + c.amount, 0);
  const pace = Math.round(recent / 3);
  const projectedDate = remaining === 0 ? now : pace > 0 ? new Date(now.getTime() + (remaining / pace) * MONTH) : null;
  const monthsLeft = goal.deadline ? Math.max(0, Math.ceil((goal.deadline.getTime() - now.getTime()) / MONTH)) : null;
  const monthlyNeeded = monthsLeft == null ? null : monthsLeft === 0 ? remaining : Math.ceil(remaining / monthsLeft);
  const state: GoalState =
    remaining === 0 ? "conseguida" : !goal.deadline ? "sin-fecha" : projectedDate && projectedDate <= goal.deadline ? "en-camino" : "retrasada";
  return { saved, remaining, ratio, monthsLeft, monthlyNeeded, pace, projectedDate, state };
}

/** Ahorro conseguido que todavía no has movido a ninguna meta. */
export function unallocatedSavings(achievedTotal: number, contributions: { amount: number; source: string }[]): number {
  return Math.max(0, achievedTotal - contributions.filter((c) => c.source === "ahorro").reduce((s, c) => s + c.amount, 0));
}

export const ACCOUNT_KINDS = ["TARJETA", "CREDITO", "CUENTA", "EFECTIVO"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];
export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  TARJETA: "Tarjeta de débito",
  CREDITO: "Tarjeta de crédito",
  CUENTA: "Cuenta bancaria",
  EFECTIVO: "Efectivo",
};

/**
 * Cuenta que se asigna a un gasto según cómo se pagó: los recibos domiciliados, a la cuenta;
 * el efectivo, a efectivo; la tarjeta y Bizum, a la tarjeta principal.
 */
export function accountForPayment(paymentMethod: string | null | undefined, accounts: { id: string; kind: string; isDefault: boolean }[]): string | null {
  const first = (kind: string) => accounts.find((a) => a.kind === kind)?.id ?? null;
  switch (paymentMethod) {
    case "Domiciliación":
    case "Transferencia":
      return first("CUENTA");
    case "Efectivo":
      return first("EFECTIVO");
    case "Tarjeta":
    case "Bizum":
    case null:
    case undefined:
      return accounts.find((a) => a.isDefault)?.id ?? first("TARJETA") ?? first("CREDITO");
    default:
      return accounts.find((a) => a.isDefault)?.id ?? null;
  }
}
