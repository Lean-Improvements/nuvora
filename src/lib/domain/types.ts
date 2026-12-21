import type { PartyDetails } from "./party";

/**
 * Nuvora gestiona gastos personales: tickets de compra y facturas de particulares
 * (luz, móvil, seguros, suscripciones…). Internamente cada gasto sigue siendo un «Invoice».
 */

export const DOC_TYPES = ["TICKET", "FACTURA"] as const;
export type DocType = (typeof DOC_TYPES)[number];
export const DOC_TYPE_LABELS: Record<DocType, string> = { TICKET: "Ticket", FACTURA: "Factura" };

export const PAYMENT_METHODS = ["Tarjeta", "Efectivo", "Domiciliación", "Bizum", "Transferencia"] as const;

/** Datos que un extractor (OCR) devuelve de un ticket o factura. Importes en céntimos, tipos en puntos básicos. */
export interface ExtractedInvoice {
  docType: DocType;
  /** Comercio o empresa que cobra. */
  supplierName: string | null;
  supplierTaxId: string | null;
  /** Nº de ticket o de factura (los tickets a veces no lo traen). */
  invoiceNumber: string | null;
  issueDate: Date | null;
  /** Base, IVA y tipo: solo si el documento los desglosa (con varios tipos de IVA, vatRate es null). */
  baseAmount: number | null;
  vatRate: number | null;
  vatAmount: number | null;
  /** Lo que se pagó, IVA incluido. */
  totalAmount: number | null;
  currency: string;
  paymentMethod: string | null;
  /** Texto de las líneas, útil para clasificar. */
  lineDescriptions: string[];
  /** Productos o conceptos con su precio final (IVA incluido). Pueden faltar. */
  lines: ExtractedLine[];
  /** Confianza global de la lectura, de 0 a 1. */
  confidence: number;
  /** Datos del comercio (dirección, teléfono…). */
  supplierDetails: PartyDetails | null;
}

export interface ExtractedLine {
  code: string | null;
  description: string;
  quantity: number;
  unit: string;
  /** Precio por unidad, IVA incluido. */
  unitPrice: number | null;
  /** Importe de la línea, IVA incluido. */
  amount: number;
}

export interface InvoiceFile {
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface InvoiceExtractor {
  readonly name: string;
  extract(file: InvoiceFile): Promise<ExtractedInvoice>;
}

export type IssueSeverity = "error" | "warning";

export interface ValidationIssue {
  code:
    | "MISSING_FIELD"
    | "VAT_MISMATCH"
    | "TOTAL_MISMATCH"
    | "LINES_MISMATCH"
    | "UNUSUAL_VAT_RATE"
    | "INVALID_TAX_ID"
    | "FUTURE_DATE"
    | "LOW_CONFIDENCE";
  severity: IssueSeverity;
  message: string;
  field?: string;
  /** Diferencia en céntimos cuando aplica (positiva: te cobran de más). */
  difference?: number;
}

/** Revisar: algo no cuadra · Correcto: todo bien · Duplicado: ya lo tenías. */
export const INVOICE_STATUSES = ["NEEDS_REVIEW", "OK", "DUPLICATE"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  NEEDS_REVIEW: "Revisar",
  OK: "Correcto",
  DUPLICATE: "Duplicado",
};

export const CATEGORIES = [
  "Supermercado",
  "Restaurantes",
  "Transporte",
  "Hogar",
  "Telefonía e internet",
  "Salud",
  "Suscripciones",
  "Ocio",
  "Ropa",
  "Seguros",
  "Educación",
  "Tecnología",
  "Donativos",
  "Otros",
] as const;
export type Category = (typeof CATEGORIES)[number];
