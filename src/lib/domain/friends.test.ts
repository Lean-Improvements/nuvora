import { describe, expect, it } from "vitest";
import { demoFriendPrices, friendCode, friendDeals, normalizeFriendCode, pricesIShare, type SharedPrice } from "./friends";
import type { PricePoint } from "./prices";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const now = d("2026-12-21");
const mine = (name: string, unitPrice: number, date: string, extra: Partial<PricePoint> = {}): PricePoint => ({
  name,
  unit: "ud",
  unitPrice,
  quantity: 1,
  date: d(date),
  merchantKey: "SUPER",
  merchantName: "SuperAhorro",
  articleId: null,
  invoiceId: "x",
  category: "Supermercado",
  ...extra,
});
const theirs = (friendId: string, name: string, unitPrice: number, seen: string, store = "MERCA"): SharedPrice => ({
  friendId,
  name,
  unit: "ud",
  unitPrice,
  merchantKey: store,
  merchantName: store === "MERCA" ? "MercaHuerta" : "SuperAhorro",
  seenAt: d(seen),
});

describe("precios de amigos", () => {
  const myPoints = [
    mine("Café molido natural 250 g", 259, "2026-06-01"),
    mine("Café molido natural 250 g", 279, "2026-12-10", { quantity: 2 }),
    mine("Leche entera 1 L", 79, "2026-12-10", { quantity: 20 }),
    mine("Ibuprofeno 600 mg", 250, "2026-12-01", { category: "Salud", merchantKey: "FARMA", merchantName: "Farmacia" }),
    mine("Suscripción Premium", 1299, "2026-12-03", { unit: "mes" }),
    mine("Alquiler de contador", 98, "2026-12-02", { category: "Hogar", merchantKey: "LUZ", merchantName: "Luz" }),
    mine("Seguro de hogar anual", 24900, "2026-11-15", { category: "Seguros", merchantKey: "SEG", merchantName: "Seguros" }),
  ];

  it("avisa cuando un amigo lo ha visto más barato, sin decir quién", () => {
    const deals = friendDeals(myPoints, [theirs("ana", "Café molido natural 250 g", 249, "2026-12-15"), theirs("leo", "Café molido natural 250 g", 239, "2026-12-01")], now);
    expect(deals).toHaveLength(1);
    const c = deals[0];
    expect(c).toMatchObject({ myPrice: 279, yearlyQuantity: 3, newStore: true, sameStore: false });
    // Cada amigo cuenta con su último precio; el mejor es 2,39 €, visto por 2 amigos.
    expect(c.best).toMatchObject({ price: 239, friends: 2, merchantName: "MercaHuerta" });
    expect(c.yearlySaving).toBe((279 - 239) * 3);
    expect(JSON.stringify(c)).not.toMatch(/ana|leo/);
  });

  it("usa el último precio de cada amigo y olvida los viejos", () => {
    const deals = friendDeals(
      myPoints,
      [
        theirs("ana", "Café molido natural 250 g", 199, "2026-11-01"),
        theirs("ana", "Café molido natural 250 g", 285, "2026-12-15"), // ahora ya no es más barato
        theirs("leo", "Leche entera 1 L", 59, "2026-09-01"), // de hace más de 60 días
      ],
      now,
    );
    expect(deals).toEqual([]);
  });

  it("no avisa por diferencias pequeñas, y marca si es tu misma tienda", () => {
    expect(friendDeals(myPoints, [theirs("ana", "Leche entera 1 L", 77, "2026-12-18")], now)).toEqual([]);
    const same = friendDeals(myPoints, [theirs("ana", "Leche entera 1 L", 69, "2026-12-18", "SUPER")], now)[0];
    expect(same).toMatchObject({ sameStore: true, newStore: false, yearlySaving: 10 * 20 });
  });

  it("no compartes la farmacia ni los recibos", () => {
    const shared = pricesIShare(myPoints, now);
    expect(shared.map((s) => s.name)).toEqual(["Café molido natural 250 g", "Leche entera 1 L"]);
    // Solo el último precio de cada producto en cada tienda, sin totales ni tickets.
    expect(shared[0]).toEqual({ name: "Café molido natural 250 g", unit: "ud", unitPrice: 279, merchantKey: "SUPER", merchantName: "SuperAhorro", seenAt: d("2026-12-10") });
    expect(friendDeals(myPoints, [theirs("ana", "Ibuprofeno 600 mg", 100, "2026-12-18")], now)).toEqual([]);
  });

  it("códigos de amigo estables y fáciles de escribir", () => {
    const c = friendCode("yo");
    expect(c).toMatch(/^NUV-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(friendCode("yo")).toBe(c);
    expect(friendCode("otro")).not.toBe(c);
    expect(normalizeFriendCode(" nuv k7mq 2xha ")).toBe("NUV-K7MQ-2XHA");
    expect(normalizeFriendCode("K7MQ2XHA")).toBe("NUV-K7MQ-2XHA");
    expect(normalizeFriendCode("hola")).toBeNull();
  });

  it("los precios de demo son fijos para cada amigo y nunca de lo privado", () => {
    const a = demoFriendPrices("Lucía", myPoints, now);
    expect(demoFriendPrices("Lucía", myPoints, now)).toEqual(a);
    expect(a.every((p) => p.name !== "Ibuprofeno 600 mg" && p.unit !== "mes")).toBe(true);
  });
});

describe("pregunta «dónde compro más barato» con precios de amigos", () => {
  const base = { now, categories: ["Supermercado"], expenses: [] };
  const deal = { name: "Café molido natural 250 g", unit: "ud", price: 239, merchantName: "MercaHuerta", friends: 2, myPrice: 279, myMerchantName: "SuperAhorro" };

  it("responde con lo que vieron tus amigos si es más barato", async () => {
    const { answerQuestion } = await import("./ask");
    const a = answerQuestion("¿dónde compro más barato el café?", { ...base, prices: [], friendDeals: [deal] });
    expect(a.title).toBe("Café molido natural 250 g: en MercaHuerta");
    expect(a.href).toBe("/amigos");
    expect(a.rows?.[0].label).toMatch(/2 amigos/);
  });

  it("si tú ya lo compras más barato, se queda tu tienda y añade la de tus amigos", async () => {
    const { answerQuestion } = await import("./ask");
    const prices = [{ name: "Café molido natural 250 g", unit: "ud", offers: [{ merchantName: "FrescoMarket", lastPrice: 229 }, { merchantName: "SuperAhorro", lastPrice: 279 }] }];
    const a = answerQuestion("¿dónde compro más barato el café?", { ...base, prices, friendDeals: [deal] });
    expect(a.title).toMatch(/FrescoMarket/);
    expect(a.rows).toHaveLength(3);
  });
});
