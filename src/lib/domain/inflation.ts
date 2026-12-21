/**
 * Tu inflación: cuánto ha subido lo que tú compras, no la media del país. Y la «reduflación»:
 * el mismo precio por un envase más pequeño. Funciones puras.
 */
import { articleNameFromLine, normalizeText, productKey } from "./article";
import type { PricePoint } from "./prices";

/**
 * Inflación general con la que se compara. Es una referencia orientativa fija, no un dato
 * oficial en tiempo real: cámbiala aquí si quieres comparar con otra cifra.
 */
export const REFERENCE_INFLATION = 0.03;

const DAY = 86400000;

export interface InflationItem {
  key: string;
  name: string;
  unit: string;
  merchantName: string;
  firstPrice: number;
  firstDate: Date;
  lastPrice: number;
  lastDate: Date;
  change: number;
  /** Gasto en el último año: pesa más lo que más compras. */
  spend: number;
}

export interface InflationReport {
  /** Subida media ponderada por lo que gastas (0,12 = 12 %), o null si no hay datos. */
  rate: number | null;
  items: InflationItem[];
  /** Índice mensual (100 = primer mes) de tu cesta, para dibujarlo. */
  months: { month: string; index: number }[];
  from: Date;
  to: Date;
}

const monthKey = (d: Date) => d.toISOString().slice(0, 7);

/** Precio de cada producto en la misma tienda a lo largo del último año. */
export function personalInflation(points: PricePoint[], now = new Date()): InflationReport {
  const from = new Date(now.getTime() - 365 * DAY);
  const groups = new Map<string, PricePoint[]>();
  for (const p of points) {
    if (p.date < from || p.date > now) continue;
    const k = `${p.merchantKey}|${productKey(p.name, p.unit)}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const items: InflationItem[] = [];
  const series: { first: number; weight: number; points: PricePoint[] }[] = [];
  for (const [key, ps] of groups) {
    const sorted = [...ps].sort((a, b) => a.date.getTime() - b.date.getTime());
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    // Hace falta al menos tres meses entre la primera y la última compra.
    if (sorted.length < 2 || last.date.getTime() - first.date.getTime() < 90 * DAY || first.unitPrice <= 0) continue;
    const spend = sorted.reduce((s, p) => s + p.unitPrice * p.quantity, 0);
    items.push({
      key,
      name: articleNameFromLine(first.name),
      unit: first.unit,
      merchantName: last.merchantName,
      firstPrice: first.unitPrice,
      firstDate: first.date,
      lastPrice: last.unitPrice,
      lastDate: last.date,
      change: last.unitPrice / first.unitPrice - 1,
      spend,
    });
    series.push({ first: first.unitPrice, weight: spend, points: sorted });
  }
  const totalWeight = items.reduce((s, i) => s + i.spend, 0);
  const rate = totalWeight > 0 ? items.reduce((s, i) => s + i.change * i.spend, 0) / totalWeight : null;

  // Índice mes a mes: precio vigente de cada producto al final de cada mes frente al primero.
  const months: { month: string; index: number }[] = [];
  if (totalWeight > 0) {
    for (let k = 11; k >= 0; k--) {
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k + 1, 0, 23, 59, 59));
      let acc = 0;
      for (const s of series) {
        const known = s.points.filter((p) => p.date <= end);
        const price = known.length ? known[known.length - 1].unitPrice : s.first;
        acc += (price / s.first) * s.weight;
      }
      months.push({ month: monthKey(end), index: Math.round((acc / totalWeight) * 1000) / 10 });
    }
  }
  items.sort((a, b) => b.change * b.spend - a.change * a.spend);
  return { rate, items, months, from, to: now };
}

/** Tamaño del envase escrito en el nombre: «Café molido 250 g» → 250 g. */
const SIZE = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|uds?|rollos|lavados|c[aá]psulas)(?![\p{L}])/iu;

export function packSize(name: string): { size: number; unit: string; base: string } | null {
  const m = name.match(SIZE);
  if (!m) return null;
  let size = Number(m[1].replace(",", "."));
  let unit = normalizeText(m[2]).replace(/s$/, "");
  if (unit === "kg") [size, unit] = [size * 1000, "g"];
  if (unit === "l") [size, unit] = [size * 1000, "ml"];
  if (unit === "cl") [size, unit] = [size * 10, "ml"];
  return { size, unit, base: normalizeText(name.replace(SIZE, " ")) };
}

export interface Shrink {
  merchantName: string;
  oldName: string;
  newName: string;
  oldSize: number;
  newSize: number;
  sizeUnit: string;
  oldPrice: number;
  newPrice: number;
  /** Subida real del precio por gramo, mililitro o unidad (0,11 = 11 %). */
  effectiveRise: number;
  date: Date;
  invoiceId: string;
}

/**
 * Reduflación: en la misma tienda, el mismo producto pasa a un envase más pequeño y el precio
 * no baja en proporción. El nombre cambia («500 g» → «450 g»), así que no lo ve la comparación
 * de precios normal.
 */
export function detectShrinkflation(points: PricePoint[]): Shrink[] {
  const groups = new Map<string, (PricePoint & { pack: NonNullable<ReturnType<typeof packSize>> })[]>();
  for (const p of points) {
    const pack = packSize(articleNameFromLine(p.name));
    if (!pack) continue;
    const k = `${p.merchantKey}|${pack.base}|${pack.unit}`;
    groups.set(k, [...(groups.get(k) ?? []), { ...p, pack }]);
  }
  const out: Shrink[] = [];
  for (const ps of groups.values()) {
    const sorted = ps.sort((a, b) => a.date.getTime() - b.date.getTime());
    for (let i = 1; i < sorted.length; i++) {
      const before = sorted[i - 1];
      const after = sorted[i];
      if (after.pack.size >= before.pack.size) continue;
      const rise = after.unitPrice / after.pack.size / (before.unitPrice / before.pack.size) - 1;
      if (rise < 0.03) continue;
      out.push({
        merchantName: after.merchantName,
        oldName: articleNameFromLine(before.name),
        newName: articleNameFromLine(after.name),
        oldSize: before.pack.size,
        newSize: after.pack.size,
        sizeUnit: after.pack.unit,
        oldPrice: before.unitPrice,
        newPrice: after.unitPrice,
        effectiveRise: rise,
        date: after.date,
        invoiceId: after.invoiceId,
      });
    }
  }
  return out.sort((a, b) => b.effectiveRise - a.effectiveRise);
}
