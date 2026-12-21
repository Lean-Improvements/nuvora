/**
 * Maqueta de los documentos de prueba, independiente del formato: una lista de primitivas
 * (texto, línea, rectángulo) en coordenadas de arriba abajo, en puntos. samplePdf.ts la
 * dibuja como PDF y sampleImage.ts como SVG → PNG/JPG/WebP/TIFF, así todos los formatos
 * de un mismo documento son idénticos.
 *
 * - Ticket: papel térmico estrecho (80 mm), letra de máquina, IVA incluido.
 * - Factura: A4 de una compañía de suministros o servicios, con titular, desglose de IVA y cargo en cuenta.
 */
import { createHash } from "node:crypto";
import type { ExtractedInvoice } from "../src/lib/domain/types";
import { HOLDER } from "../src/lib/extraction/mockParties";

export type Prim =
  | { t: "text"; x: number; y: number; size: number; s: string; bold?: boolean; align?: "start" | "middle" | "end"; mono?: boolean; muted?: boolean; color?: string }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; dashed?: boolean }
  | { t: "rect"; x: number; y: number; w: number; h: number; fill: string };

export interface Layout {
  width: number;
  height: number;
  prims: Prim[];
  /** Ticket (papel estrecho) o factura (A4). */
  kind: "ticket" | "factura";
}

const money = (c: number | null | undefined) => (c == null ? "" : `${(c / 100).toFixed(2).replace(".", ",")}`);
const eur = (c: number | null | undefined) => (c == null ? "" : `${money(c)} €`);
const date = (d: Date | null) => (d ? d.toISOString().slice(0, 10).split("-").reverse().join("/") : "");
const qty = (q: number) => (Number.isInteger(q) ? String(q) : q.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 3 }));

export function layoutFor(inv: ExtractedInvoice, accent = "#0B8574"): Layout {
  return inv.docType === "FACTURA" ? facturaLayout(inv, accent) : ticketLayout(inv);
}

/** Ticket de caja: 80 mm de ancho, monoespaciado, centrado. */
function ticketLayout(inv: ExtractedInvoice): Layout {
  const W = 230;
  const L = 14;
  const R = W - 14;
  const C = W / 2;
  const p: Prim[] = [];
  let y = 28;
  const text = (x: number, s: string, o: Partial<Extract<Prim, { t: "text" }>> = {}) => p.push({ t: "text", x, y, size: 7.5, s, mono: true, ...o });
  const rule = () => {
    p.push({ t: "line", x1: L, y1: y, x2: R, y2: y, dashed: true });
    y += 12;
  };
  const d = inv.supplierDetails;
  const h = createHash("sha256").update(`${inv.invoiceNumber ?? ""}${inv.supplierName}`).digest();
  const time = `${String(9 + (h[0] % 12)).padStart(2, "0")}:${String(h[1] % 60).padStart(2, "0")}`;

  text(C, (inv.supplierName ?? "").toUpperCase(), { bold: true, size: 10, align: "middle" });
  y += 13;
  if (d?.address) {
    text(C, d.address, { align: "middle", size: 6.8 });
    y += 9;
    text(C, [d.postalCode, d.city].filter(Boolean).join(" "), { align: "middle", size: 6.8 });
    y += 9;
  }
  const idLine = [inv.supplierTaxId ? `NIF ${inv.supplierTaxId}` : null, d?.phone ? `Tel. ${d.phone}` : null].filter(Boolean).join(" · ");
  if (idLine) {
    text(C, idLine, { align: "middle", size: 6.8 });
    y += 9;
  }
  y += 4;
  rule();
  text(L, `${inv.vatRate != null ? "FRA. SIMPLIF." : "TICKET"} ${inv.invoiceNumber ?? ""}`.trim(), { size: 7 });
  text(R, `${date(inv.issueDate)} ${time}`, { align: "end", size: 7 });
  y += 10;
  rule();

  for (const l of inv.lines) {
    if (l.quantity === 1 && l.unit === "ud") {
      text(L, l.description.slice(0, 30));
      text(R, money(l.amount), { align: "end" });
      y += 11;
    } else {
      text(L, l.description.slice(0, 34));
      y += 10;
      text(L + 10, `${qty(l.quantity)} ${l.unit === "ud" ? "x" : `${l.unit} x`} ${money(l.unitPrice)}${l.unit === "ud" ? "" : ` €/${l.unit}`}`, { muted: true, size: 7 });
      text(R, money(l.amount), { align: "end" });
      y += 11;
    }
  }
  y += 2;
  rule();
  text(L, "TOTAL", { bold: true, size: 10 });
  text(R, eur(inv.totalAmount), { bold: true, size: 10, align: "end" });
  y += 13;
  text(L, (inv.paymentMethod ?? "Tarjeta").toUpperCase(), { size: 7 });
  text(R, eur(inv.totalAmount), { align: "end", size: 7 });
  y += 10;
  if (inv.vatRate != null && inv.baseAmount != null) {
    text(L, `Base ${money(inv.baseAmount)}  IVA ${inv.vatRate / 100} % ${money(inv.vatAmount)}`, { size: 6.8, muted: true });
  } else {
    text(L, "IVA incluido", { size: 6.8, muted: true });
  }
  y += 10;
  rule();
  text(C, "Gracias por su visita", { align: "middle", size: 7 });
  y += 10;
  text(C, "Documento de prueba generado para Nuvora", { align: "middle", size: 6, muted: true });
  y += 22;
  return { width: W, height: y, prims: p, kind: "ticket" };
}

/** Factura A4 de una compañía (luz, agua, móvil, seguros, suscripciones). */
function facturaLayout(inv: ExtractedInvoice, accent: string): Layout {
  const W = 595;
  const H = 842;
  const p: Prim[] = [];
  const text = (x: number, y: number, s: string, o: Partial<Extract<Prim, { t: "text" }>> = {}) => p.push({ t: "text", x, y, size: 9, s, ...o });
  const d = inv.supplierDetails;
  const join = (...xs: (string | null | undefined)[]) => xs.filter(Boolean).join(" · ");
  const h = createHash("sha256").update(HOLDER.name).digest();

  p.push({ t: "rect", x: 0, y: 0, w: W, h: 8, fill: accent });
  p.push({ t: "rect", x: 50, y: 44, w: 34, h: 34, fill: accent });
  text(96, 58, inv.supplierName ?? "", { size: 14, bold: true });
  text(96, 72, join(inv.supplierTaxId ? `CIF ${inv.supplierTaxId}` : null, d?.address, [d?.postalCode, d?.city].filter(Boolean).join(" ")), { size: 7.5, muted: true });
  text(96, 83, join(d?.email, d?.phone ? `Tel. ${d.phone}` : null), { size: 7.5, muted: true });

  text(50, 140, "FACTURA", { size: 24, bold: true });
  text(545, 124, `N.º ${inv.invoiceNumber ?? ""}`, { align: "end", size: 10 });
  text(545, 139, `Fecha ${date(inv.issueDate)}`, { align: "end", size: 10 });

  p.push({ t: "rect", x: 50, y: 160, w: 495, h: 52, fill: "#F1F5F4" });
  text(62, 176, "TITULAR", { size: 6.5, bold: true, muted: true });
  text(62, 190, HOLDER.name, { size: 10, bold: true });
  text(62, 203, HOLDER.address, { size: 7.5, muted: true });
  text(330, 176, "FORMA DE PAGO", { size: 6.5, bold: true, muted: true });
  text(330, 190, inv.paymentMethod === "Domiciliación" ? "Domiciliación bancaria" : (inv.paymentMethod ?? "Tarjeta"), { size: 10, bold: true });
  if (inv.paymentMethod === "Domiciliación") text(330, 203, `Cargo en ES** **** **** **** ${String(h.readUInt16BE(0) % 9000 + 1000)}`, { size: 7.5, muted: true });

  let y = 240;
  p.push({ t: "line", x1: 50, y1: y, x2: 545, y2: y });
  y += 14;
  text(50, y, "CONCEPTO", { size: 6.5, bold: true, muted: true });
  text(380, y, "CANTIDAD", { size: 6.5, bold: true, muted: true, align: "end" });
  text(465, y, "PRECIO", { size: 6.5, bold: true, muted: true, align: "end" });
  text(545, y, "IMPORTE", { size: 6.5, bold: true, muted: true, align: "end" });
  y += 20;
  for (const l of inv.lines) {
    text(50, y, l.description);
    text(380, y, `${qty(l.quantity)} ${l.unit}`, { align: "end" });
    text(465, y, eur(l.unitPrice), { align: "end" });
    text(545, y, eur(l.amount), { align: "end" });
    y += 18;
  }
  p.push({ t: "line", x1: 50, y1: y - 6, x2: 545, y2: y - 6 });
  y += 18;
  const rows: [string, number | null][] = [
    ["Base imponible", inv.baseAmount],
    [inv.vatRate === 0 ? "IVA (exento)" : `IVA ${(inv.vatRate ?? 0) / 100} %`, inv.vatAmount],
  ];
  for (const [label, v] of rows) {
    text(340, y, label, { size: 10 });
    text(545, y, eur(v), { size: 10, align: "end" });
    y += 17;
  }
  p.push({ t: "rect", x: 330, y: y - 4, w: 222, h: 30, fill: "#F1F5F4" });
  text(340, y + 15, "TOTAL", { size: 13, bold: true });
  text(545, y + 15, eur(inv.totalAmount), { size: 13, bold: true, align: "end" });

  text(50, 770, "Los precios incluyen los impuestos indicados. Conserve esta factura.", { size: 7.5, muted: true });
  text(50, 784, "Documento de prueba generado para Nuvora. No es una factura real.", { size: 7.5, muted: true });
  return { width: W, height: H, prims: p, kind: "factura" };
}
