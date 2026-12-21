export interface DuplicateCandidate {
  id: string;
  /** Clave del comercio (ver merchantKey): NIF o nombre normalizado. */
  supplierKey: string | null;
  invoiceNumber: string | null;
  totalAmount: number | null;
  issueDate: Date | null;
  contentHash: string;
}

export type DuplicateReason = "SAME_FILE" | "SAME_NUMBER" | "SAME_AMOUNT_AND_DATE";

export function normalizeInvoiceNumber(n: string): string {
  // "T-1210/0457", "T 1210-457" y "t1210/457" se consideran el mismo número.
  const tokens = n.toUpperCase().match(/[A-Z]+|\d+/g) ?? [];
  return tokens.map((t) => (/^\d+$/.test(t) ? String(Number(t)) : t)).join("-");
}

/**
 * Busca entre los gastos existentes uno que sea el mismo que `inv` (un ticket subido dos
 * veces, o un cargo repetido). Orden de fuerza: mismo fichero > mismo comercio y número >
 * mismo comercio, importe y día.
 */
export function findDuplicate(inv: Omit<DuplicateCandidate, "id">, existing: DuplicateCandidate[]): { id: string; reason: DuplicateReason } | null {
  const byFile = existing.find((e) => e.contentHash === inv.contentHash);
  if (byFile) return { id: byFile.id, reason: "SAME_FILE" };

  if (!inv.supplierKey) return null;
  const sameMerchant = existing.filter((e) => e.supplierKey === inv.supplierKey);

  if (inv.invoiceNumber) {
    const num = normalizeInvoiceNumber(inv.invoiceNumber);
    const byNumber = sameMerchant.find((e) => e.invoiceNumber && normalizeInvoiceNumber(e.invoiceNumber) === num);
    if (byNumber) return { id: byNumber.id, reason: "SAME_NUMBER" };
  }

  if (inv.totalAmount !== null && inv.issueDate) {
    const day = inv.issueDate.toISOString().slice(0, 10);
    const byAmount = sameMerchant.find((e) => e.totalAmount === inv.totalAmount && e.issueDate?.toISOString().slice(0, 10) === day);
    if (byAmount) return { id: byAmount.id, reason: "SAME_AMOUNT_AND_DATE" };
  }

  return null;
}

export const DUPLICATE_REASON_LABELS: Record<DuplicateReason, string> = {
  SAME_FILE: "Es el mismo documento",
  SAME_NUMBER: "Mismo comercio y número de ticket",
  SAME_AMOUNT_AND_DATE: "Mismo comercio, importe y día: posible cargo repetido",
};
