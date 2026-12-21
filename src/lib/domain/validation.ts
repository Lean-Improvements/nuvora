import { isValidSpanishTaxId } from "./taxId";
import type { ExtractedInvoice, ValidationIssue } from "./types";

/** Tipos de IVA vigentes en España (puntos básicos). */
export const STANDARD_VAT_RATES = [0, 400, 500, 1000, 2100];
/** Tolerancia de redondeo en céntimos (los tickets redondean línea a línea). */
const TOLERANCE = 2;
const LOW_CONFIDENCE = 0.8;

export type InvoiceFields = Pick<ExtractedInvoice, "supplierName" | "supplierTaxId" | "issueDate" | "baseAmount" | "vatRate" | "vatAmount" | "totalAmount"> & {
  confidence?: number | null;
  /** Importes de las líneas (IVA incluido), si el documento las trae. */
  lines?: { amount: number }[];
};

/** Calcula base × tipo, redondeado al céntimo. */
export function applyRate(base: number, rateBp: number): number {
  return Math.round((base * rateBp) / 10000);
}

/**
 * Comprueba un ticket o factura. Errores: faltan datos o las cuentas no salen (hay que revisar).
 * Avisos: algo raro pero posible (se aceptan al revisar).
 */
export function validateInvoice(inv: InvoiceFields, now = new Date()): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const required: [keyof InvoiceFields, string][] = [
    ["supplierName", "Comercio"],
    ["issueDate", "Fecha"],
    ["totalAmount", "Total"],
  ];
  for (const [field, label] of required) {
    const v = inv[field];
    if (v === null || v === undefined || v === "") {
      issues.push({ code: "MISSING_FIELD", severity: "error", field, message: `Falta el campo «${label}».` });
    }
  }

  // En tickets el NIF es opcional; si viene, debe ser válido.
  if (inv.supplierTaxId && !isValidSpanishTaxId(inv.supplierTaxId)) {
    issues.push({
      code: "INVALID_TAX_ID",
      severity: "warning",
      field: "supplierTaxId",
      message: `El NIF/CIF «${inv.supplierTaxId}» no tiene un formato o dígito de control válido.`,
    });
  }

  if (inv.issueDate && inv.issueDate.getTime() > now.getTime()) {
    issues.push({ code: "FUTURE_DATE", severity: "warning", field: "issueDate", message: "La fecha es posterior a hoy." });
  }

  if (inv.vatRate != null && !STANDARD_VAT_RATES.includes(inv.vatRate)) {
    issues.push({ code: "UNUSUAL_VAT_RATE", severity: "warning", field: "vatRate", message: `Tipo de IVA poco habitual: ${inv.vatRate / 100} %.` });
  }

  if (inv.baseAmount != null && inv.vatRate != null && inv.vatAmount != null) {
    const expected = applyRate(inv.baseAmount, inv.vatRate);
    const diff = inv.vatAmount - expected;
    if (Math.abs(diff) > TOLERANCE) {
      issues.push({
        code: "VAT_MISMATCH",
        severity: "error",
        field: "vatAmount",
        difference: diff,
        message: `El IVA no corresponde a la base: el ${inv.vatRate / 100} % de ${formatCents(inv.baseAmount)} son ${formatCents(expected)}.`,
      });
    }
  }

  if (inv.baseAmount != null && inv.vatAmount != null && inv.totalAmount != null) {
    const expected = inv.baseAmount + inv.vatAmount;
    const diff = inv.totalAmount - expected;
    if (Math.abs(diff) > TOLERANCE) {
      issues.push({
        code: "TOTAL_MISMATCH",
        severity: "error",
        field: "totalAmount",
        difference: diff,
        message: `El total no cuadra: base + IVA = ${formatCents(expected)} (diferencia ${formatCents(diff, true)}).`,
      });
    }
  }

  // En un ticket, lo normal es que la suma de los productos sea el total cobrado.
  if (inv.lines && inv.lines.length > 0 && inv.totalAmount != null) {
    const sum = inv.lines.reduce((s, l) => s + l.amount, 0);
    const diff = inv.totalAmount - sum;
    if (Math.abs(diff) > TOLERANCE) {
      issues.push({
        code: "LINES_MISMATCH",
        severity: "error",
        field: "totalAmount",
        difference: diff,
        message:
          diff > 0
            ? `Te han cobrado ${formatCents(diff)} de más: los productos suman ${formatCents(sum)} y el total es ${formatCents(inv.totalAmount)}.`
            : `Los productos suman ${formatCents(sum)} pero el total es ${formatCents(inv.totalAmount)} (${formatCents(diff, true)}).`,
      });
    }
  }

  if (inv.confidence != null && inv.confidence < LOW_CONFIDENCE) {
    issues.push({ code: "LOW_CONFIDENCE", severity: "warning", message: `Lectura con confianza baja (${Math.round(inv.confidence * 100)} %). Revisa los datos.` });
  }

  return issues;
}

export function hasBlockingIssues(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}

const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", useGrouping: "always" } as Intl.NumberFormatOptions);

export function formatCents(cents: number, signed = false): string {
  const s = eur.format(cents / 100);
  return signed && cents > 0 ? `+${s}` : s;
}
