import { normalizeText } from "./article";
import { DOC_TYPES, INVOICE_STATUSES, type DocType, type InvoiceStatus } from "./types";

/**
 * Filtros del listado de gastos. Viven en la URL (?q=…&estado=…) para poder guardar o
 * compartir una búsqueda. Son funciones puras: se prueban sin base de datos.
 */

export const SORTS = {
  fecha_desc: "Más recientes",
  fecha_asc: "Más antiguos",
  total_desc: "Importe: mayor primero",
  total_asc: "Importe: menor primero",
  comercio: "Comercio (A–Z)",
} as const;
export type Sort = keyof typeof SORTS;

export const ISSUE_FILTERS = {
  errores: "Con errores",
  avisos: "Con avisos",
  sin: "Sin incidencias",
} as const;
export type IssueFilter = keyof typeof ISSUE_FILTERS;

export const SHARED_FILTERS = { si: "Compartidos", no: "Solo míos" } as const;
export type SharedFilter = keyof typeof SHARED_FILTERS;

export const PAGE_SIZE = 25;

export interface InvoiceFilters {
  q: string;
  estados: InvoiceStatus[];
  categoria: string | null;
  comercio: string | null; // clave del comercio
  tipo: DocType | null;
  pago: string | null;
  /** Id de la cuenta, o "ninguna" para los que no tienen. */
  cuenta: string | null;
  compartido: SharedFilter | null;
  desde: string | null; // AAAA-MM-DD
  hasta: string | null;
  min: number | null; // céntimos
  max: number | null;
  incidencias: IssueFilter | null;
  orden: Sort;
  pagina: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(",")).filter(Boolean);
const isDate = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null);
const euros = (s: string | null) => {
  if (!s) return null;
  const n = Number(s.replace(/\s|€/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};
const oneOf = <K extends string>(v: string | null, keys: readonly K[] | Record<K, unknown>): K | null => {
  const list = Array.isArray(keys) ? keys : Object.keys(keys);
  return v && list.includes(v) ? (v as K) : null;
};

export function parseFilters(sp: SearchParams): InvoiceFilters {
  const pagina = Number(one(sp.pagina) ?? 1);
  return {
    q: one(sp.q) ?? "",
    estados: many(sp.estado).filter((e): e is InvoiceStatus => INVOICE_STATUSES.includes(e as InvoiceStatus)),
    categoria: one(sp.categoria),
    comercio: one(sp.comercio),
    tipo: oneOf(one(sp.tipo), DOC_TYPES),
    pago: one(sp.pago),
    cuenta: one(sp.cuenta),
    compartido: oneOf(one(sp.compartido), SHARED_FILTERS),
    desde: isDate(one(sp.desde)),
    hasta: isDate(one(sp.hasta)),
    min: euros(one(sp.min)),
    max: euros(one(sp.max)),
    incidencias: oneOf(one(sp.incidencias), ISSUE_FILTERS),
    orden: oneOf(one(sp.orden), SORTS) ?? "fecha_desc",
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
  };
}

/** Lo contrario de parseFilters: la query de la URL (sin los valores por defecto). */
export function toQuery(f: Partial<InvoiceFilters>): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const e of f.estados ?? []) p.append("estado", e);
  if (f.categoria) p.set("categoria", f.categoria);
  if (f.comercio) p.set("comercio", f.comercio);
  if (f.tipo) p.set("tipo", f.tipo);
  if (f.pago) p.set("pago", f.pago);
  if (f.cuenta) p.set("cuenta", f.cuenta);
  if (f.compartido) p.set("compartido", f.compartido);
  if (f.desde) p.set("desde", f.desde);
  if (f.hasta) p.set("hasta", f.hasta);
  if (f.min != null) p.set("min", String(f.min / 100).replace(".", ","));
  if (f.max != null) p.set("max", String(f.max / 100).replace(".", ","));
  if (f.incidencias) p.set("incidencias", f.incidencias);
  if (f.orden && f.orden !== "fecha_desc") p.set("orden", f.orden);
  if (f.pagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Cuántos filtros hay activos (sin contar orden ni página). */
export function activeCount(f: InvoiceFilters): number {
  return [f.q, f.estados.length, f.categoria, f.comercio, f.tipo, f.pago, f.cuenta, f.compartido, f.desde, f.hasta, f.min != null, f.max != null, f.incidencias].filter(Boolean).length;
}

/** Datos mínimos de un gasto para filtrarlo. */
export interface FilterableInvoice {
  supplierName: string | null;
  supplierKey: string | null;
  supplierTaxId: string | null;
  invoiceNumber: string | null;
  fileName: string;
  issueDate: Date | null;
  totalAmount: number | null;
  category: string;
  status: string;
  docType: string;
  paymentMethod: string | null;
  accountId?: string | null;
  shared: boolean;
  errorCount: number;
  warningCount: number;
}

export function matches(inv: FilterableInvoice, f: InvoiceFilters): boolean {
  if (f.q) {
    const hay = normalizeText([inv.supplierName, inv.supplierTaxId, inv.invoiceNumber, inv.fileName, inv.category].filter(Boolean).join(" "));
    // Todas las palabras deben aparecer, en cualquier orden.
    if (!normalizeText(f.q).split(" ").every((w) => hay.includes(w))) return false;
  }
  if (f.estados.length && !f.estados.includes(inv.status as InvoiceStatus)) return false;
  if (f.categoria && inv.category !== f.categoria) return false;
  if (f.comercio && inv.supplierKey !== f.comercio) return false;
  if (f.tipo && inv.docType !== f.tipo) return false;
  if (f.pago && inv.paymentMethod !== f.pago) return false;
  if (f.cuenta && (f.cuenta === "ninguna" ? !!inv.accountId : inv.accountId !== f.cuenta)) return false;
  if (f.compartido === "si" && !inv.shared) return false;
  if (f.compartido === "no" && inv.shared) return false;
  const day = inv.issueDate ? inv.issueDate.toISOString().slice(0, 10) : null;
  if (f.desde && (!day || day < f.desde)) return false;
  if (f.hasta && (!day || day > f.hasta)) return false;
  if (f.min != null && (inv.totalAmount == null || inv.totalAmount < f.min)) return false;
  if (f.max != null && (inv.totalAmount == null || inv.totalAmount > f.max)) return false;
  if (f.incidencias === "errores" && inv.errorCount === 0) return false;
  if (f.incidencias === "avisos" && inv.warningCount === 0) return false;
  if (f.incidencias === "sin" && inv.errorCount + inv.warningCount > 0) return false;
  return true;
}

export function sortInvoices<T extends FilterableInvoice>(list: T[], sort: Sort): T[] {
  const time = (i: T) => i.issueDate?.getTime() ?? 0;
  const total = (i: T) => i.totalAmount ?? 0;
  const byName = (a: T, b: T) => (a.supplierName ?? "").localeCompare(b.supplierName ?? "", "es", { sensitivity: "base" });
  const cmp: Record<Sort, (a: T, b: T) => number> = {
    fecha_desc: (a, b) => time(b) - time(a),
    fecha_asc: (a, b) => time(a) - time(b),
    total_desc: (a, b) => total(b) - total(a),
    total_asc: (a, b) => total(a) - total(b),
    comercio: (a, b) => byName(a, b) || time(b) - time(a),
  };
  return [...list].sort(cmp[sort]);
}

/** Filtra, ordena y pagina. `all` es el resultado sin paginar (para totales y exportación). */
export function applyFilters<T extends FilterableInvoice>(list: T[], f: InvoiceFilters, pageSize = PAGE_SIZE) {
  const all = sortInvoices(list.filter((i) => matches(i, f)), f.orden);
  const pages = Math.max(1, Math.ceil(all.length / pageSize));
  const page = Math.min(f.pagina, pages);
  return { all, page, pages, items: all.slice((page - 1) * pageSize, page * pageSize) };
}
