import { createHash } from "node:crypto";
import type { DocType, ExtractedInvoice, ExtractedLine, InvoiceExtractor, InvoiceFile } from "../domain/types";
import { MERCHANTS, merchantDetails, type MerchantId } from "./mockParties";

/**
 * Lector simulado de tickets y facturas. No lee el documento: devuelve datos de ejemplo de
 * forma determinista, para construir y probar el resto de la app.
 *
 * - Si el nombre del fichero contiene la clave de una plantilla (p. ej. «superahorro»),
 *   devuelve exactamente ese documento.
 * - Si no, elige una plantilla según el contenido y varía fecha, número e importes.
 *
 * Se sustituirá por un lector real (Claude API, Azure Document Intelligence…) con la misma interfaz.
 */

/** Producto: descripción, cantidad, unidad y precio por unidad con IVA (céntimos). */
export type Item = [description: string, quantity: number, unit: string, unitPrice: number];

export interface DocSpec {
  merchant: MerchantId;
  /** Por defecto: FACTURA para compañías de recibos, TICKET para el resto. */
  docType?: DocType;
  number?: string | null;
  date: string; // AAAA-MM-DD
  payment?: string;
  items: Item[];
  /** Tipo de IVA único (facturas). Los tickets con varios tipos lo dejan sin desglosar. */
  vatRate?: number | null;
  /** Céntimos de más en el total (error del comercio). */
  totalError?: number;
  /** Céntimos de más en el IVA (y por tanto en el total). */
  vatError?: number;
  confidence?: number;
  /** El documento no trae NIF aunque el comercio lo tenga (tickets simplificados). */
  hideTaxId?: boolean;
  /** NIF mal impreso en el documento. */
  taxIdOverride?: string;
}

/** Plantillas: `set` dice a qué conjunto pertenece (seed se carga en la app; el resto son ficheros para subir). */
export interface Template extends DocSpec {
  key: string;
  set: "seed" | "demo" | "samples" | "manual";
}

/** Construye lo que «leería» el OCR de un documento descrito con DocSpec. */
export function buildDoc(spec: DocSpec): ExtractedInvoice {
  const m = MERCHANTS[spec.merchant];
  const docType: DocType = spec.docType ?? (("bills" in m && m.bills) || ("invoices" in m && m.invoices) ? "FACTURA" : "TICKET");
  const lines: ExtractedLine[] = spec.items.map(([description, quantity, unit, unitPrice]) => ({
    code: null,
    description,
    quantity,
    unit,
    unitPrice,
    amount: Math.round(quantity * unitPrice),
  }));
  const sum = lines.reduce((s, l) => s + l.amount, 0);
  const vatRate = spec.vatRate !== undefined ? spec.vatRate : docType === "FACTURA" ? 2100 : null;
  let baseAmount: number | null = null;
  let vatAmount: number | null = null;
  if (vatRate != null) {
    // Precios con IVA incluido: la base sale de la suma (puede diferir un céntimo por redondeo).
    baseAmount = Math.round(sum / (1 + vatRate / 10000));
    vatAmount = sum - baseAmount + (spec.vatError ?? 0);
  }
  const totalAmount = (vatRate != null ? baseAmount! + vatAmount! : sum) + (spec.totalError ?? 0);
  return {
    docType,
    supplierName: m.name,
    supplierTaxId: spec.taxIdOverride ?? (spec.hideTaxId ? null : m.taxId),
    invoiceNumber: spec.number ?? null,
    issueDate: new Date(`${spec.date}T00:00:00Z`),
    baseAmount,
    vatRate,
    vatAmount,
    totalAmount,
    currency: "EUR",
    paymentMethod: spec.payment ?? (docType === "FACTURA" ? "Domiciliación" : "Tarjeta"),
    lineDescriptions: lines.map((l) => l.description),
    lines,
    confidence: spec.confidence ?? 0.96,
    supplierDetails: merchantDetails(m),
  };
}

// ── Productos con nombre fijo: el mismo nombre en distintos súper permite compararlos ──
const P = {
  leche: "Leche entera 1 L",
  pan: "Pan de molde integral",
  aceite: "Aceite de oliva virgen extra 1 L",
  huevos: "Huevos camperos docena",
  platanos: "Plátanos de Canarias",
  cafe: "Café molido natural 250 g",
  yogur: "Yogur natural pack 4",
  tomate: "Tomate triturado 400 g",
  pollo: "Pechuga de pollo",
  arroz: "Arroz redondo 1 kg",
  detergente: "Detergente líquido 40 lavados",
  papel: "Papel higiénico 12 rollos",
};
export const PRODUCTS = P;

export const TEMPLATES: Template[] = [
  // ── Diciembre de 2026: se cargan con el seed ──
  {
    key: "superahorro",
    set: "seed",
    merchant: "superahorro",
    number: "T-1210-0457",
    date: "2026-12-10",
    items: [
      [P.leche, 6, "ud", 99],
      [P.pan, 1, "ud", 149],
      [P.aceite, 1, "ud", 925],
      [P.huevos, 1, "ud", 259],
      [P.platanos, 1.2, "kg", 199],
      [P.cafe, 1, "ud", 345],
      [P.yogur, 1, "ud", 185],
      [P.detergente, 1, "ud", 795],
      [P.papel, 1, "ud", 545],
    ],
  },
  {
    key: "frescomarket",
    set: "seed",
    merchant: "frescomarket",
    number: "FM-26-88120",
    date: "2026-12-06",
    items: [
      [P.leche, 6, "ud", 85],
      [P.aceite, 1, "ud", 795],
      [P.cafe, 1, "ud", 295],
      [P.tomate, 3, "ud", 75],
      [P.arroz, 1, "ud", 139],
      [P.pollo, 0.85, "kg", 690],
    ],
  },
  { key: "gasolinera", set: "seed", merchant: "gasolinera", number: "E3-118204", date: "2026-12-08", items: [["Gasolina sin plomo 95", 38.5, "l", 159]] },
  {
    key: "farmacia",
    set: "seed",
    merchant: "farmacia",
    date: "2026-12-04",
    confidence: 0.72, // ticket arrugado
    items: [
      ["Ibuprofeno 600 mg 40 comprimidos", 1, "ud", 250],
      ["Vitamina C efervescente", 1, "ud", 690],
      ["Crema hidratante facial", 1, "ud", 1295],
    ],
  },
  {
    key: "taberna",
    set: "seed",
    merchant: "taberna",
    number: "M12-0391",
    date: "2026-12-07",
    totalError: 200, // te cobran 2,00 € de más
    items: [
      ["Menú del día", 2, "ud", 1350],
      ["Café con leche", 2, "ud", 160],
    ],
  },
  { key: "luzaragon", set: "seed", merchant: "luz", number: "LA-2026-118833", date: "2026-12-01", items: [["Término de potencia", 1, "ud", 1542], ["Energía consumida noviembre", 238, "kWh", 19], ["Impuesto eléctrico", 1, "ud", 313], ["Alquiler de contador", 1, "ud", 98]] },
  { key: "movilnet", set: "seed", merchant: "movil", number: "MN-1226-55021", date: "2026-12-01", items: [["Tarifa Ilimitada 50 GB", 1, "mes", 2900]] },
  { key: "streamflix", set: "seed", merchant: "streamflix", number: "SF-ES-2612-7781", date: "2026-12-03", payment: "Tarjeta", items: [["Suscripción Premium", 1, "mes", 1399]] },
  { key: "cinemax", set: "seed", merchant: "cinemax", number: "CMX-2612-40017", date: "2026-12-05", payment: "Tarjeta", items: [["Suscripción mensual", 1, "mes", 999]] },
  { key: "sonicmusic", set: "seed", merchant: "sonicmusic", number: "SM-26120233", date: "2026-12-02", payment: "Tarjeta", items: [["Plan individual", 1, "mes", 1099]] },
  { key: "gymfit", set: "seed", merchant: "gym", number: "GF-1226-0912", date: "2026-12-01", items: [["Cuota mensual", 1, "mes", 3990]] },
  { key: "vidaplus", set: "seed", merchant: "seguro", number: "VP-H-2026-30118", date: "2026-11-15", vatRate: 0, items: [["Seguro de hogar anual", 1, "ud", 28640]] },
  { key: "modaurbana", set: "seed", merchant: "ropa", number: "MU-0912", date: "2026-12-09", items: [["Camiseta básica algodón", 1, "ud", 1995], ["Vaqueros slim", 1, "ud", 3995]] },

  // ── demo-facturas: para enseñar en la demo (no se cargan) ──
  {
    key: "compra-semanal",
    set: "demo",
    merchant: "superahorro",
    number: "T-1213-0612",
    date: "2026-12-13",
    items: [
      [P.leche, 6, "ud", 99],
      [P.aceite, 2, "ud", 945],
      [P.huevos, 1, "ud", 265],
      [P.cafe, 2, "ud", 355],
      [P.tomate, 4, "ud", 89],
      [P.arroz, 1, "ud", 169],
    ],
  },
  { key: "oferta-fresco", set: "demo", merchant: "frescomarket", number: "FM-26-89307", date: "2026-12-12", items: [[P.aceite, 2, "ud", 789], [P.cafe, 2, "ud", 289], [P.huevos, 1, "ud", 219], [P.papel, 1, "ud", 459]] },
  { key: "aspiradora", set: "demo", merchant: "electro", number: "EC-26-004417", date: "2026-12-13", items: [["Aspiradora escoba sin cable", 1, "ud", 18990], ["Filtro de repuesto", 1, "ud", 1290]] },
  { key: "repostaje", set: "demo", merchant: "gasolinera", number: "E1-118977", date: "2026-12-11", items: [["Gasolina sin plomo 95", 42.1, "l", 157]] },
  { key: "pizzeria", set: "demo", merchant: "pizzeria", number: "PB-2026-1543", date: "2026-12-12", items: [["Pizza margarita", 1, "ud", 1150], ["Pizza cuatro quesos", 1, "ud", 1350], ["Refresco", 2, "ud", 260], ["Tiramisú", 1, "ud", 550]] },
  { key: "asador", set: "demo", merchant: "asador", number: "AR-77812", date: "2026-12-13", totalError: 350, items: [["Chuletón 500 g", 1, "ud", 2800], ["Ensalada mixta", 1, "ud", 850], ["Vino de la casa", 1, "ud", 1200], ["Agua mineral", 2, "ud", 250]] },
  { key: "aguas", set: "demo", merchant: "aguas", number: "AE-T4-2026-55190", date: "2026-12-10", vatRate: 1000, items: [["Consumo de agua 4.º trimestre", 24, "m³", 145], ["Cuota de servicio", 1, "ud", 1180], ["Saneamiento", 1, "ud", 920]] },
  { key: "palafox", set: "demo", merchant: "cine", number: "CP-55109", date: "2026-12-13", items: [["Entrada general", 2, "ud", 850], ["Palomitas grandes", 1, "ud", 650]] },
  { key: "botiquin", set: "demo", merchant: "farmacia", date: "2026-12-11", confidence: 0.84, items: [["Paracetamol 1 g 40 comprimidos", 1, "ud", 290], ["Tiritas surtidas", 1, "ud", 395], ["Suero fisiológico", 1, "ud", 450]] },
  { key: "material-escolar", set: "demo", merchant: "libreria", number: "LG-3302", date: "2026-12-12", vatRate: 2100, docType: "TICKET", items: [["Cuaderno A4 cuadrícula", 4, "ud", 245], ["Estuche escolar", 1, "ud", 895], ["Calculadora científica", 1, "ud", 1495]] },

  // ── samples: un ejemplo por formato ──
  { key: "muestra-super", set: "samples", merchant: "frescomarket", number: "FM-26-71002", date: "2026-11-20", items: [[P.leche, 6, "ud", 85], [P.pan, 2, "ud", 125], [P.yogur, 1, "ud", 169]] },
  { key: "muestra-parking", set: "samples", merchant: "parking", number: "PZ-20261121-55", date: "2026-11-21", items: [["Estacionamiento 2 h 15 min", 1, "ud", 545]] },
  { key: "muestra-luz", set: "samples", merchant: "luz", number: "LA-2026-099120", date: "2026-10-02", items: [["Término de potencia", 1, "ud", 1542], ["Energía consumida septiembre", 201, "kWh", 18]] },
  { key: "muestra-ropa", set: "samples", merchant: "ropa", number: "MU-0771", date: "2026-11-18", items: [["Jersey de lana", 1, "ud", 4995]] },
  { key: "muestra-escaneo", set: "samples", merchant: "taberna", number: "M11-0255", date: "2026-11-15", confidence: 0.75, items: [["Ración de croquetas", 1, "ud", 950], ["Caña", 2, "ud", 220]] },

  // ── pruebas-manuales: un caso por comprobación ──
  { key: "caso-correcto", set: "manual", merchant: "superahorro", number: "T-1201-0101", date: "2026-12-01", items: [[P.pan, 1, "ud", 149], [P.arroz, 2, "ud", 159]] },
  { key: "caso-cobro-de-mas", set: "manual", merchant: "pizzeria", number: "PB-2026-1490", date: "2026-12-05", totalError: 500, items: [["Pizza barbacoa", 2, "ud", 1250]] },
  { key: "caso-iva-mal", set: "manual", merchant: "movil", number: "MN-ERR-0001", date: "2026-11-01", vatError: 300, items: [["Fibra 600 Mb", 1, "mes", 3500]] },
  { key: "caso-nif-mal", set: "manual", merchant: "parking", number: "PZ-20261202-12", date: "2026-12-02", taxIdOverride: "B50181812", items: [["Estacionamiento 1 h", 1, "ud", 295]] },
  { key: "caso-fecha-futura", set: "manual", merchant: "cine", number: "CP-60001", date: "2026-12-31", items: [["Entrada Nochevieja", 2, "ud", 1500]] },
  { key: "caso-sin-nif", set: "manual", merchant: "farmacia", date: "2026-12-09", items: [["Jarabe para la tos", 1, "ud", 785]] },
  { key: "caso-borroso", set: "manual", merchant: "gasolinera", number: "E2-117001", date: "2026-11-28", confidence: 0.61, items: [["Gasóleo A", 30.2, "l", 149]] },
];

/** Plantillas que carga el seed y que se eligen por contenido. */
export const SEED_TEMPLATES = TEMPLATES.filter((t) => t.set === "seed");

/** Compatibilidad con los scripts: construye el documento de una plantilla. */
export function buildFromTemplate(t: Template): ExtractedInvoice {
  return buildDoc(t);
}

export class MockExtractor implements InvoiceExtractor {
  readonly name = "mock";

  async extract(file: InvoiceFile): Promise<ExtractedInvoice> {
    const lower = file.name.toLowerCase();
    const named = TEMPLATES.find((t) => lower.includes(t.key));
    if (named) return buildDoc(named);

    // Sin clave en el nombre: una plantilla del seed elegida por el contenido, con otra fecha, número e importes.
    const hash = createHash("sha256").update(file.bytes).digest();
    const tpl = SEED_TEMPLATES[hash[0] % SEED_TEMPLATES.length];
    const day = (hash[3] % 12) + 1;
    const factor = 0.8 + (hash[4] / 255) * 0.4; // 0,8× – 1,2×
    return buildDoc({
      ...tpl,
      number: tpl.number ? `${tpl.number.split("-")[0]}-${hash.readUInt16BE(1)}` : null,
      date: `2026-12-${String(day).padStart(2, "0")}`,
      items: tpl.items.map(([d, q, u, p]) => [d, q, u, Math.round(p * factor)]),
    });
  }
}
