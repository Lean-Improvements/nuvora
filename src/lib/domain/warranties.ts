/**
 * Garantías y devoluciones: qué compras merecen seguimiento y hasta cuándo puedes devolverlas
 * o reclamar la garantía. Función pura.
 *
 * - Garantía legal: 3 años para productos nuevos comprados en España desde 2022.
 * - Devolución: no es obligatoria por ley en tienda física; la mayoría de comercios dan 30 días.
 *   Se usa 30 días por defecto y se puede cambiar en cada producto.
 */

export const LEGAL_WARRANTY_YEARS = 3;
export const DEFAULT_RETURN_DAYS = 30;
/** Avisar cuando quedan estos días para devolver. */
export const RETURN_SOON_DAYS = 7;
/** Avisar cuando quedan estos días de garantía. */
export const WARRANTY_SOON_DAYS = 60;
/** Por debajo de este importe (15 €) no se hace seguimiento. */
export const MIN_TRACKED_AMOUNT = 1500;

export type WarrantyKind = "electrónica" | "electrodoméstico" | "ropa" | "hogar" | "deporte" | "otro";
export const WARRANTY_KINDS: WarrantyKind[] = ["electrónica", "electrodoméstico", "ropa", "hogar", "deporte", "otro"];

const RULES: { kind: WarrantyKind; re: RegExp; warranty: boolean; returns: boolean }[] = [
  {
    kind: "electrónica",
    re: /auricular|televisor|smart ?tv|port[aá]til|ordenador|m[oó]vil|smartphone|tablet|consola|altavoz|monitor|impresora|c[aá]mara|smartwatch|reloj inteligente|teclado|rat[oó]n inal/i,
    warranty: true,
    returns: true,
  },
  {
    kind: "electrodoméstico",
    re: /cafetera|aspiradora|lavadora|lavavajillas|frigor[ií]fico|nevera|microondas|horno|batidora|secador|plancha|freidora|robot de cocina|tostadora|hervidor/i,
    warranty: true,
    returns: true,
  },
  { kind: "hogar", re: /sof[aá]|colch[oó]n|silla|mesa|estanter[ií]a|l[aá]mpara|armario|alfombra/i, warranty: true, returns: true },
  { kind: "deporte", re: /bicicleta|patinete|cinta de correr|raqueta|zapatillas de running/i, warranty: true, returns: true },
  {
    kind: "ropa",
    re: /camiseta|camisa|pantal[oó]n|vaqueros|jersey|chaqueta|abrigo|vestido|falda|zapatos|zapatillas|botas|sudadera|cazadora/i,
    warranty: false,
    returns: true,
  },
];

export interface WarrantyDraft {
  lineId: string | null;
  productName: string;
  kind: WarrantyKind;
  amount: number;
  purchaseDate: Date;
  returnUntil: Date | null;
  warrantyUntil: Date | null;
}

const DAY = 86400000;
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const addYears = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()));
/** Días que faltan hasta `to` (0 si es hoy, negativo si ya pasó). */
export const daysUntil = (to: Date, now: Date) => Math.ceil((to.getTime() - now.getTime()) / DAY);

/** Plazos de un producto según su tipo. */
export function deadlinesFor(kind: WarrantyKind, purchaseDate: Date): { returnUntil: Date | null; warrantyUntil: Date | null } {
  const rule = RULES.find((r) => r.kind === kind);
  return {
    returnUntil: !rule || rule.returns ? addDays(purchaseDate, DEFAULT_RETURN_DAYS) : null,
    warrantyUntil: !rule || rule.warranty ? addYears(purchaseDate, LEGAL_WARRANTY_YEARS) : null,
  };
}

/** Productos de un ticket que merece la pena seguir: aparatos, muebles, ropa… de 15 € o más. */
export function suggestWarranties(input: { date: Date | null; lines: { id?: string | null; description: string; amount: number }[] }): WarrantyDraft[] {
  if (!input.date) return [];
  const out: WarrantyDraft[] = [];
  for (const l of input.lines) {
    if (l.amount < MIN_TRACKED_AMOUNT) continue;
    const rule = RULES.find((r) => r.re.test(l.description));
    if (!rule) continue;
    out.push({
      lineId: l.id ?? null,
      productName: l.description.replace(/\s*\([\d.,]+\s*[^)\d]*\)\s*$/, "").trim(),
      kind: rule.kind,
      amount: l.amount,
      purchaseDate: input.date,
      ...deadlinesFor(rule.kind, input.date),
    });
  }
  return out;
}

export type ReturnState = "abierta" | "pronto" | "cerrada";
export type WarrantyState = "vigente" | "pronto" | "caducada";

export interface WarrantyStatus {
  returnDaysLeft: number | null;
  returnState: ReturnState | null;
  warrantyDaysLeft: number | null;
  warrantyState: WarrantyState | null;
  /** Hay que hacer algo pronto (devolver o reclamar antes de que caduque). */
  urgent: boolean;
  /** Todavía hay algún plazo abierto. */
  active: boolean;
}

export function warrantyStatus(w: { returnUntil: Date | null; warrantyUntil: Date | null; status?: string }, now = new Date()): WarrantyStatus {
  const closed = w.status && w.status !== "ACTIVE";
  const returnDaysLeft = w.returnUntil ? daysUntil(w.returnUntil, now) : null;
  const warrantyDaysLeft = w.warrantyUntil ? daysUntil(w.warrantyUntil, now) : null;
  const returnState: ReturnState | null = returnDaysLeft == null ? null : returnDaysLeft < 0 ? "cerrada" : returnDaysLeft <= RETURN_SOON_DAYS ? "pronto" : "abierta";
  const warrantyState: WarrantyState | null = warrantyDaysLeft == null ? null : warrantyDaysLeft < 0 ? "caducada" : warrantyDaysLeft <= WARRANTY_SOON_DAYS ? "pronto" : "vigente";
  const active = !closed && (returnState === "abierta" || returnState === "pronto" || warrantyState === "vigente" || warrantyState === "pronto");
  return { returnDaysLeft, returnState, warrantyDaysLeft, warrantyState, urgent: !closed && (returnState === "pronto" || warrantyState === "pronto"), active };
}
