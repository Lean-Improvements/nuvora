import type { InvoiceStatus, ValidationIssue } from "./types";
import { hasBlockingIssues } from "./validation";

/**
 * Duplicado → DUPLICATE. Errores → NEEDS_REVIEW. Solo avisos → NEEDS_REVIEW hasta que
 * el usuario los revise. Sin incidencias → OK.
 */
export function statusFor(issues: ValidationIssue[], duplicateOfId: string | null, reviewed: boolean): InvoiceStatus {
  if (duplicateOfId) return "DUPLICATE";
  if (hasBlockingIssues(issues)) return "NEEDS_REVIEW";
  if (issues.length > 0 && !reviewed) return "NEEDS_REVIEW";
  return "OK";
}
