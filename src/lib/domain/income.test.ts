import { describe, expect, it } from "vitest";
import { answerQuestion } from "./ask";
import { averageMonthlyIncome, monthlyFlow, recurringIncomes, savingsRate, untilPayday, yearIncome, type IncomeEntry } from "./income";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const nomina = (date: string, amount = 185000, extra: Partial<IncomeEntry> = {}): IncomeEntry => ({ date: d(date), amount, kind: "NOMINA", source: "Empresa Ejemplo S.L.", recurring: true, gross: 245000, withheld: 36000, ...extra });

describe("ingresos", () => {
  const now = d("2026-12-14");
  const incomes = [nomina("2026-10-28"), nomina("2026-11-28"), { date: d("2026-11-05"), amount: 4500, kind: "VENTA", source: "Bici vieja" }];
  const spends = [
    { date: d("2026-11-10"), amount: 60000 },
    { date: d("2026-11-30"), amount: 20000 },
    { date: d("2026-12-03"), amount: 30000 },
    { date: d("2026-12-20"), amount: 99999 }, // futuro: no cuenta
  ];

  it("ingresos, gastos y tasa de ahorro por mes", () => {
    const f = monthlyFlow(incomes, spends, now, 3);
    expect(f.map((x) => x.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(f[1]).toMatchObject({ income: 189500, spent: 80000, saved: 109500 });
    expect(f[1].rate).toBeCloseTo(109500 / 189500);
    expect(f[2]).toMatchObject({ income: 0, spent: 30000, saved: -30000, rate: null });
    expect(savingsRate(f)).toBeCloseTo((374500 - 110000) / 374500);
  });

  it("lo que te queda se cuenta desde la última nómina hasta la siguiente", () => {
    const p = untilPayday(incomes, spends, now);
    expect(p.payday).toBe(true);
    expect(p.since).toEqual(d("2026-11-28"));
    expect(p.nextPayday).toEqual(d("2026-12-28"));
    expect(p.income).toBe(185000);
    expect(p.spent).toBe(50000);
    expect(p.left).toBe(135000);
    expect(p.daysLeft).toBe(14);
    expect(p.perDay).toBe(Math.floor(135000 / 14));
    // 50.000 en 16 días → al mismo ritmo 14 días más.
    expect(p.projected).toBe(Math.round(135000 - (50000 / 16) * 14));
  });

  it("sin nóminas, cuenta el mes natural", () => {
    const p = untilPayday([{ date: d("2026-12-02"), amount: 10000, kind: "OTRO", source: "x" }], spends, now);
    expect(p.payday).toBe(false);
    expect(p.since).toEqual(d("2026-12-01"));
    expect(p.left).toBe(10000 - 30000);
    expect(p.perDay).toBe(0);
  });

  it("espera el siguiente ingreso periódico y avisa si se retrasa", () => {
    const r = recurringIncomes(incomes, now);
    expect(r).toHaveLength(1);
    expect(r[0].nextDate).toEqual(d("2026-12-28"));
    expect(r[0].late).toBe(false);
    expect(recurringIncomes(incomes, d("2027-01-02"))[0].late).toBe(true);
    // 31 de enero → 28 de febrero.
    expect(recurringIncomes([nomina("2027-01-31")], d("2027-02-01"))[0].nextDate).toEqual(d("2027-02-28"));
  });

  it("resumen del año para la renta e ingreso medio", () => {
    const y = yearIncome([...incomes, nomina("2026-06-20", 185000, { kind: "EXTRA", gross: null, recurring: false })], 2026);
    expect(y.net).toBe(185000 * 3 + 4500);
    expect(y.gross).toBe(245000 * 2);
    expect(y.withheld).toBe(36000 * 3);
    expect(y.missingGross).toBe(1);
    expect(y.byKind[0]).toEqual({ kind: "NOMINA", amount: 370000 });
    expect(averageMonthlyIncome(incomes, now, 3)).toBe(Math.round((185000 * 2 + 4500) / 3));
  });
});

describe("preguntas sobre ingresos", () => {
  const now = d("2026-12-14");
  const ctx = {
    now,
    categories: ["Supermercado", "Otros"],
    expenses: [
      { id: "a", date: d("2026-11-10"), merchantName: "Súper", category: "Supermercado", total: 60000, mine: 60000, lines: [] },
      { id: "b", date: d("2026-12-03"), merchantName: "Súper", category: "Supermercado", total: 30000, mine: 30000, lines: [] },
    ],
    incomes: [nomina("2026-10-28"), nomina("2026-11-28")],
  };

  it("cuánto me queda hasta la nómina", () => {
    const a = answerQuestion("¿Cuánto me queda hasta la nómina?", ctx);
    expect(a.ok).toBe(true);
    expect(a.amount).toBe(185000 - 30000);
  });

  it("cuánto ingresé y cuánto ahorré", () => {
    expect(answerQuestion("¿cuánto cobré el mes pasado?", ctx).amount).toBe(185000);
    expect(answerQuestion("¿cuánto he ingresado este año?", ctx).amount).toBe(370000);
    expect(answerQuestion("¿cuánto ahorré en noviembre?", ctx).amount).toBe(185000 - 60000);
  });

  it("las preguntas de gastos siguen respondiéndose como antes", () => {
    expect(answerQuestion("¿cuánto gasté en el súper este mes?", ctx).amount).toBe(30000);
  });
});
