import { normalizeText } from "./article";
import { detectSubscriptions, OVERLAP_GROUPS, overlappingSubscriptions } from "./subscriptions";
import { applyRate, formatCents } from "./validation";

/**
 * Asesor de ahorro para gastos personales. Analiza tickets, facturas y sus productos y devuelve
 * oportunidades de ahorro explicadas, con su importe y las pruebas en que se basan.
 *
 * Reglas, de más a menos segura:
 * 1. Cobro de más: los productos no suman el total, o el IVA no corresponde → reclamar.
 * 2. Subida de precio: un producto o suscripción cuesta más que antes en el mismo comercio.
 * 3. Más barato en otra tienda: el mismo producto (nombre y unidad) cuesta menos en otro comercio.
 * 4. Suscripciones repetidas: pagas dos servicios del mismo tipo (vídeo, música, gimnasio).
 * 5. Comparar tarifa: gastas bastante en luz, teléfono o seguros con un comercio (estimado).
 *
 * Es una función pura: no lee la base de datos.
 */

export const SAVINGS_RULES = {
  /** Lo comprado en los últimos 365 días se usa como previsión del próximo año. */
  windowDays: 365,
  /** Subida mínima para avisar (5 %). */
  minPriceIncrease: 0.05,
  /** Diferencia mínima con otra tienda para avisar (5 %). */
  minSupplierGap: 0.05,
  /** Gasto anual con una compañía de luz, teléfono o seguros a partir del cual merece la pena comparar (300 €). */
  tariffThreshold: 30000,
  /** Ahorro que se suele conseguir cambiando de tarifa (10 %). Es una estimación. */
  tariffSaving: 0.1,
  /** Categorías con tarifas que se pueden comparar. */
  tariffCategories: ["Hogar", "Telefonía e internet", "Seguros"],
  /** Cobros de más por debajo de esto (1 €) no se muestran. */
  minSaving: 100,
  /** Ahorros anuales por debajo de esto (5 €) no se muestran: serían ruido. */
  minYearlySaving: 500,
} as const;

export interface SavingsInvoice {
  id: string;
  number: string | null;
  issueDate: Date | null;
  status: string;
  supplierKey: string | null;
  supplierName: string | null;
  supplierId: string | null;
  baseAmount: number | null;
  vatRate: number | null;
  vatAmount: number | null;
  totalAmount: number | null;
  /** Suma de los productos (IVA incluido), o null si el documento no los desglosa. */
  linesTotal: number | null;
  category: string;
  /** Texto de los productos, para reconocer el tipo de suscripción. */
  text: string;
}

export interface SavingsLine {
  invoiceId: string;
  /** Identifica el producto en su comercio: comercio + referencia o nombre. */
  itemKey: string;
  itemName: string;
  articleId: string | null;
  unit: string;
  quantity: number;
  unitPrice: number | null;
}

export type OpportunityKind = "BILLING_ERROR" | "PRICE_INCREASE" | "CHEAPER_SUPPLIER" | "SUBSCRIPTION_OVERLAP" | "TARIFF_COMPARE";

export interface Opportunity {
  id: string;
  kind: OpportunityKind;
  title: string;
  detail: string;
  /** Céntimos. */
  amount: number;
  /** Ahorro de una vez (reclamar) o previsto para el próximo año. */
  recurrence: "once" | "year";
  /** alta: sale de los documentos · media: depende de ti (mismo producto, usas las dos) · estimada: depende de una oferta. */
  confidence: "alta" | "media" | "estimada";
  /** Para no sumar dos veces el mismo ahorro: de las que comparten clave solo cuenta la mayor. */
  overlapKey?: string;
  evidence: { label: string; value: string }[];
  links: { label: string; href: string }[];
  supplierName: string | null;
}

export interface SavingsReport {
  opportunities: Opportunity[];
  /** Ahorro previsto al año, sin contar dos veces lo que se solapa. */
  yearly: number;
  /** A reclamar una vez. */
  once: number;
  /** Ya ahorrado: cargos duplicados que se detectaron. */
  achieved: { duplicates: number; duplicateCount: number };
  analyzedInvoices: number;
  windowFrom: Date;
  windowTo: Date;
}

export const KIND_LABELS: Record<OpportunityKind, string> = {
  BILLING_ERROR: "Cobro de más",
  PRICE_INCREASE: "Subida de precio",
  CHEAPER_SUPPLIER: "Más barato en otra tienda",
  SUBSCRIPTION_OVERLAP: "Suscripciones repetidas",
  TARIFF_COMPARE: "Comparar tarifa",
};

const pct = (x: number) => `${(Math.round(x * 1000) / 10).toLocaleString("es-ES")} %`;
const qty = (n: number, unit: string) => `${n.toLocaleString("es-ES")} ${unit}`;
const date = (d: Date | null) => (d ? d.toISOString().slice(0, 10).split("-").reverse().join("/") : "sin fecha");

/** Gastos que cuentan: todos menos los duplicados. */
const counts = (i: SavingsInvoice) => i.status !== "DUPLICATE";

export function analyzeSavings(invoices: SavingsInvoice[], lines: SavingsLine[], now = new Date()): SavingsReport {
  const R = SAVINGS_RULES;
  const windowFrom = new Date(now.getTime() - R.windowDays * 86400000);
  const byId = new Map(invoices.map((i) => [i.id, i]));
  const inWindow = (i: SavingsInvoice) => counts(i) && !!i.issueDate && i.issueDate >= windowFrom && i.issueDate <= now;
  const opportunities: Opportunity[] = [];

  // 1. Cobro de más: productos frente a total, o base + IVA frente a total, o IVA mal calculado.
  for (const inv of invoices) {
    if (!counts(inv) || inv.totalAmount == null) continue;
    let correct: number | null = null;
    let detail = "";
    if (inv.linesTotal != null) {
      correct = inv.linesTotal;
      detail = `Los productos suman ${formatCents(inv.linesTotal)} y te cobraron ${formatCents(inv.totalAmount)}. Guarda el ticket y pide que te devuelvan la diferencia.`;
    } else if (inv.baseAmount != null && inv.vatRate != null) {
      correct = inv.baseAmount + applyRate(inv.baseAmount, inv.vatRate);
      detail = `El ${inv.vatRate / 100} % de IVA sobre ${formatCents(inv.baseAmount)} da un total de ${formatCents(correct)}. Pide una factura rectificativa.`;
    }
    if (correct == null) continue;
    const over = inv.totalAmount - correct;
    if (over < R.minSaving) continue;
    opportunities.push({
      id: `error-${inv.id}`,
      kind: "BILLING_ERROR",
      title: `${inv.supplierName ?? "Un comercio"} te cobró ${formatCents(over)} de más`,
      detail,
      amount: over,
      recurrence: "once",
      confidence: "alta",
      evidence: [
        { label: "Fecha", value: `${date(inv.issueDate)}${inv.number ? ` · ${inv.number}` : ""}` },
        { label: "Cobrado", value: formatCents(inv.totalAmount) },
        { label: "Correcto", value: formatCents(correct) },
      ],
      links: [{ label: "Ver gasto", href: `/gastos/${inv.id}` }],
      supplierName: inv.supplierName,
    });
  }

  // Compras de cada producto, por fecha.
  type Purchase = SavingsLine & { invoice: SavingsInvoice };
  const purchases: Purchase[] = lines
    .map((l) => ({ ...l, invoice: byId.get(l.invoiceId)! }))
    .filter((p) => p.invoice && counts(p.invoice) && p.unitPrice != null && p.invoice.issueDate)
    .sort((a, b) => a.invoice.issueDate!.getTime() - b.invoice.issueDate!.getTime());
  const byItem = new Map<string, Purchase[]>();
  for (const p of purchases) byItem.set(p.itemKey, [...(byItem.get(p.itemKey) ?? []), p]);
  const yearlyQty = (ps: Purchase[]) => ps.filter((p) => inWindow(p.invoice)).reduce((s, p) => s + p.quantity, 0);
  const itemHref = (p: Purchase) => (p.articleId ? `/productos/${p.articleId}` : `/gastos/${p.invoiceId}#productos`);

  // 2. Subidas de precio: último precio frente al más bajo pagado antes en el mismo comercio.
  for (const [key, ps] of byItem) {
    if (ps.length < 2) continue;
    const last = ps[ps.length - 1];
    const ref = ps.slice(0, -1).reduce((m, p) => (p.unitPrice! < m.unitPrice! ? p : m));
    const rise = last.unitPrice! - ref.unitPrice!;
    if (ref.unitPrice! <= 0 || rise / ref.unitPrice! < R.minPriceIncrease) continue;
    const q = yearlyQty(ps);
    const amount = Math.round(rise * q);
    if (amount < R.minYearlySaving) continue;
    const subscription = (R.tariffCategories as readonly string[]).includes(last.invoice.category) || last.invoice.category === "Suscripciones";
    opportunities.push({
      id: `subida-${key}`,
      kind: "PRICE_INCREASE",
      title: `«${last.itemName}» ha subido un ${pct(rise / ref.unitPrice!)} en ${last.invoice.supplierName}`,
      detail: subscription
        ? `Pagabas ${formatCents(ref.unitPrice!)} y ahora ${formatCents(last.unitPrice!)}. Pregunta si hay una tarifa más barata o compara con otras compañías.`
        : `Lo comprabas a ${formatCents(ref.unitPrice!)} y la última vez a ${formatCents(last.unitPrice!)}. Mira si otra tienda lo tiene mejor o prueba una marca más barata. Calculado con lo que compraste en el último año (${qty(q, last.unit)}).`,
      amount,
      recurrence: "year",
      confidence: "alta",
      overlapKey: key,
      evidence: [
        { label: "Antes", value: `${formatCents(ref.unitPrice!)} · ${date(ref.invoice.issueDate)}` },
        { label: "Ahora", value: `${formatCents(last.unitPrice!)} · ${date(last.invoice.issueDate)}` },
        { label: "Comprado al año", value: qty(q, last.unit) },
      ],
      links: [
        { label: "Ver producto", href: itemHref(last) },
        { label: "Último gasto", href: `/gastos/${last.invoiceId}` },
      ],
      supplierName: last.invoice.supplierName,
    });
  }

  // 3. Más barato en otra tienda: mismo nombre y unidad, último precio de cada comercio.
  const byProduct = new Map<string, Map<string, Purchase[]>>();
  for (const [key, ps] of byItem) {
    const product = `${normalizeText(ps[0].itemName)}|${ps[0].unit}`;
    const m = byProduct.get(product) ?? new Map<string, Purchase[]>();
    m.set(`${ps[0].invoice.supplierKey ?? ""}#${key}`, ps);
    byProduct.set(product, m);
  }
  for (const [product, bySupplier] of byProduct) {
    const offers = [...bySupplier.values()].map((ps) => ({ ps, last: ps[ps.length - 1] }));
    if (new Set(offers.map((o) => o.last.invoice.supplierKey)).size < 2) continue;
    const cheapest = offers.reduce((m, o) => (o.last.unitPrice! < m.last.unitPrice! ? o : m));
    for (const o of offers) {
      if (o === cheapest || o.last.invoice.supplierKey === cheapest.last.invoice.supplierKey) continue;
      const gap = o.last.unitPrice! - cheapest.last.unitPrice!;
      if (gap / o.last.unitPrice! < R.minSupplierGap) continue;
      const q = yearlyQty(o.ps);
      const amount = Math.round(gap * q);
      if (amount < R.minYearlySaving) continue;
      const there = cheapest.last.invoice.supplierName;
      opportunities.push({
        id: `barato-${product}-${o.last.itemKey}`,
        kind: "CHEAPER_SUPPLIER",
        title: `«${o.last.itemName}» es un ${pct(gap / o.last.unitPrice!)} más barato en ${there}`,
        detail: `En ${o.last.invoice.supplierName} lo pagas a ${formatCents(o.last.unitPrice!)} y en ${there} te costó ${formatCents(cheapest.last.unitPrice!)}. Si es el mismo producto, cómpralo allí.`,
        amount,
        recurrence: "year",
        confidence: "media",
        overlapKey: o.last.itemKey,
        evidence: [
          { label: o.last.invoice.supplierName ?? "Ahora", value: `${formatCents(o.last.unitPrice!)} / ${o.last.unit}` },
          { label: there ?? "Más barato", value: `${formatCents(cheapest.last.unitPrice!)} / ${cheapest.last.unit}` },
          { label: "Comprado al año", value: qty(q, o.last.unit) },
        ],
        links: [
          { label: "Comparar precios", href: `/productos?vista=comparar` },
          { label: "Ticket más barato", href: `/gastos/${cheapest.last.invoiceId}` },
        ],
        supplierName: o.last.invoice.supplierName,
      });
    }
  }

  // 4. Suscripciones repetidas: dos o más del mismo tipo activas a la vez.
  const subs = detectSubscriptions(
    invoices
      .filter((i) => counts(i) && i.issueDate && i.supplierKey && i.totalAmount != null)
      .map((i) => ({
        invoiceId: i.id,
        merchantKey: i.supplierKey!,
        merchantName: i.supplierName ?? i.supplierKey!,
        merchantId: i.supplierId,
        date: i.issueDate!,
        amount: i.totalAmount!,
        category: i.category,
        text: i.text,
      })),
    now,
  );
  for (const { group, subs: same } of overlappingSubscriptions(subs)) {
    const cheaper = same.reduce((a, b) => (b.yearlyCost < a.yearlyCost ? b : a));
    opportunities.push({
      id: `solape-${group.key}`,
      kind: "SUBSCRIPTION_OVERLAP",
      title: `Pagas ${same.length} ${group.label}: ${same.map((s) => s.merchantName).join(" y ")}`,
      detail: `Entre todas suman ${formatCents(same.reduce((s, x) => s + x.yearlyCost, 0))} al año. Si no usas las ${same.length}, quédate con una: dar de baja ${cheaper.merchantName} ahorra ${formatCents(cheaper.yearlyCost)} al año.`,
      amount: cheaper.yearlyCost,
      recurrence: "year",
      confidence: "media",
      evidence: same.map((s) => ({ label: s.merchantName, value: `${formatCents(s.lastAmount)} / ${s.frequency === "mensual" ? "mes" : s.frequency}` })),
      links: [{ label: "Ver suscripciones", href: "/suscripciones" }],
      supplierName: cheaper.merchantName,
    });
  }

  // 5. Comparar tarifa: luz, teléfono y seguros con bastante gasto en el último año.
  // El alquiler, la hipoteca o la comunidad también son de «Hogar», pero no son una tarifa que se pueda comparar.
  const NOT_A_TARIFF = /alquiler de (la )?(vivienda|habitaci[oó]n|piso|casa)|renta (del|de la) (vivienda|piso|casa)|hipoteca|comunidad de propietarios/i;
  const spend = new Map<string, { total: number; count: number; name: string | null; id: string | null; category: string }>();
  for (const inv of invoices) {
    if (!inWindow(inv) || !inv.supplierKey || inv.totalAmount == null || !(R.tariffCategories as readonly string[]).includes(inv.category) || NOT_A_TARIFF.test(inv.text ?? "")) continue;
    const s = spend.get(inv.supplierKey) ?? { total: 0, count: 0, name: inv.supplierName, id: inv.supplierId, category: inv.category };
    s.total += inv.totalAmount;
    s.count++;
    s.id ??= inv.supplierId;
    spend.set(inv.supplierKey, s);
  }
  for (const [key, s] of spend) {
    if (s.total < R.tariffThreshold) continue;
    const what = s.category === "Seguros" ? "tu seguro" : s.category === "Hogar" ? "tu tarifa de luz o gas" : "tu tarifa de móvil e internet";
    opportunities.push({
      id: `tarifa-${key}`,
      kind: "TARIFF_COMPARE",
      title: `Compara ${what} (${s.name})`,
      detail: `Has pagado ${formatCents(s.total)} en el último año en ${s.count} ${s.count === 1 ? "recibo" : "recibos"}. Pedir oferta a otras compañías suele rebajar la factura. Estimación con un ${pct(R.tariffSaving)} de ahorro.`,
      amount: Math.round(s.total * R.tariffSaving),
      recurrence: "year",
      confidence: "estimada",
      overlapKey: `tarifa-${key}`,
      evidence: [
        { label: "Gasto al año", value: formatCents(s.total) },
        { label: "Recibos", value: String(s.count) },
        { label: "Supuesto", value: `${pct(R.tariffSaving)} más barato` },
      ],
      links: s.id ? [{ label: "Ver comercio", href: `/comercios/${s.id}` }] : [],
      supplierName: s.name,
    });
  }

  opportunities.sort((a, b) => b.amount - a.amount);

  // Total anual sin duplicar: de las que comparten clave solo cuenta la mayor.
  const best = new Map<string, number>();
  let yearly = 0;
  for (const o of opportunities.filter((o) => o.recurrence === "year")) {
    if (!o.overlapKey) yearly += o.amount;
    else best.set(o.overlapKey, Math.max(best.get(o.overlapKey) ?? 0, o.amount));
  }
  for (const v of best.values()) yearly += v;

  const dups = invoices.filter((i) => i.status === "DUPLICATE");
  return {
    opportunities,
    yearly,
    once: opportunities.filter((o) => o.recurrence === "once").reduce((s, o) => s + o.amount, 0),
    achieved: { duplicates: dups.reduce((s, i) => s + (i.totalAmount ?? 0), 0), duplicateCount: dups.length },
    analyzedInvoices: invoices.filter(counts).length,
    windowFrom,
    windowTo: now,
  };
}

export { OVERLAP_GROUPS };
