/**
 * Lista de la compra: lo que compras cada mes y dónde te sale más barato todo junto o
 * repartido entre tiendas. Funciones puras (también se usan en el navegador).
 */
import { articleNameFromLine, productKey } from "./article";
import type { PricePoint } from "./prices";

const DAY = 86400000;

export interface ShopOffer {
  merchantKey: string;
  merchantName: string;
  price: number;
  date: string; // ISO, para poder pasarlo al navegador
}

export interface BasketItem {
  key: string;
  name: string;
  unit: string;
  /** Cantidad que sueles comprar al mes. */
  monthlyQty: number;
  offers: ShopOffer[];
}

/**
 * Tu cesta habitual: productos que has comprado en al menos 3 de los últimos 6 meses, con
 * el último precio de cada tienda donde los has comprado.
 */
export function usualBasket(points: PricePoint[], now = new Date(), months = 6, minMonths = 3): BasketItem[] {
  const from = new Date(now.getTime() - months * 30.4 * DAY);
  const byKey = new Map<string, PricePoint[]>();
  for (const p of points) {
    if (p.date > now) continue;
    const k = productKey(p.name, p.unit);
    byKey.set(k, [...(byKey.get(k) ?? []), p]);
  }
  const out: BasketItem[] = [];
  for (const [key, ps] of byKey) {
    const recent = ps.filter((p) => p.date >= from);
    const distinctMonths = new Set(recent.map((p) => p.date.toISOString().slice(0, 7)));
    if (distinctMonths.size < minMonths) continue;
    const qty = recent.reduce((s, p) => s + p.quantity, 0) / months;
    const unit = ps[0].unit;
    const monthlyQty = unit === "ud" || unit === "pack" ? Math.max(1, Math.round(qty)) : Math.max(0.1, Math.round(qty * 10) / 10);
    const last = new Map<string, PricePoint>();
    for (const p of ps) if (p.date >= new Date(now.getTime() - 180 * DAY)) {
      const cur = last.get(p.merchantKey);
      if (!cur || p.date > cur.date) last.set(p.merchantKey, p);
    }
    const offers = [...last.values()]
      .map((p) => ({ merchantKey: p.merchantKey, merchantName: p.merchantName, price: p.unitPrice, date: p.date.toISOString() }))
      .sort((a, b) => a.price - b.price);
    if (offers.length === 0) continue;
    out.push({ key, name: articleNameFromLine(ps[ps.length - 1].name), unit, monthlyQty, offers });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export interface ShopTotal {
  merchantKey: string;
  merchantName: string;
  total: number;
  /** Productos de la lista que no has comprado nunca en esta tienda. */
  missing: string[];
}

export interface ShoppingPlan {
  /** Toda la lista en una tienda, de más barata a más cara (las que tienen todo, primero). */
  shops: ShopTotal[];
  /** La tienda más barata que tiene todo, si alguna lo tiene. */
  best: ShopTotal | null;
  /** Cada producto en su tienda más barata. */
  split: { total: number; byShop: { merchantKey: string; merchantName: string; total: number; items: { key: string; name: string; qty: number; price: number }[] }[] };
  /** Diferencia entre la tienda completa más cara y repartir la compra. */
  maxSaving: number;
}

export function planShopping(items: { key: string; name: string; qty: number; offers: ShopOffer[] }[]): ShoppingPlan {
  const chosen = items.filter((i) => i.qty > 0 && i.offers.length > 0);
  const merchants = new Map<string, string>();
  for (const i of chosen) for (const o of i.offers) merchants.set(o.merchantKey, o.merchantName);

  const shops: ShopTotal[] = [...merchants].map(([merchantKey, merchantName]) => {
    let total = 0;
    const missing: string[] = [];
    for (const i of chosen) {
      const o = i.offers.find((x) => x.merchantKey === merchantKey);
      if (o) total += Math.round(o.price * i.qty);
      else missing.push(i.name);
    }
    return { merchantKey, merchantName, total, missing };
  });
  shops.sort((a, b) => a.missing.length - b.missing.length || a.total - b.total);
  const complete = shops.filter((s) => s.missing.length === 0);

  const byShop = new Map<string, ShoppingPlan["split"]["byShop"][number]>();
  for (const i of chosen) {
    const o = i.offers.reduce((a, b) => (b.price < a.price ? b : a));
    const shop = byShop.get(o.merchantKey) ?? { merchantKey: o.merchantKey, merchantName: o.merchantName, total: 0, items: [] };
    shop.items.push({ key: i.key, name: i.name, qty: i.qty, price: o.price });
    shop.total += Math.round(o.price * i.qty);
    byShop.set(o.merchantKey, shop);
  }
  const split = { total: [...byShop.values()].reduce((s, x) => s + x.total, 0), byShop: [...byShop.values()].sort((a, b) => b.total - a.total) };
  const worst = complete.length ? complete[complete.length - 1].total : split.total;
  return { shops, best: complete[0] ?? null, split, maxSaving: Math.max(0, worst - split.total) };
}
