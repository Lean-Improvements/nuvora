import { describe, expect, it } from "vitest";
import { categorize } from "./categorize";
import { detectMimeType } from "./fileType";
import { findDuplicate, normalizeInvoiceNumber, type DuplicateCandidate } from "./duplicates";
import { statusFor } from "./status";
import { isValidSpanishTaxId } from "./taxId";
import { validateInvoice, type InvoiceFields } from "./validation";
import { merchantKey } from "./party";
import { buildDoc, MockExtractor, TEMPLATES } from "../extraction/mockExtractor";

const now = new Date("2026-12-14T00:00:00Z");

/** Ticket de súper: IVA incluido, sin desglose. */
const ticket: InvoiceFields = {
  supplierName: "SuperAhorro Delicias",
  supplierTaxId: null,
  issueDate: new Date("2026-12-10T00:00:00Z"),
  baseAmount: null,
  vatRate: null,
  vatAmount: null,
  totalAmount: 1544,
  lines: [{ amount: 594 }, { amount: 925 }, { amount: 25 }],
};
/** Factura de luz: base + IVA = total. */
const factura: InvoiceFields = {
  supplierName: "Luz Aragón Energía S.A.",
  supplierTaxId: "A50123454",
  issueDate: new Date("2026-12-02T00:00:00Z"),
  baseAmount: 5000,
  vatRate: 2100,
  vatAmount: 1050,
  totalAmount: 6050,
};

describe("isValidSpanishTaxId", () => {
  it.each(["B12345674", "A50123454", "12345678Z", "X1234567L", "b-12345674", "ES B12345674"])("acepta %s", (id) =>
    expect(isValidSpanishTaxId(id)).toBe(true),
  );
  it.each(["B12345678", "12345678A", "X1234567A", "ABC", ""])("rechaza %s", (id) => expect(isValidSpanishTaxId(id)).toBe(false));
});

describe("validateInvoice", () => {
  it("un ticket sin NIF ni desglose de IVA es correcto si los productos suman el total", () => {
    expect(validateInvoice(ticket, now)).toEqual([]);
  });

  it("detecta que te cobraron de más en un ticket", () => {
    const issues = validateInvoice({ ...ticket, totalAmount: 2044 }, now);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: "LINES_MISMATCH", severity: "error", difference: 500 });
    expect(issues[0].message).toMatch(/de más/);
  });

  it("tolera dos céntimos de redondeo", () => {
    expect(validateInvoice({ ...ticket, totalAmount: 1546 }, now)).toEqual([]);
  });

  it("una factura es correcta si base + IVA = total", () => {
    expect(validateInvoice(factura, now)).toEqual([]);
  });

  it("detecta una cuota de IVA mal calculada", () => {
    const issues = validateInvoice({ ...factura, vatAmount: 1550, totalAmount: 6550 }, now);
    expect(issues.map((i) => i.code)).toEqual(["VAT_MISMATCH"]);
  });

  it("detecta un total que no cuadra con base + IVA", () => {
    const issues = validateInvoice({ ...factura, totalAmount: 6650 }, now);
    expect(issues[0]).toMatchObject({ code: "TOTAL_MISMATCH", severity: "error", difference: 600 });
  });

  it("solo exige comercio, fecha y total", () => {
    const issues = validateInvoice({ ...ticket, supplierName: null, issueDate: null, totalAmount: null, lines: [] }, now);
    expect(issues.filter((i) => i.code === "MISSING_FIELD")).toHaveLength(3);
  });

  it("avisa de NIF no válido, tipo raro, fecha futura y baja confianza", () => {
    const issues = validateInvoice(
      { ...factura, supplierTaxId: "B12345678", vatRate: 1800, vatAmount: 900, totalAmount: 5900, issueDate: new Date("2027-01-01"), confidence: 0.6 },
      now,
    );
    expect(issues.map((i) => i.code).sort()).toEqual(["FUTURE_DATE", "INVALID_TAX_ID", "LOW_CONFIDENCE", "UNUSUAL_VAT_RATE"]);
    expect(issues.every((i) => i.severity === "warning")).toBe(true);
  });
});

describe("merchantKey", () => {
  it("usa el NIF si es válido y si no el nombre normalizado", () => {
    expect(merchantKey("Lo que sea", "b-12345674")).toBe("B12345674");
    expect(merchantKey("Farmacia Plaza San Francisco", null)).toBe(merchantKey("FARMACIA  plaza san francisco", "NIF-MAL"));
    expect(merchantKey(null, null)).toBeNull();
  });
});

describe("duplicados", () => {
  it("normaliza números escritos de forma distinta", () => {
    expect(normalizeInvoiceNumber("T-1210/0457")).toBe(normalizeInvoiceNumber("t 1210-457"));
    expect(normalizeInvoiceNumber("T-1210/0457")).not.toBe(normalizeInvoiceNumber("T-1210/0458"));
  });

  const existing: DuplicateCandidate[] = [
    { id: "a", supplierKey: "n:superahorro delicias", invoiceNumber: "T-889", totalAmount: 4120, issueDate: new Date("2026-12-03"), contentHash: "h1" },
  ];
  const incoming = { supplierKey: "n:superahorro delicias", invoiceNumber: "T 889", totalAmount: 4120, issueDate: new Date("2026-12-03"), contentHash: "h2" };

  it("detecta el mismo fichero", () => {
    expect(findDuplicate({ ...incoming, supplierKey: null, contentHash: "h1" }, existing)).toEqual({ id: "a", reason: "SAME_FILE" });
  });
  it("detecta mismo comercio y número", () => {
    expect(findDuplicate(incoming, existing)).toEqual({ id: "a", reason: "SAME_NUMBER" });
  });
  it("detecta mismo comercio, importe y fecha aunque el ticket no traiga número", () => {
    expect(findDuplicate({ ...incoming, invoiceNumber: null }, existing)).toEqual({ id: "a", reason: "SAME_AMOUNT_AND_DATE" });
  });
  it("no marca gastos de otro comercio", () => {
    expect(findDuplicate({ ...incoming, supplierKey: "n:frescomarket actur" }, existing)).toBeNull();
  });
});

describe("categorize", () => {
  it.each([
    ["SuperAhorro Delicias", "Supermercado"],
    ["FrescoMarket Actur", "Supermercado"],
    ["Estación de Servicio Cierzo", "Transporte"],
    ["Farmacia Plaza San Francisco", "Salud"],
    ["Taberna El Cierzo", "Restaurantes"],
    ["Luz Aragón Energía S.A.", "Hogar"],
    ["MóvilNet Telecom S.L.", "Telefonía e internet"],
    ["StreamFlix Iberia S.L.", "Suscripciones"],
    ["GymFit Romareda S.L.", "Suscripciones"],
    ["VidaPlus Seguros S.A.", "Seguros"],
    ["Moda Urbana Independencia", "Ropa"],
    ["Cines Palafox", "Ocio"],
    ["Tienda Cualquiera", "Otros"],
  ])("%s → %s", (name, cat) => expect(categorize(name)).toBe(cat));

  it("si el nombre no dice nada, usa los productos", () => {
    expect(categorize("Comercial Pérez", ["Gasolina sin plomo 95"])).toBe("Transporte");
    expect(categorize("Comercial Pérez", ["Ibuprofeno 600 mg"])).toBe("Salud");
  });

  it("el nombre del comercio manda sobre los productos", () => {
    expect(categorize("Farmacia Plaza San Francisco", ["Crema hidratante facial"])).toBe("Salud");
  });
});

describe("statusFor", () => {
  const warning = { code: "LOW_CONFIDENCE", severity: "warning", message: "" } as const;
  const error = { code: "LINES_MISMATCH", severity: "error", message: "" } as const;
  it("prioriza duplicado", () => expect(statusFor([], "x", true)).toBe("DUPLICATE"));
  it("los errores siempre requieren revisión", () => expect(statusFor([error], null, true)).toBe("NEEDS_REVIEW"));
  it("los avisos requieren revisión hasta confirmar", () => {
    expect(statusFor([warning], null, false)).toBe("NEEDS_REVIEW");
    expect(statusFor([warning], null, true)).toBe("OK");
  });
  it("sin incidencias queda correcto", () => expect(statusFor([], null, false)).toBe("OK"));
});

describe("documentos simulados", () => {
  const ex = new MockExtractor();
  it("devuelve la plantilla indicada en el nombre del fichero", async () => {
    const r = await ex.extract({ name: "Foto-ASADOR.jpg", mimeType: "image/jpeg", bytes: new Uint8Array([1]) });
    expect(r.supplierName).toMatch(/Asador/);
    expect(validateInvoice(r, now).map((i) => i.code)).toEqual(["LINES_MISMATCH"]);
  });
  it("es determinista para el mismo contenido", async () => {
    const f = { name: "scan.jpg", mimeType: "image/jpeg", bytes: new Uint8Array([9, 8, 7, 6, 5]) };
    expect(await ex.extract(f)).toEqual(await ex.extract(f));
  });
  it("solo las plantillas con error a propósito tienen errores", () => {
    for (const t of TEMPLATES) {
      const errors = validateInvoice(buildDoc(t), now).filter((i) => i.severity === "error");
      expect(errors.length > 0, t.key).toBe(!!(t.totalError || t.vatError));
    }
  });
  it("cantidad × precio = importe y los productos suman el total", () => {
    for (const t of TEMPLATES) {
      const inv = buildDoc(t);
      for (const l of inv.lines) expect(Math.round(l.quantity * l.unitPrice!), `${t.key}: ${l.description}`).toBe(l.amount);
      const sum = inv.lines.reduce((s, l) => s + l.amount, 0);
      expect(inv.totalAmount! - sum, t.key).toBe((t.totalError ?? 0) + (t.vatError ?? 0));
    }
  });
  it("las facturas desglosan base e IVA; los tickets con varios tipos, no", () => {
    expect(buildDoc(TEMPLATES.find((t) => t.key === "aguas")!)).toMatchObject({ docType: "FACTURA", vatRate: 1000 });
    expect(buildDoc(TEMPLATES.find((t) => t.key === "superahorro")!)).toMatchObject({ docType: "TICKET", vatRate: null, baseAmount: null });
  });
});

describe("detectMimeType", () => {
  const bytes = (head: number[] | string) =>
    new Uint8Array([...(typeof head === "string" ? Buffer.from(head, "latin1") : head), ...new Array(16).fill(0)]);
  it.each([
    ["%PDF-1.4\n", "application/pdf"],
    [[0xff, 0xd8, 0xff, 0xe0], "image/jpeg"],
    [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a], "image/png"],
    [[0x49, 0x49, 0x2a, 0x00], "image/tiff"],
    [[0x4d, 0x4d, 0x00, 0x2a], "image/tiff"],
    ["RIFF\x10\x00\x00\x00WEBPVP8 ", "image/webp"],
  ] as const)("reconoce %s", (head, type) => expect(detectMimeType(bytes(head as never))).toBe(type));

  it("rechaza texto aunque se llame .pdf y ficheros vacíos", () => {
    expect(detectMimeType(bytes("Hola, esto no es un ticket"))).toBeNull();
    expect(detectMimeType(new Uint8Array())).toBeNull();
  });
});
