/**
 * Amigos: Nuvora cruza precios entre amigos sin enseñar los tickets de nadie.
 * De cada compra solo viaja el producto, la unidad, el precio, la tienda y la fecha;
 * nunca el total, el resto del ticket ni quién lo compró. Funciones puras, con tests en friends.test.ts.
 */
import { articleNameFromLine, normalizeText, productKey } from "./article";
import type { PricePoint } from "./prices";

const DAY = 86400000;

/**
 * Solo se comparten compras de tienda. Nunca la salud, la educación ni los donativos, que son privados,
 * ni los recibos (luz, seguros, teléfono, suscripciones), que no son precios de tienda.
 */
export const SHARED_CATEGORIES = ["Supermercado", "Restaurantes", "Transporte", "Ocio", "Ropa", "Tecnología", "Otros"] as const;
const NOT_SHOP_UNITS = new Set(["mes", "kwh"]);

/** Cuánto vale un precio de un amigo: pasados estos días ya no se usa. */
export const FRIEND_PRICE_DAYS = 60;
/** Diferencia mínima para que merezca la pena avisar. */
export const MIN_DIFF = 0.05;

export const FRIEND_COLORS = ["#E07A5F", "#5B8DEF", "#8E6BD1", "#3AA3C2", "#D9A21B", "#0B8574"];

/** Un precio que ha visto un amigo (en la app nunca se enseña quién). */
export interface SharedPrice {
  friendId: string;
  name: string;
  unit: string;
  unitPrice: number;
  merchantKey: string;
  merchantName: string;
  seenAt: Date;
}

const shareable = (p: Pick<PricePoint, "unit" | "category">) => !NOT_SHOP_UNITS.has(normalizeText(p.unit)) && (SHARED_CATEGORIES as readonly string[]).includes(p.category ?? "Otros");

/**
 * Lo que tus amigos reciben de ti: el último precio de cada producto en cada tienda, del último año.
 * Sin tickets, sin totales y solo de tiendas (ni farmacia ni recibos).
 */
export function pricesIShare(points: PricePoint[], now: Date) {
  const from = now.getTime() - 365 * DAY;
  const last = new Map<string, PricePoint>();
  for (const p of points) {
    if (p.date.getTime() < from || p.date > now || !shareable(p)) continue;
    const k = `${productKey(p.name, p.unit)}|${p.merchantKey}`;
    const prev = last.get(k);
    if (!prev || p.date > prev.date) last.set(k, p);
  }
  return [...last.values()]
    .map((p) => ({ name: articleNameFromLine(p.name), unit: p.unit, unitPrice: p.unitPrice, merchantKey: p.merchantKey, merchantName: p.merchantName, seenAt: p.date }))
    .sort((a, b) => a.name.localeCompare(b.name, "es") || a.unitPrice - b.unitPrice);
}

export interface FriendOffer {
  merchantKey: string;
  merchantName: string;
  price: number;
  seenAt: Date;
  /** Cuántos amigos lo han visto a ese precio o menos (sin decir quiénes). */
  friends: number;
}

export interface FriendDeal {
  key: string;
  name: string;
  unit: string;
  /** Lo último que pagaste tú, y dónde. */
  myPrice: number;
  myMerchantKey: string;
  myMerchantName: string;
  myDate: Date;
  /** Lo que compraste en el último año. */
  yearlyQuantity: number;
  best: FriendOffer;
  /** Otras tiendas donde tus amigos lo vieron más barato que tú. */
  others: FriendOffer[];
  /** Diferencia con tu precio (0,1 = 10 % más barato). */
  diff: number;
  /** Lo que ahorrarías al año comprándolo allí. */
  yearlySaving: number;
  /** Es la misma tienda donde compras: estaba de oferta o ha bajado. */
  sameStore: boolean;
  /** Una tienda donde tú no has comprado nunca. */
  newStore: boolean;
}

/**
 * Productos que compras y que tus amigos han visto más baratos en los últimos días.
 * Compara por producto (mismo nombre y unidad), como el comparador de precios.
 */
export function friendDeals(mine: PricePoint[], shared: SharedPrice[], now: Date, opts: { days?: number; minDiff?: number } = {}): FriendDeal[] {
  const days = opts.days ?? FRIEND_PRICE_DAYS;
  const minDiff = opts.minDiff ?? MIN_DIFF;
  const yearAgo = now.getTime() - 365 * DAY;
  const myStores = new Set(mine.map((p) => p.merchantKey));

  const byProduct = new Map<string, PricePoint[]>();
  for (const p of mine) {
    if (p.date.getTime() < yearAgo || p.date > now || !shareable(p)) continue;
    const k = productKey(p.name, p.unit);
    byProduct.set(k, [...(byProduct.get(k) ?? []), p]);
  }
  const theirs = new Map<string, SharedPrice[]>();
  for (const s of shared) {
    if (s.seenAt > now || now.getTime() - s.seenAt.getTime() > days * DAY) continue;
    const k = productKey(s.name, s.unit);
    theirs.set(k, [...(theirs.get(k) ?? []), s]);
  }

  const out: FriendDeal[] = [];
  for (const [key, ps] of byProduct) {
    const seen = theirs.get(key);
    if (!seen) continue;
    const last = ps.reduce((a, b) => (b.date > a.date ? b : a));
    const yearlyQuantity = ps.reduce((s, p) => s + p.quantity, 0);
    // Por tienda: el precio más reciente que vio cada amigo, y el más bajo de esos.
    const byStore = new Map<string, SharedPrice[]>();
    for (const s of seen) byStore.set(s.merchantKey, [...(byStore.get(s.merchantKey) ?? []), s]);
    const offers: FriendOffer[] = [];
    for (const [merchantKey, ss] of byStore) {
      const latestByFriend = new Map<string, SharedPrice>();
      for (const s of ss) {
        const prev = latestByFriend.get(s.friendId);
        if (!prev || s.seenAt > prev.seenAt) latestByFriend.set(s.friendId, s);
      }
      const latest = [...latestByFriend.values()];
      const cheapest = latest.reduce((a, b) => (b.unitPrice < a.unitPrice ? b : a));
      if (cheapest.unitPrice > last.unitPrice * (1 - minDiff)) continue;
      offers.push({
        merchantKey,
        merchantName: cheapest.merchantName,
        price: cheapest.unitPrice,
        seenAt: latest.reduce((a, b) => (b.seenAt > a.seenAt ? b : a)).seenAt,
        friends: latest.filter((s) => s.unitPrice <= last.unitPrice * (1 - minDiff)).length,
      });
    }
    if (!offers.length) continue;
    offers.sort((a, b) => a.price - b.price || b.seenAt.getTime() - a.seenAt.getTime());
    const best = offers[0];
    out.push({
      key,
      name: articleNameFromLine(last.name),
      unit: last.unit,
      myPrice: last.unitPrice,
      myMerchantKey: last.merchantKey,
      myMerchantName: last.merchantName,
      myDate: last.date,
      yearlyQuantity,
      best,
      others: offers.slice(1),
      diff: (last.unitPrice - best.price) / last.unitPrice,
      yearlySaving: Math.round((last.unitPrice - best.price) * yearlyQuantity),
      sameStore: best.merchantKey === last.merchantKey,
      newStore: !myStores.has(best.merchantKey),
    });
  }
  return out.sort((a, b) => b.yearlySaving - a.yearlySaving || b.diff - a.diff);
}

/** Tu código de amigo, estable y fácil de dictar (sin 0/O ni 1/I). */
export function friendCode(seed: string): string {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let h = 2166136261;
  let out = "";
  for (let i = 0; i < 8; i++) {
    for (const c of `${seed}:${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    out += A[h % A.length];
  }
  return `NUV-${out.slice(0, 4)}-${out.slice(4)}`;
}

export function normalizeFriendCode(code: string): string | null {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = c.startsWith("NUV") ? c.slice(3) : c;
  return /^[A-Z0-9]{8}$/.test(body) ? `NUV-${body.slice(0, 4)}-${body.slice(4)}` : null;
}

/** Tiendas ficticias que solo conocen tus amigos de ejemplo. */
export const DEMO_FRIEND_STORES = [
  { key: "n:mercahuerta las fuentes", name: "MercaHuerta Las Fuentes" },
  { key: "n:gasolinera ebro norte", name: "Gasolinera Ebro Norte" },
];

/**
 * Solo para la demo (no hay servidor entre usuarios): los precios que «vería» un amigo nuevo.
 * Toma lo que tú compras y lo pone, con variaciones fijas según su nombre, en tus tiendas y en las de ejemplo.
 */
export function demoFriendPrices(friendName: string, mine: PricePoint[], now: Date): Omit<SharedPrice, "friendId">[] {
  let h = 0;
  for (const c of friendName) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return (h >>> 8) / 16777216;
  };
  const shared = pricesIShare(mine, now);
  const out: Omit<SharedPrice, "friendId">[] = [];
  for (const p of shared) {
    if (rnd() < 0.45) continue;
    const store = rnd() < 0.5 ? { key: p.merchantKey, name: p.merchantName } : DEMO_FRIEND_STORES[Math.floor(rnd() * DEMO_FRIEND_STORES.length)];
    // La gasolinera de ejemplo solo vende gasolina, y la gasolina solo se vende allí o donde ya la compras.
    const isFuel = normalizeText(p.unit) === "l" && /gasolina|diesel|gasoleo/i.test(p.name);
    if (isFuel !== (store.key === DEMO_FRIEND_STORES[1].key) && store.key !== p.merchantKey) continue;
    const factor = 0.82 + rnd() * 0.3; // entre un 18 % más barato y un 12 % más caro
    out.push({ name: p.name, unit: p.unit, unitPrice: Math.max(1, Math.round(p.unitPrice * factor)), merchantKey: store.key, merchantName: store.name, seenAt: new Date(now.getTime() - Math.floor(rnd() * 40) * DAY) });
  }
  return out;
}
