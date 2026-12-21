import { describe, expect, it } from "vitest";
import { analyzeSavings, type SavingsInvoice, type SavingsLine } from "./savings";

const now = new Date("2026-12-14T00:00:00Z");
let n = 0;
/** Ticket por defecto: 10,00 € con los productos sumando lo mismo. */
function inv(p: Partial<SavingsInvoice> & { supplierKey: string; date: string }): SavingsInvoice {
  const total = p.totalAmount ?? 1000;
  return {
    id: p.id ?? `i${++n}`,
    number: p.number ?? `T-${n}`,
    issueDate: new Date(`${p.date}T00:00:00Z`),
    status: p.status ?? "OK",
    supplierName: p.supplierName ?? `Comercio ${p.supplierKey}`,
    supplierId: p.supplierId ?? null,
    baseAmount: p.baseAmount ?? null,
    vatRate: p.vatRate ?? null,
    vatAmount: p.vatAmount ?? null,
    totalAmount: total,
    linesTotal: p.linesTotal === undefined ? (p.baseAmount != null ? null : total) : p.linesTotal,
    category: p.category ?? "Supermercado",
    text: p.text ?? "",
    supplierKey: p.supplierKey,
  };
}
const line = (invoiceId: string, itemKey: string, itemName: string, quantity: number, unitPrice: number, unit = "ud"): SavingsLine => ({
  invoiceId,
  itemKey,
  itemName,
  articleId: null,
  unit,
  quantity,
  unitPrice,
});
const monthly = (key: string, name: string, amount: number, text: string) =>
  Array.from({ length: 11 }, (_, i) =>
    inv({ supplierKey: key, supplierName: name, date: `2026-${String(i + 2).padStart(2, "0")}-03`, totalAmount: amount, category: "Suscripciones", text }),
  );

describe("analyzeSavings", () => {
  it("sin datos no inventa ahorros", () => {
    const r = analyzeSavings([], [], now);
    expect(r).toMatchObject({ opportunities: [], yearly: 0, once: 0, analyzedInvoices: 0 });
  });

  it("detecta un ticket cobrado de más y propone reclamarlo una vez", () => {
    const a = inv({ supplierKey: "A", date: "2026-12-01", linesTotal: 5350, totalAmount: 5700 });
    const r = analyzeSavings([a], [], now);
    expect(r.opportunities).toHaveLength(1);
    expect(r.opportunities[0]).toMatchObject({ kind: "BILLING_ERROR", amount: 350, recurrence: "once", confidence: "alta" });
    expect(r.opportunities[0].detail).toMatch(/Los productos suman 53,50/);
    expect(r).toMatchObject({ once: 350, yearly: 0 });
  });

  it("detecta IVA cobrado de más en una factura", () => {
    const a = inv({ supplierKey: "A", date: "2026-12-01", baseAmount: 12000, vatRate: 2100, vatAmount: 4620, totalAmount: 16620, linesTotal: null });
    const [o] = analyzeSavings([a], [], now).opportunities;
    expect(o).toMatchObject({ kind: "BILLING_ERROR", amount: 2100 });
    expect(o.detail).toMatch(/IVA/);
  });

  it("no reclama duplicados, errores a favor ni diferencias de menos de 1 €", () => {
    const r = analyzeSavings(
      [
        inv({ supplierKey: "A", date: "2026-12-01", totalAmount: 9999, linesTotal: 1000, status: "DUPLICATE" }),
        inv({ supplierKey: "A", date: "2026-12-02", totalAmount: 900, linesTotal: 1000 }),
        inv({ supplierKey: "A", date: "2026-12-03", totalAmount: 1050, linesTotal: 1000 }),
      ],
      [],
      now,
    );
    expect(r.opportunities).toEqual([]);
  });

  it("calcula el ahorro de una subida de precio con lo comprado en el año", () => {
    const a = inv({ supplierKey: "A", date: "2026-06-01" });
    const b = inv({ supplierKey: "A", date: "2026-12-01" });
    const r = analyzeSavings([a, b], [line(a.id, "A|aceite", "Aceite", 10, 750), line(b.id, "A|aceite", "Aceite", 2, 925)], now);
    const o = r.opportunities.find((x) => x.kind === "PRICE_INCREASE")!;
    // (9,25 − 7,50) × 12 botellas
    expect(o.amount).toBe((925 - 750) * 12);
    expect(o.title).toContain("23,3 %");
    expect(r.yearly).toBe(o.amount);
  });

  it("ignora subidas pequeñas, ahorros de menos de 5 € y compras fuera del año", () => {
    const old = inv({ supplierKey: "A", date: "2025-01-01" });
    const a = inv({ supplierKey: "A", date: "2026-11-01" });
    const b = inv({ supplierKey: "A", date: "2026-12-01" });
    const r = analyzeSavings(
      [old, a, b],
      [
        line(a.id, "A|pan", "Pan", 20, 129),
        line(b.id, "A|pan", "Pan", 20, 131), // +1,6 %
        line(a.id, "A|sal", "Sal", 1, 50),
        line(b.id, "A|sal", "Sal", 1, 80), // +60 % pero 0,60 € al año
        line(old.id, "A|x", "X", 1, 100),
        line(b.id, "A|x", "X", 1, 300),
      ],
      now,
    );
    expect(r.opportunities.filter((o) => o.kind === "PRICE_INCREASE")).toEqual([]);
  });

  it("propone la tienda más barata para el mismo producto y unidad", () => {
    const sa = inv({ supplierKey: "SA", supplierName: "SuperAhorro", date: "2026-12-03" });
    const fm = inv({ supplierKey: "FM", supplierName: "FrescoMarket", date: "2026-12-05" });
    const r = analyzeSavings([sa, fm], [line(sa.id, "SA|leche", "Leche entera 1 L", 120, 99), line(fm.id, "FM|leche", "leche entera 1 L", 6, 85)], now);
    const o = r.opportunities.find((x) => x.kind === "CHEAPER_SUPPLIER")!;
    expect(o).toMatchObject({ amount: (99 - 85) * 120, confidence: "media", supplierName: "SuperAhorro" });
    expect(o.title).toContain("FrescoMarket");
  });

  it("no compara unidades distintas", () => {
    const a = inv({ supplierKey: "A", date: "2026-12-03" });
    const b = inv({ supplierKey: "B", date: "2026-12-05" });
    const r = analyzeSavings([a, b], [line(a.id, "A|p", "Plátanos", 50, 195, "kg"), line(b.id, "B|p", "Plátanos", 50, 30, "ud")], now);
    expect(r.opportunities.filter((o) => o.kind === "CHEAPER_SUPPLIER")).toEqual([]);
  });

  it("avisa de dos plataformas de vídeo y propone dar de baja la más barata", () => {
    const r = analyzeSavings([...monthly("SF", "StreamFlix", 1399, "Suscripción Premium"), ...monthly("CM", "CineMax+", 999, "Suscripción mensual")], [], now);
    const o = r.opportunities.find((x) => x.kind === "SUBSCRIPTION_OVERLAP")!;
    expect(o).toMatchObject({ amount: 999 * 12, recurrence: "year" });
    expect(o.title).toMatch(/StreamFlix y CineMax\+/);
  });

  it("sugiere comparar tarifa con mucho gasto en luz, como estimación", () => {
    const luz = Array.from({ length: 11 }, (_, i) =>
      inv({ supplierKey: "LUZ", supplierName: "Luz Aragón", date: `2026-${String(i + 1).padStart(2, "0")}-02`, totalAmount: 6000, category: "Hogar" }),
    );
    const r = analyzeSavings([...luz, inv({ supplierKey: "POCO", date: "2026-11-02", totalAmount: 5000, category: "Hogar" })], [], now);
    const tariff = r.opportunities.filter((o) => o.kind === "TARIFF_COMPARE");
    expect(tariff).toHaveLength(1);
    expect(tariff[0]).toMatchObject({ amount: Math.round(66000 * 0.1), confidence: "estimada", supplierName: "Luz Aragón" });
  });

  it("el alquiler no es una tarifa que comparar, aunque sea de Hogar", () => {
    const rent = Array.from({ length: 11 }, (_, i) =>
      inv({ supplierKey: "CASERO", date: `2026-${String(i + 1).padStart(2, "0")}-01`, totalAmount: 52000, category: "Hogar", text: "Alquiler de vivienda" }),
    );
    const luz = Array.from({ length: 11 }, (_, i) =>
      inv({ supplierKey: "LUZ", date: `2026-${String(i + 1).padStart(2, "0")}-02`, totalAmount: 6000, category: "Hogar", text: "Energía consumida · Alquiler de contador" }),
    );
    const tariff = analyzeSavings([...rent, ...luz], [], now).opportunities.filter((o) => o.kind === "TARIFF_COMPARE");
    expect(tariff.map((o) => o.id)).toEqual(["tarifa-LUZ"]);
  });

  it("no suma dos veces el ahorro de un mismo producto", () => {
    const a = inv({ supplierKey: "A", date: "2026-06-01" });
    const b = inv({ supplierKey: "A", date: "2026-12-01" });
    const c = inv({ supplierKey: "B", date: "2026-12-02" });
    const r = analyzeSavings([a, b, c], [line(a.id, "A|t", "Café", 10, 300), line(b.id, "A|t", "Café", 10, 400), line(c.id, "B|t", "Café", 1, 250)], now);
    expect(r.opportunities.map((o) => o.kind).sort()).toEqual(["CHEAPER_SUPPLIER", "PRICE_INCREASE"]);
    // Subida: (4 − 3) × 20 = 20 €; más barato: (4 − 2,50) × 20 = 30 €. Solo cuenta el mayor.
    expect(r.yearly).toBe(3000);
  });

  it("cuenta como ya ahorrado lo que se paró por duplicado", () => {
    const r = analyzeSavings([inv({ supplierKey: "A", date: "2026-12-01", status: "DUPLICATE", totalAmount: 4120 })], [], now);
    expect(r.achieved).toEqual({ duplicates: 4120, duplicateCount: 1 });
  });
});
