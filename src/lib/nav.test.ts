import { describe, expect, it } from "vitest";
import { SEARCH_PAGES, SECTIONS, sectionFor } from "./nav";
import { matches, parseFilters, toQuery } from "./domain/invoiceFilters";

describe("mapa de la app", () => {
  it("cada ruta pertenece a una sola sección y la pestaña más específica gana", () => {
    expect(sectionFor("/")?.section.key).toBe("inicio");
    expect(sectionFor("/gastos/abc")?.tab?.label).toBe("Gastos");
    expect(sectionFor("/ingresos")?.section.key).toBe("dinero");
    expect(sectionFor("/amigos")?.tab?.label).toBe("Amigos");
    expect(sectionFor("/reclamaciones/xyz")?.section.key).toBe("ahorrar");
    expect(sectionFor("/garantias")?.section.key).toBe("papeles");
    expect(sectionFor("/metas")?.section.key).toBe("planificar");
    expect(sectionFor("/subir")).toBeNull();
  });

  it("no repite páginas y cada sección tiene una portada que es una de sus pestañas", () => {
    const hrefs = SECTIONS.flatMap((s) => s.tabs.map((t) => t.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const s of SECTIONS.slice(1)) expect(s.tabs.map((t) => t.href)).toContain(s.href);
    expect(SEARCH_PAGES.some((p) => p.href === "/subir")).toBe(true);
  });
});

describe("filtro por cuenta", () => {
  const base = { supplierName: "X", supplierKey: "k", supplierTaxId: null, invoiceNumber: null, fileName: "x.pdf", issueDate: new Date("2026-12-01"), totalAmount: 100, category: "Otros", status: "OK", docType: "TICKET", paymentMethod: "Tarjeta", shared: false, errorCount: 0, warningCount: 0 };
  it("filtra por cuenta y por «sin cuenta», y se conserva en la URL", () => {
    const f = parseFilters({ cuenta: "acc1" });
    expect(matches({ ...base, accountId: "acc1" }, f)).toBe(true);
    expect(matches({ ...base, accountId: "acc2" }, f)).toBe(false);
    const none = parseFilters({ cuenta: "ninguna" });
    expect(matches({ ...base, accountId: null }, none)).toBe(true);
    expect(matches({ ...base, accountId: "acc1" }, none)).toBe(false);
    expect(toQuery(f)).toBe("?cuenta=acc1");
  });
});
