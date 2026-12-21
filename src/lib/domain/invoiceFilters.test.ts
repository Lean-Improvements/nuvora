import { describe, expect, it } from "vitest";
import { activeCount, applyFilters, parseFilters, toQuery, type FilterableInvoice } from "./invoiceFilters";

const inv = (o: Partial<FilterableInvoice>): FilterableInvoice => ({
  supplierName: "SuperAhorro Delicias",
  supplierKey: "n:superahorro delicias",
  supplierTaxId: null,
  invoiceNumber: "T-1",
  fileName: "t.pdf",
  issueDate: new Date("2026-06-15T00:00:00Z"),
  totalAmount: 10000,
  category: "Supermercado",
  status: "OK",
  docType: "TICKET",
  paymentMethod: "Tarjeta",
  shared: false,
  errorCount: 0,
  warningCount: 0,
  ...o,
});

const list = [
  inv({ invoiceNumber: "T-1", issueDate: new Date("2026-01-10T00:00:00Z"), totalAmount: 5000, shared: true }),
  inv({ invoiceNumber: "LA-2", supplierName: "Luz Aragón Energía S.A.", supplierKey: "A50987650", supplierTaxId: "A50987650", category: "Hogar", docType: "FACTURA", paymentMethod: "Domiciliación", totalAmount: 380000 }),
  inv({ invoiceNumber: "AR-3", supplierName: "Asador La Romareda", supplierKey: "B50151513", category: "Restaurantes", status: "NEEDS_REVIEW", errorCount: 1, totalAmount: 104660, issueDate: new Date("2026-10-28T00:00:00Z") }),
  inv({ invoiceNumber: "FP-4", supplierName: "Farmacia Plaza San Francisco", supplierKey: "n:farmacia plaza san francisco", category: "Salud", paymentMethod: "Efectivo", warningCount: 1, status: "NEEDS_REVIEW", issueDate: null }),
];
const run = (q: Record<string, string | string[]>) => applyFilters(list, parseFilters(q)).all.map((i) => i.invoiceNumber);

describe("parseFilters / toQuery", () => {
  it("ignora valores no válidos y aplica los de por defecto", () => {
    const f = parseFilters({ estado: ["OK", "NOPE"], desde: "ayer", min: "abc", orden: "raro", pagina: "-2", incidencias: "x", tipo: "X", compartido: "quizá" });
    expect(f).toMatchObject({ estados: ["OK"], desde: null, min: null, orden: "fecha_desc", pagina: 1, incidencias: null, tipo: null, compartido: null });
  });
  it("entiende importes en formato español", () => {
    expect(parseFilters({ min: "1.500,50", max: "2000" })).toMatchObject({ min: 150050, max: 200000 });
  });
  it("ida y vuelta por la URL", () => {
    const f = parseFilters({ q: "súper", estado: ["OK", "NEEDS_REVIEW"], min: "10,5", orden: "total_desc", pagina: "2", compartido: "si" });
    expect(parseFilters(Object.fromEntries(new URLSearchParams(toQuery(f)).entries()))).toMatchObject({ q: "súper", min: 1050, orden: "total_desc", pagina: 2, compartido: "si" });
    expect(toQuery(f)).toContain("estado=OK&estado=NEEDS_REVIEW");
    expect(toQuery(parseFilters({}))).toBe("");
  });
  it("cuenta los filtros activos", () => {
    expect(activeCount(parseFilters({ q: "x", estado: "OK", orden: "total_asc" }))).toBe(2);
  });
});

describe("applyFilters", () => {
  it("busca sin tildes ni mayúsculas, con varias palabras", () => {
    expect(run({ q: "SUPERAHORRO" })).toEqual(["T-1"]);
    expect(run({ q: "luz aragon" })).toEqual(["LA-2"]);
    expect(run({ q: "A50987650" })).toEqual(["LA-2"]);
  });
  it("filtra por varios estados a la vez", () => {
    expect(run({ estado: ["NEEDS_REVIEW"] }).sort()).toEqual(["AR-3", "FP-4"]);
  });
  it("filtra por fechas (los gastos sin fecha quedan fuera)", () => {
    expect(run({ desde: "2026-06-01", hasta: "2026-10-31" }).sort()).toEqual(["AR-3", "LA-2"]);
  });
  it("filtra por importe", () => {
    expect(run({ min: "100,01", max: "2.000" }).sort()).toEqual(["AR-3"]);
    expect(run({ min: "100", max: "100" })).toEqual(["FP-4"]); // los límites se incluyen
  });
  it("filtra por incidencias", () => {
    expect(run({ incidencias: "errores" })).toEqual(["AR-3"]);
    expect(run({ incidencias: "avisos" })).toEqual(["FP-4"]);
    expect(run({ incidencias: "sin" }).sort()).toEqual(["LA-2", "T-1"]);
  });
  it("filtra por comercio, categoría, tipo, forma de pago y compartido", () => {
    expect(run({ comercio: "A50987650" })).toEqual(["LA-2"]);
    expect(run({ comercio: "n:farmacia plaza san francisco" })).toEqual(["FP-4"]);
    expect(run({ categoria: "Restaurantes" })).toEqual(["AR-3"]);
    expect(run({ tipo: "FACTURA" })).toEqual(["LA-2"]);
    expect(run({ pago: "Efectivo" })).toEqual(["FP-4"]);
    expect(run({ compartido: "si" })).toEqual(["T-1"]);
    expect(run({ compartido: "no" })).toHaveLength(3);
  });
  it("ordena", () => {
    expect(run({ orden: "total_desc" })).toEqual(["LA-2", "AR-3", "FP-4", "T-1"]);
    expect(run({ orden: "fecha_asc" })[0]).toBe("FP-4"); // sin fecha, primero
    expect(run({ orden: "comercio" })[0]).toBe("AR-3");
  });
  it("pagina y no se sale de rango", () => {
    const r = applyFilters(list, parseFilters({ pagina: "9" }), 3);
    expect(r).toMatchObject({ page: 2, pages: 2 });
    expect(r.items).toHaveLength(1);
    expect(r.all).toHaveLength(4);
  });
});
