import { STATUS_LABELS, type InvoiceStatus } from "@/lib/domain/types";

export function StatusChip({ status, large }: { status: string; large?: boolean }) {
  const s = status as InvoiceStatus;
  return <span className={`chip ${s}${large ? " lg" : ""}`}>{STATUS_LABELS[s] ?? status}</span>;
}
