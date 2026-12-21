import { articleNameFromLine, productKey } from "./article";

/**
 * Comparador de precios: el mismo producto (mismo nombre y unidad) comprado en comercios
 * distintos, con el último precio de cada uno y dónde sale más barato. Función pura.
 */

export interface PricePoint {
  name: string;
  unit: string;
  unitPrice: number; // céntimos, IVA incluido
  quantity: number;
  date: Date;
  merchantKey: string;
  merchantName: string;
  articleId: string | null;
  invoiceId: string;
  /** Categoría del gasto (para no compartir, por ejemplo, lo de la farmacia). */
  category?: string;
}

export interface Offer {
  merchantKey: string;
  merchantName: string;
  lastPrice: number;
  lastDate: Date;
  articleId: string | null;
  invoiceId: string;
  /** Cuánto has comprado aquí en el último año. */
  yearlyQuantity: number;
}

export interface ProductComparison {
  key: string;
  name: string;
  unit: string;
  offers: Offer[]; // de más barato a más caro
  cheapest: Offer;
  /** Diferencia entre la oferta más cara y la más barata (0,15 = 15 %). */
  spread: number;
  /** Lo que habrías ahorrado comprando todo en el más barato, en el último año. */
  yearlySaving: number;
}

export function comparePrices(points: PricePoint[], now = new Date()): ProductComparison[] {
  const from = now.getTime() - 365 * 86400000;
  const byProduct = new Map<string, PricePoint[]>();
  for (const p of points) {
    const k = productKey(p.name, p.unit);
    byProduct.set(k, [...(byProduct.get(k) ?? []), p]);
  }
  const out: ProductComparison[] = [];
  for (const [key, ps] of byProduct) {
    const byMerchant = new Map<string, PricePoint[]>();
    for (const p of ps) byMerchant.set(p.merchantKey, [...(byMerchant.get(p.merchantKey) ?? []), p]);
    if (byMerchant.size < 2) continue;
    const offers: Offer[] = [...byMerchant.values()].map((mps) => {
      const last = mps.reduce((a, b) => (b.date > a.date ? b : a));
      return {
        merchantKey: last.merchantKey,
        merchantName: last.merchantName,
        lastPrice: last.unitPrice,
        lastDate: last.date,
        articleId: last.articleId,
        invoiceId: last.invoiceId,
        yearlyQuantity: mps.filter((p) => p.date.getTime() >= from).reduce((s, p) => s + p.quantity, 0),
      };
    });
    offers.sort((a, b) => a.lastPrice - b.lastPrice);
    const cheapest = offers[0];
    const dearest = offers[offers.length - 1];
    const yearlySaving = Math.round(offers.slice(1).reduce((s, o) => s + (o.lastPrice - cheapest.lastPrice) * o.yearlyQuantity, 0));
    out.push({
      key,
      name: articleNameFromLine(ps[0].name),
      unit: ps[0].unit,
      offers,
      cheapest,
      spread: dearest.lastPrice > 0 ? (dearest.lastPrice - cheapest.lastPrice) / dearest.lastPrice : 0,
      yearlySaving,
    });
  }
  return out.sort((a, b) => b.yearlySaving - a.yearlySaving || b.spread - a.spread);
}

/** Una compra hecha donde salía más barato que en otra tienda donde también compras. */
export interface SmartBuy {
  name: string;
  unit: string;
  merchantName: string;
  otherMerchantName: string;
  quantity: number;
  /** Céntimos ahorrados frente al precio de la otra tienda en ese momento. */
  saved: number;
  date: Date;
  invoiceId: string;
}

/**
 * Lo que ahorraste en el último año comprando en la tienda más barata: para cada compra, la
 * diferencia con el último precio que pagaste por lo mismo en otra tienda (de los 4 meses
 * anteriores). Solo cuenta si la otra era más cara.
 */
export function smartBuys(points: PricePoint[], now = new Date()): SmartBuy[] {
  const from = now.getTime() - 365 * 86400000;
  const window = 120 * 86400000;
  const byProduct = new Map<string, PricePoint[]>();
  for (const p of points) {
    const k = productKey(p.name, p.unit);
    byProduct.set(k, [...(byProduct.get(k) ?? []), p]);
  }
  const out: SmartBuy[] = [];
  for (const ps of byProduct.values()) {
    if (new Set(ps.map((p) => p.merchantKey)).size < 2) continue;
    const sorted = [...ps].sort((a, b) => a.date.getTime() - b.date.getTime());
    for (const p of sorted) {
      if (p.date.getTime() < from || p.date > now) continue;
      // Precio más caro de otra tienda, el último de cada una antes de esta compra.
      let other: PricePoint | null = null;
      const seen = new Set<string>();
      for (let i = sorted.length - 1; i >= 0; i--) {
        const q = sorted[i];
        if (q.merchantKey === p.merchantKey || q.date > p.date || p.date.getTime() - q.date.getTime() > window || seen.has(q.merchantKey)) continue;
        seen.add(q.merchantKey);
        if (!other || q.unitPrice > other.unitPrice) other = q;
      }
      if (!other || other.unitPrice <= p.unitPrice) continue;
      out.push({
        name: articleNameFromLine(p.name),
        unit: p.unit,
        merchantName: p.merchantName,
        otherMerchantName: other.merchantName,
        quantity: p.quantity,
        saved: (other.unitPrice - p.unitPrice) * p.quantity,
        date: p.date,
        invoiceId: p.invoiceId,
      });
    }
  }
  return out;
}
