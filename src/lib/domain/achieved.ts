/**
 * Ahorro conseguido: el dinero que Nuvora ya te ha ahorrado de verdad, no el que podrías
 * ahorrar. Es lo que justifica pagar por la app. Función pura.
 */
import type { SmartBuy } from "./prices";

export type AchievedKind = "DUPLICADO" | "RECLAMACION" | "BAJA" | "COMPRA_LISTA";

export const ACHIEVED_LABELS: Record<AchievedKind, string> = {
  DUPLICADO: "Cargos repetidos parados",
  RECLAMACION: "Reclamaciones ganadas",
  BAJA: "Suscripciones dadas de baja",
  COMPRA_LISTA: "Comprar donde sale más barato",
};

export interface AchievedItem {
  kind: AchievedKind;
  title: string;
  detail: string;
  amount: number;
  date: Date;
  href: string;
}

export interface AchievedInput {
  duplicates: { id: string; merchantName: string; amount: number; date: Date }[];
  claims: { id: string; merchantName: string; recovered: number; resolvedAt: Date }[];
  cancellations: { merchantKey: string; merchantName: string; monthlyAmount: number; cancelledAt: Date; chargedAfter: number }[];
  smartBuys: SmartBuy[];
}

export interface AchievedReport {
  total: number;
  byKind: Record<AchievedKind, number>;
  items: AchievedItem[];
}

const DAY = 86400000;
/** Meses enteros desde una fecha (30,4 días). */
export const monthsSince = (d: Date, now: Date) => Math.max(0, Math.floor((now.getTime() - d.getTime()) / (30.4 * DAY)));

export function achievedSavings(input: AchievedInput, now = new Date()): AchievedReport {
  const items: AchievedItem[] = [];

  for (const d of input.duplicates) {
    items.push({ kind: "DUPLICADO", title: `Cargo repetido de ${d.merchantName}`, detail: "Detectado al subirlo dos veces.", amount: d.amount, date: d.date, href: `/gastos/${d.id}` });
  }
  for (const c of input.claims) {
    if (c.recovered <= 0) continue;
    items.push({ kind: "RECLAMACION", title: `${c.merchantName} te devolvió el dinero`, detail: "Reclamación ganada.", amount: c.recovered, date: c.resolvedAt, href: `/reclamaciones/${c.id}` });
  }
  for (const c of input.cancellations) {
    const months = monthsSince(c.cancelledAt, now);
    const amount = months * c.monthlyAmount - c.chargedAfter;
    if (amount <= 0) continue;
    items.push({
      kind: "BAJA",
      title: `Baja de ${c.merchantName}`,
      detail: `${months} ${months === 1 ? "mes" : "meses"} sin pagar ${(c.monthlyAmount / 100).toFixed(2).replace(".", ",")} €${c.chargedAfter > 0 ? ", descontado lo que te cobraron tras la baja" : ""}.`,
      amount,
      date: c.cancelledAt,
      href: "/suscripciones",
    });
  }
  // Compras en la tienda más barata, agrupadas por producto y tienda.
  const groups = new Map<string, SmartBuy[]>();
  for (const b of input.smartBuys) {
    const k = `${b.merchantName}|${b.name}`;
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  for (const bs of groups.values()) {
    const amount = Math.round(bs.reduce((s, b) => s + b.saved, 0));
    if (amount <= 0) continue;
    const last = bs.reduce((a, b) => (b.date > a.date ? b : a));
    items.push({
      kind: "COMPRA_LISTA",
      title: `${last.name} en ${last.merchantName}`,
      detail: `${bs.length} ${bs.length === 1 ? "compra" : "compras"} más baratas que en ${last.otherMerchantName}.`,
      amount,
      date: last.date,
      href: "/precios",
    });
  }

  items.sort((a, b) => b.amount - a.amount);
  const byKind = { DUPLICADO: 0, RECLAMACION: 0, BAJA: 0, COMPRA_LISTA: 0 } as Record<AchievedKind, number>;
  for (const i of items) byKind[i.kind] += i.amount;
  return { total: items.reduce((s, i) => s + i.amount, 0), byKind, items };
}
