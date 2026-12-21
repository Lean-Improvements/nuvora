import { describe, expect, it } from "vitest";
import { formatIban, isValidIban, spanishIban } from "./domain/iban";
import { fillEmpty, validateCompany } from "./domain/party";
import { articleMatchKey, articleNameFromLine, productKey, validateArticle } from "./domain/article";
import { HOLDER, MERCHANTS, merchantDetails } from "./extraction/mockParties";
import { buildDoc, TEMPLATES } from "./extraction/mockExtractor";
import { isValidSpanishTaxId } from "./domain/taxId";

describe("IBAN", () => {
  it("valida dígitos de control", () => {
    expect(isValidIban("ES91 2100 0418 4502 0005 1332")).toBe(true);
    expect(isValidIban("es9121000418450200051332")).toBe(true);
    expect(isValidIban("ES12 3456 7890 1234 5678 9012")).toBe(false);
    expect(isValidIban("ES91 2100 0418")).toBe(false);
  });
  it("genera IBAN españoles válidos y los formatea", () => {
    const iban = spanishIban("2085", "5200", "0330148211");
    expect(isValidIban(iban)).toBe(true);
    expect(formatIban(iban)).toMatch(/^ES\d{2}( \d{4}){5}$/);
  });
});

describe("validateCompany", () => {
  it("normaliza los datos y usa el NIF como clave", () => {
    const { data, errors } = validateCompany({ name: " SuperAhorro  Delicias ", taxId: "b-12345674", email: "A@B.ES", postalCode: "50 017" });
    expect(errors).toEqual({});
    expect(data).toMatchObject({ name: "SuperAhorro Delicias", taxId: "B12345674", key: "B12345674", email: "a@b.es", postalCode: "50017" });
  });
  it("sin NIF, la clave es el nombre", () => {
    const { data, errors } = validateCompany({ name: "Farmacia Plaza San Francisco" });
    expect(errors).toEqual({});
    expect(data).toMatchObject({ taxId: null, key: "n:farmacia plaza san francisco" });
  });
  it("señala cada campo con error", () => {
    const { errors } = validateCompany({ name: "", taxId: "B12345678", iban: "ES00 1234", email: "x@", postalCode: "123" });
    expect(Object.keys(errors).sort()).toEqual(["email", "iban", "name", "postalCode", "taxId"]);
  });
  it("fillEmpty solo rellena lo que falta", () => {
    expect(fillEmpty<Record<string, string | null>>({ email: "a@b.es", phone: null, city: "" }, { email: "otro@b.es", phone: "976 000 000", city: "Zaragoza" })).toEqual({
      phone: "976 000 000",
      city: "Zaragoza",
    });
  });
});

describe("productos", () => {
  it("quita la cantidad del nombre", () => {
    expect(articleNameFromLine("Leche entera 1 L (6)")).toBe("Leche entera 1 L");
    expect(articleNameFromLine("Gasolina sin plomo 95 (38,5 l)")).toBe("Gasolina sin plomo 95");
  });
  it("reconoce el mismo producto del mismo comercio aunque cambie la cantidad", () => {
    expect(articleMatchKey("n:superahorro", null, "Leche entera 1 L (6)")).toBe(articleMatchKey("n:superahorro", null, "LECHE ENTERA 1 L (4)"));
    expect(articleMatchKey("n:superahorro", null, "Leche entera 1 L")).not.toBe(articleMatchKey("n:frescomarket", null, "Leche entera 1 L"));
    expect(articleMatchKey("B12345674", "pr-001", "x")).toBe(articleMatchKey("B12345674", "PR-001", "y"));
  });
  it("compara entre tiendas por nombre y unidad", () => {
    expect(productKey("Leche entera 1 L", "ud")).toBe(productKey("leche ENTERA 1 l", "ud"));
    expect(productKey("Plátanos", "kg")).not.toBe(productKey("Plátanos", "ud"));
  });
  it("valida el producto", () => {
    expect(validateArticle({ name: "", unitPrice: -5 }).errors).toMatchObject({ name: expect.any(String), unitPrice: expect.any(String) });
    expect(validateArticle({ name: " Café molido ", code: "cf-1", merchantKey: "B12345674" }).data).toMatchObject({ name: "Café molido", code: "CF-1", unit: "ud", merchantKey: "B12345674" });
    expect(validateArticle({ name: "Energía", unit: "kWh" }).errors).toEqual({});
  });
});

describe("comercios simulados", () => {
  it("son ficticios y con NIF válido (salvo los tickets que no lo traen)", () => {
    for (const [id, m] of Object.entries(MERCHANTS)) if (m.taxId) expect(isValidSpanishTaxId(m.taxId), id).toBe(true);
  });
  it("solo los recibos domiciliados traen IBAN, y es válido", () => {
    for (const [id, m] of Object.entries(MERCHANTS)) {
      const d = merchantDetails(m);
      if ("bills" in m && m.bills) expect(isValidIban(d.iban!), id).toBe(true);
      else expect(d.iban, id).toBeNull();
    }
  });
  it("el titular de las facturas no es una persona real conocida", () => {
    expect(HOLDER.name).toBe("Alex García López");
  });
  it("todos los documentos de ejemplo tienen comercio, fecha y total", () => {
    for (const t of TEMPLATES) expect(buildDoc(t), t.key).toMatchObject({ supplierName: expect.any(String), issueDate: expect.any(Date), totalAmount: expect.any(Number) });
  });
});
