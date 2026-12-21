import { listInvoices } from "@/lib/invoiceList";
import { parseFilters } from "@/lib/domain/invoiceFilters";
import { DOC_TYPE_LABELS, STATUS_LABELS, type DocType, type InvoiceStatus } from "@/lib/domain/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** CSV con los gastos que cumplen los filtros de la URL. Separador «;» y coma decimal: se abre bien en Excel en español. */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const sp: Record<string, string[]> = {};
  for (const [k, v] of params) (sp[k] ??= []).push(v);
  const { all } = await listInvoices(parseFilters(sp));

  const cell = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const money = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
  const date = (d: Date | null) => (d ? d.toISOString().slice(0, 10).split("-").reverse().join("/") : "");

  const header = ["Fecha", "Comercio", "NIF", "Documento", "Nº", "Categoría", "Forma de pago", "Total", "Tu parte", "Compartido", "Estado", "Errores", "Avisos"];
  const rows = all.map((i) => [
    date(i.issueDate),
    i.supplierName,
    i.supplierTaxId,
    DOC_TYPE_LABELS[i.docType as DocType] ?? i.docType,
    i.invoiceNumber,
    i.category,
    i.paymentMethod,
    money(i.totalAmount),
    money(i.myAmount),
    i.shared ? "Sí" : "No",
    STATUS_LABELS[i.status as InvoiceStatus] ?? i.status,
    i.errorCount,
    i.warningCount,
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
  const today = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gastos-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
