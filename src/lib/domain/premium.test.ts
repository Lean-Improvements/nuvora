import { describe, expect, it } from "vitest";
import { suggestWarranties, warrantyStatus } from "./warranties";
import { claimDraft } from "./claims";
import { achievedSavings } from "./achieved";
import { smartBuys, type PricePoint } from "./prices";
import { detectShrinkflation, packSize, personalInflation } from "./inflation";
import { planShopping, usualBasket } from "./shopping";
import { answerQuestion, parsePeriod, parseTarget, type AskContext } from "./ask";
import { taxSummary } from "./tax";
import { accountForPayment, goalProgress, unallocatedSavings } from "./goals";
import { CATEGORIES } from "./types";

const now = new Date("2026-12-14T12:00:00Z");
const d = (s: string) => new Date(`${s}T00:00:00Z`);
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

describe("garantías y devoluciones", () => {
  it("sigue aparatos, muebles y ropa de 15 € o más; no la comida", () => {
    const w = suggestWarranties({
      date: d("2026-11-18"),
      lines: [
        { id: "a", description: "Auriculares inalámbricos", amount: 8990 },
        { id: "b", description: "Chaqueta acolchada", amount: 4995 },
        { id: "c", description: "Leche entera 1 L", amount: 594 },
        { id: "d", description: "Funda auriculares", amount: 990 },
      ],
    });
    expect(w.map((x) => [x.lineId, x.kind])).toEqual([
      ["a", "electrónica"],
      ["b", "ropa"],
    ]);
    expect(w[0].returnUntil?.toISOString().slice(0, 10)).toBe("2026-12-18");
    expect(w[0].warrantyUntil?.toISOString().slice(0, 10)).toBe("2029-11-18");
    expect(w[1].warrantyUntil).toBeNull(); // de la ropa solo interesa la devolución
  });

  it("avisa cuando queda poco para devolver o para que caduque la garantía", () => {
    expect(warrantyStatus({ returnUntil: d("2026-12-18"), warrantyUntil: d("2029-11-18") }, now)).toMatchObject({ returnState: "pronto", returnDaysLeft: 4, warrantyState: "vigente", urgent: true });
    expect(warrantyStatus({ returnUntil: d("2024-02-19"), warrantyUntil: d("2027-01-20") }, now)).toMatchObject({ returnState: "cerrada", warrantyState: "pronto", urgent: true });
    expect(warrantyStatus({ returnUntil: d("2023-01-01"), warrantyUntil: d("2025-01-01") }, now)).toMatchObject({ active: false, urgent: false });
    expect(warrantyStatus({ returnUntil: d("2026-12-18"), warrantyUntil: null, status: "RETURNED" }, now)).toMatchObject({ active: false, urgent: false });
  });
});

describe("reclamaciones", () => {
  const base = { merchantName: "Asador La Romareda", holderName: "Alex García López", holderAddress: "Calle Ejemplo, 1", today: now, documentNumber: "AR-77812", documentDate: d("2026-12-13") };
  it("prepara la reclamación de un cobro de más con la diferencia", () => {
    const c = claimDraft({ ...base, kind: "COBRO_DE_MAS", charged: 5700, correct: 5350 });
    expect(c.amount).toBe(350);
    expect(c.subject).toContain("AR-77812");
    expect(c.body).toMatch(/suman 53,50\s€/);
    expect(c.body).toMatch(/3,50\s€ de más/);
    expect(c.body).toContain("Alex García López");
  });
  it("pide la devolución de lo cobrado tras la baja", () => {
    const c = claimDraft({ ...base, kind: "COBRO_TRAS_BAJA", merchantName: "LectorPlus", cancelledAt: d("2026-06-20"), chargesAfter: [{ date: d("2026-07-03"), amount: 899 }] });
    expect(c.amount).toBe(899);
    expect(c.body).toMatch(/20 de junio de 2026/);
  });
  it("cita la garantía legal de tres años", () => {
    expect(claimDraft({ ...base, kind: "GARANTIA", productName: "Cafetera express" }).body).toMatch(/tres años/);
  });
});

describe("ahorro conseguido y compras listas", () => {
  it("cuenta lo que ahorraste comprando en la tienda más barata", () => {
    const buys = smartBuys([p("SuperAhorro", "Leche entera 1 L", 99, "2026-11-10", 6), p("FrescoMarket", "Leche entera 1 L", 85, "2026-11-24", 6)], now);
    expect(buys).toEqual([expect.objectContaining({ merchantName: "FrescoMarket", otherMerchantName: "SuperAhorro", saved: 14 * 6 })]);
  });

  it("suma duplicados, reclamaciones ganadas, bajas y compras listas", () => {
    const r = achievedSavings(
      {
        duplicates: [{ id: "x", merchantName: "SuperAhorro", amount: 4036, date: d("2026-12-10") }],
        claims: [{ id: "c", merchantName: "Taberna", recovered: 300, resolvedAt: d("2026-07-20") }],
        cancellations: [{ merchantKey: "lp", merchantName: "LectorPlus", monthlyAmount: 899, cancelledAt: d("2026-06-20"), chargedAfter: 899 }],
        smartBuys: [{ name: "Leche", unit: "ud", merchantName: "FrescoMarket", otherMerchantName: "SuperAhorro", quantity: 6, saved: 84, date: d("2026-11-24"), invoiceId: "i" }],
      },
      now,
    );
    // Baja: 5 meses × 8,99 − 8,99 cobrados después = 35,96 €
    expect(r.byKind).toEqual({ DUPLICADO: 4036, RECLAMACION: 300, BAJA: 3596, COMPRA_LISTA: 84 });
    expect(r.total).toBe(4036 + 300 + 3596 + 84);
  });
});

describe("tu inflación y reduflación", () => {
  it("pondera la subida de cada producto por lo que gastas en él", () => {
    const r = personalInflation(
      [p("S", "Aceite", 750, "2026-01-05", 2), p("S", "Aceite", 900, "2026-11-05", 2), p("S", "Sal", 50, "2026-01-05"), p("S", "Sal", 50, "2026-11-05"), p("S", "Solo una vez", 999, "2026-11-01")],
      now,
    );
    expect(r.items.map((i) => i.name).sort()).toEqual(["Aceite", "Sal"]);
    // Aceite +20 % pesa 3.300; sal 0 % pesa 100.
    expect(r.rate).toBeCloseTo((0.2 * 3300) / 3400, 4);
    expect(r.months).toHaveLength(12);
    expect(r.months[11].index).toBeGreaterThan(100);
  });

  it("lee el tamaño del envase", () => {
    expect(packSize("Cereales integrales 500 g")).toMatchObject({ size: 500, unit: "g", base: "cereales integrales" });
    expect(packSize("Agua mineral 1,5 L")).toMatchObject({ size: 1500, unit: "ml" });
    expect(packSize("Detergente líquido 36 lavados")).toMatchObject({ size: 36, unit: "lavado" });
    expect(packSize("Pan de molde")).toBeNull();
  });

  it("detecta el mismo precio por menos cantidad", () => {
    const [s] = detectShrinkflation([p("S", "Cereales integrales 500 g", 249, "2026-05-03"), p("S", "Cereales integrales 450 g", 249, "2026-07-03"), p("T", "Cereales integrales 375 g", 150, "2026-07-03")]);
    expect(s).toMatchObject({ merchantName: "S", oldSize: 500, newSize: 450, sizeUnit: "g" });
    expect(s.effectiveRise).toBeCloseTo(500 / 450 - 1, 4);
  });
});

describe("lista de la compra", () => {
  const points = [
    ...["2026-07-03", "2026-08-03", "2026-09-03", "2026-10-03"].map((x) => p("SuperAhorro", "Leche entera 1 L", 95, x, 6)),
    p("FrescoMarket", "Leche entera 1 L", 85, "2026-11-24", 6),
    ...["2026-08-03", "2026-09-03", "2026-10-03"].map((x) => p("SuperAhorro", "Pan de molde", 145, x)),
    p("SuperAhorro", "Turrón", 500, "2026-12-01"),
  ];
  it("tu cesta habitual son los productos de al menos 3 de los últimos 6 meses", () => {
    const b = usualBasket(points, now);
    expect(b.map((i) => [i.name, i.monthlyQty])).toEqual([
      ["Leche entera 1 L", 5],
      ["Pan de molde", 1],
    ]);
    expect(b[0].offers.map((o) => o.merchantName)).toEqual(["FrescoMarket", "SuperAhorro"]);
  });
  it("compara la compra entera en cada tienda y repartida", () => {
    const plan = planShopping(usualBasket(points, now).map((i) => ({ ...i, qty: i.monthlyQty })));
    expect(plan.best).toMatchObject({ merchantName: "SuperAhorro", total: 5 * 95 + 145, missing: [] });
    expect(plan.shops.find((s) => s.merchantName === "FrescoMarket")?.missing).toEqual(["Pan de molde"]);
    expect(plan.split.total).toBe(5 * 85 + 145);
    expect(plan.maxSaving).toBe(50);
  });
});

describe("Pregunta a Nuvora", () => {
  const e = (id: string, date: string, merchantName: string, category: string, total: number, lines: [string, number, number][] = [], mine = total) => ({
    id,
    date: d(date),
    merchantName,
    category,
    total,
    mine,
    lines: lines.map(([description, quantity, amount]) => ({ description, quantity, amount, unit: "ud" })),
  });
  const ctx: AskContext = {
    now,
    categories: CATEGORIES,
    expenses: [
      e("1", "2026-12-10", "SuperAhorro Delicias", "Supermercado", 4836, [["Café molido natural 250 g", 1, 345], ["Leche entera 1 L", 6, 594]], 2418),
      e("2", "2026-12-03", "FrescoMarket Actur", "Supermercado", 2551),
      e("3", "2026-11-14", "Taberna El Cierzo", "Restaurantes", 2820, [["Menú del día", 2, 2700], ["Café con leche", 2, 320]]),
      e("4", "2026-12-08", "Estación de Servicio Cierzo", "Transporte", 6122, [["Gasolina sin plomo 95", 38, 6122]]),
      e("5", "2026-03-02", "Luz Aragón Energía S.A.", "Hogar", 6100),
    ],
    balance: { net: 27084, owesMe: [{ name: "Pablo", amount: 23518 }, { name: "Ana", amount: 3566 }], iOwe: [] },
    prices: [{ name: "Aceite de oliva virgen extra 1 L", unit: "ud", offers: [{ merchantName: "SuperAhorro", lastPrice: 925 }, { merchantName: "FrescoMarket", lastPrice: 795 }] }],
    subscriptions: { monthly: 19249, count: 7 },
  };

  it("entiende el periodo", () => {
    expect(parsePeriod("¿y el mes pasado?", now)?.from.toISOString().slice(0, 10)).toBe("2026-11-01");
    expect(parsePeriod("en marzo", now)?.label).toBe("en marzo");
    expect(parsePeriod("en diciembre", new Date("2026-06-01"))?.from.getUTCFullYear()).toBe(2025);
    expect(parsePeriod("los últimos 30 días", now)?.from.toISOString().slice(0, 10)).toBe("2026-11-15");
    expect(parsePeriod("cuánto llevo", now)).toBeNull();
  });

  it("reconoce categorías, comercios y productos", () => {
    expect(parseTarget("¿Cuánto gasté en el súper?", ctx)).toEqual({ type: "category", value: "Supermercado" });
    expect(parseTarget("¿Cuánto gasté en SuperAhorro?", ctx)).toEqual({ type: "merchant", value: "SuperAhorro Delicias" });
    expect(parseTarget("¿Cuánto me costó la luz?", ctx)).toEqual({ type: "merchant", value: "Luz Aragón Energía S.A." });
    expect(parseTarget("¿Cuánta gasolina he pagado?", ctx)).toMatchObject({ type: "product", value: "gasolina" });
  });

  it("suma tu parte de una categoría este mes", () => {
    const a = answerQuestion("¿Cuánto llevo en el súper este mes?", ctx);
    expect(a).toMatchObject({ ok: true, amount: 2418 + 2551 });
    expect(a.text).toMatch(/en total se pagaron 73,87\s€/);
    expect(a.href).toBe("/gastos?categoria=Supermercado&desde=2026-12-01&hasta=2026-12-14");
  });

  it("cuenta unidades de un producto sin confundir cafés con cafeteras", () => {
    const a = answerQuestion("¿Cuántos cafés he pagado este año?", ctx);
    expect(a.title).toBe("3 este año");
    expect(a.amount).toBe(665);
  });

  it("responde dónde está más barato, el saldo y las suscripciones", () => {
    expect(answerQuestion("¿Dónde compro más barato el aceite?", ctx).title).toBe("Aceite de oliva virgen extra 1 L: en FrescoMarket");
    expect(answerQuestion("¿Cuánto me deben?", ctx).title).toMatch(/^Te deben 270,84\s€$/);
    expect(answerQuestion("¿Cuánto pago en suscripciones al mes?", ctx).amount).toBe(19249);
  });

  it("dice en qué gastas más", () => {
    expect(answerQuestion("¿En qué gasté más este mes?", ctx).title).toMatch(/^Transporte: 61,22\s€$/);
  });
});

describe("renta", () => {
  it("agrupa por año los gastos que pueden desgravar", () => {
    const x = (date: string, merchantName: string, category: string, amount: number, text = "") => ({ id: date + merchantName, date: d(date), merchantName, category, amount, text });
    const r = taxSummary(
      [x("2026-03-01", "Fundación Ebro Solidario", "Donativos", 1000), x("2025-03-01", "Fundación Ebro Solidario", "Donativos", 1000), x("2026-09-02", "GymFit Romareda S.L.", "Suscripciones", 3990, "Cuota mensual"), x("2026-09-10", "Librería", "Educación", 2635)],
      2026,
    );
    const g = Object.fromEntries(r.groups.map((x) => [x.rule.key, x.total]));
    expect(g).toMatchObject({ donativos: 1000, deporte: 3990, educacion: 2635, guarderia: 0 });
    expect(r.total).toBe(1000 + 3990 + 2635);
  });
});

describe("metas y cuentas", () => {
  it("calcula lo que falta, lo que hay que apartar al mes y si llegas a tiempo", () => {
    const g = goalProgress({ target: 90000, deadline: d("2027-06-30") }, [{ amount: 20000, date: d("2026-09-30") }, { amount: 15000, date: d("2026-11-30") }], now);
    expect(g).toMatchObject({ saved: 35000, remaining: 55000, monthsLeft: 7, monthlyNeeded: Math.ceil(55000 / 7) });
    expect(g.state).toBe("en-camino"); // a 116,67 €/mes llega en mayo
    expect(goalProgress({ target: 90000, deadline: d("2027-02-28") }, [{ amount: 35000, date: d("2026-11-30") }], now).state).toBe("retrasada");
    expect(goalProgress({ target: 1000, deadline: null }, [{ amount: 1000, date: now }], now).state).toBe("conseguida");
  });
  it("solo se puede mover a metas el ahorro que no se ha movido ya", () => {
    expect(unallocatedSavings(10000, [{ amount: 4036, source: "ahorro" }, { amount: 50000, source: "manual" }])).toBe(5964);
  });
  it("asigna la cuenta según cómo se pagó", () => {
    const accounts = [
      { id: "deb", kind: "TARJETA", isDefault: true },
      { id: "cre", kind: "CREDITO", isDefault: false },
      { id: "nom", kind: "CUENTA", isDefault: false },
      { id: "efe", kind: "EFECTIVO", isDefault: false },
    ];
    expect(accountForPayment("Domiciliación", accounts)).toBe("nom");
    expect(accountForPayment("Efectivo", accounts)).toBe("efe");
    expect(accountForPayment("Tarjeta", accounts)).toBe("deb");
    expect(accountForPayment("Tarjeta", [])).toBeNull();
  });
});
