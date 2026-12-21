import { describe, expect, it } from "vitest";
import { detectSubscriptions, overlappingSubscriptions, type RecurringCharge } from "./subscriptions";
import { budgetReport, type BudgetExpense } from "./budgets";
import { balances, settle, splitEqually, validateShares } from "./sharing";
import { comparePrices, type PricePoint } from "./prices";

const now = new Date("2026-12-14T12:00:00Z");
const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe("suscripciones", () => {
  const charge = (key: string, date: string, amount: number, o: Partial<RecurringCharge> = {}): RecurringCharge => ({
    invoiceId: `${key}-${date}`,
    merchantKey: key,
    merchantName: key,
    merchantId: null,
    date: d(date),
    amount,
    category: "Suscripciones",
    text: "",
    ...o,
  });
  const months = (key: string, amounts: number[], o: Partial<RecurringCharge> = {}, day = "03") =>
    amounts.map((a, i) => charge(key, `2026-${String(12 - amounts.length + 1 + i).padStart(2, "0")}-${day}`, a, o));

  it("detecta un cargo mensual, su subida y el siguiente cargo", () => {
    const [s] = detectSubscriptions(months("StreamFlix", [1299, 1299, 1299, 1399, 1399]), now);
    expect(s).toMatchObject({ frequency: "mensual", lastAmount: 1399, firstAmount: 1299, variable: false, yearlyCost: 1399 * 12, overdue: false });
    expect(s.change).toBeCloseTo(0.077, 3);
    expect(s.nextDate.toISOString().slice(0, 10)).toBe("2027-01-02");
  });

  it("detecta recibos trimestrales y anuales", () => {
    const agua = [charge("Agua", "2026-03-10", 3000), charge("Agua", "2026-06-10", 4200), charge("Agua", "2026-09-10", 2600), charge("Agua", "2026-12-10", 3800)];
    const seguro = [charge("Seguro", "2025-11-15", 24900, { category: "Seguros" }), charge("Seguro", "2026-11-15", 28640, { category: "Seguros" })];
    const subs = detectSubscriptions([...agua, ...seguro], now);
    expect(subs.find((s) => s.merchantKey === "Agua")).toMatchObject({ frequency: "trimestral", variable: true });
    expect(subs.find((s) => s.merchantKey === "Seguro")).toMatchObject({ frequency: "anual", yearlyCost: 28640 });
  });

  it("no cuenta compras sueltas ni categorías que no son recibos", () => {
    const subs = detectSubscriptions([charge("Uno", "2026-12-01", 999), ...months("Super", [4000, 4100, 3900], { category: "Supermercado" })], now);
    expect(subs).toEqual([]);
  });

  it("marca como posible baja la suscripción que deja de cobrarse", () => {
    const [s] = detectSubscriptions(months("Gym", [3990, 3990, 3990, 3990], {}, "01").map((c) => ({ ...c, date: new Date(c.date.getTime() - 61 * 86400000) })), now);
    expect(s.overdue).toBe(true);
  });

  it("agrupa plataformas que se solapan", () => {
    const subs = detectSubscriptions(
      [...months("SF", [1399, 1399, 1399], { text: "Suscripción Premium", merchantName: "StreamFlix" }), ...months("CM", [999, 999, 999], { merchantName: "CineMax+" }), ...months("SM", [1099, 1099, 1099], { merchantName: "SonicMusic" })],
      now,
    );
    const overlaps = overlappingSubscriptions(subs);
    expect(overlaps).toHaveLength(1);
    expect(overlaps[0].subs.map((s) => s.merchantKey).sort()).toEqual(["CM", "SF"]);
  });
});

describe("presupuesto", () => {
  const e = (date: string, category: string, amount: number): BudgetExpense => ({ date: d(date), category, amount });
  const expenses = [
    e("2026-12-02", "Supermercado", 20000),
    e("2026-12-09", "Supermercado", 9000),
    e("2026-12-05", "Ocio", 1500),
    e("2026-12-06", "Ropa", 6000),
    e("2026-11-10", "Supermercado", 30000),
    e("2026-10-10", "Supermercado", 27000),
    e("2026-09-10", "Supermercado", 24000),
    e("2026-08-10", "Supermercado", 99999), // fuera de los tres meses anteriores
  ];
  const r = budgetReport(expenses, { Supermercado: 35000, Ocio: 8000, Ropa: 5000 }, now, ["Supermercado", "Ocio", "Ropa", "Salud"]);
  const line = (c: string) => r.lines.find((l) => l.category === c)!;

  it("suma lo gastado este mes por categoría y lo compara con el límite", () => {
    expect(r.month).toBe("2026-12");
    expect(line("Supermercado")).toMatchObject({ spent: 29000, limit: 35000, state: "cerca", count: 2 });
    expect(line("Ocio")).toMatchObject({ spent: 1500, state: "bien" });
    expect(line("Ropa")).toMatchObject({ spent: 6000, state: "pasado" });
    expect(line("Salud")).toMatchObject({ spent: 0, limit: null, state: "sin-limite" });
    expect(r.totalSpent).toBe(36500);
    expect(r.totalLimit).toBe(48000);
  });

  it("calcula la media de los tres meses anteriores y proyecta el mes", () => {
    expect(line("Supermercado").previousAverage).toBe(27000);
    expect(line("Supermercado").projected).toBeGreaterThan(29000);
    expect(r).toMatchObject({ daysInMonth: 31 });
  });
});

describe("gastos compartidos", () => {
  it("reparte a partes iguales sin perder céntimos", () => {
    expect(splitEqually(1000, ["a", "b", "c"])).toEqual([
      { personId: "a", amount: 334 },
      { personId: "b", amount: 333 },
      { personId: "c", amount: 333 },
    ]);
    expect(splitEqually(1000, [])).toEqual([]);
  });

  it("valida que las partes sumen el gasto", () => {
    expect(validateShares(1000, [{ amount: 600 }, { amount: 400 }])).toBeNull();
    expect(validateShares(1000, [{ amount: 600 }, { amount: 300 }])).toMatch(/suman 9,00 €/);
    expect(validateShares(1000, [])).toMatch(/al menos/);
    expect(validateShares(1000, [{ amount: 1100 }, { amount: -100 }])).toMatch(/negativas/);
  });

  it("calcula saldos y las transferencias mínimas para quedar en paz", () => {
    const bals = balances(
      [
        { id: "luz", total: 6000, paidBy: "yo", shares: splitEqually(6000, ["yo", "ana", "pablo"]) },
        { id: "super", total: 4000, paidBy: "ana", shares: splitEqually(4000, ["yo", "ana"]) },
      ],
      ["yo", "ana", "pablo"],
    );
    expect(bals).toEqual([
      { personId: "yo", paid: 6000, owes: 4000, net: 2000 },
      { personId: "ana", paid: 4000, owes: 4000, net: 0 },
      { personId: "pablo", paid: 0, owes: 2000, net: -2000 },
    ]);
    expect(settle(bals)).toEqual([{ from: "pablo", to: "yo", amount: 2000 }]);
  });

  it("nunca necesita más de n − 1 transferencias", () => {
    const bals = [
      { personId: "a", paid: 0, owes: 0, net: 5000 },
      { personId: "b", paid: 0, owes: 0, net: 1000 },
      { personId: "c", paid: 0, owes: 0, net: -3000 },
      { personId: "d", paid: 0, owes: 0, net: -3000 },
    ];
    const t = settle(bals);
    expect(t.length).toBeLessThanOrEqual(3);
    expect(t.reduce((s, x) => s + x.amount, 0)).toBe(6000);
  });
});

describe("comparar precios", () => {
  const p = (merchant: string, name: string, unitPrice: number, date: string, quantity = 1, unit = "ud"): PricePoint => ({
    name,
    unit,
    unitPrice,
    quantity,
    date: d(date),
    merchantKey: merchant,
    merchantName: merchant,
    articleId: null,
    invoiceId: `${merchant}-${date}`,
  });

  it("ordena las tiendas de más barata a más cara con el último precio y calcula el ahorro", () => {
    const [c] = comparePrices(
      [p("SuperAhorro", "Leche entera 1 L", 79, "2026-01-03", 6), p("SuperAhorro", "Leche entera 1 L", 99, "2026-12-10", 6), p("FrescoMarket", "leche entera 1 L", 85, "2026-11-24", 6)],
      now,
    );
    expect(c.offers.map((o) => [o.merchantName, o.lastPrice])).toEqual([
      ["FrescoMarket", 85],
      ["SuperAhorro", 99],
    ]);
    expect(c.cheapest.merchantName).toBe("FrescoMarket");
    expect(c.spread).toBeCloseTo(14 / 99, 3); // respecto al más caro
    // Lo comprado en SuperAhorro en el último año (12 litros) a 0,14 € menos.
    expect(c.yearlySaving).toBe(12 * 14);
  });

  it("solo compara productos que se venden en más de una tienda y con la misma unidad", () => {
    expect(comparePrices([p("A", "Pan", 129, "2026-12-01"), p("B", "Pan", 2, "2026-12-01", 1, "kg")], now)).toEqual([]);
    expect(comparePrices([p("A", "Pan", 129, "2026-12-01"), p("A", "Pan", 139, "2026-12-08")], now)).toEqual([]);
  });
});
