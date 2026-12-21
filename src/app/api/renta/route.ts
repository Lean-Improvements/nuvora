import { taxData } from "@/lib/premium";

export const dynamic = "force-dynamic";

const csv = (v: string) => (/[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Gastos que pueden desgravar de un año, en CSV para Excel. */
export async function GET(req: Request) {
  const year = Number(new URL(req.url).searchParams.get("year")) || new Date().getUTCFullYear();
  const r = await taxData(year);
  const rows = [["Apartado", "Ámbito", "Fecha", "Comercio o entidad", "Importe (tu parte)"]];
  for (const g of r.groups)
    for (const e of g.items) rows.push([g.rule.label, g.rule.scope, e.date.toISOString().slice(0, 10), e.merchantName, (e.amount / 100).toFixed(2).replace(".", ",")]);
  const body = "﻿" + rows.map((r) => r.map(csv).join(";")).join("\r\n");
  return new Response(body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="nuvora-renta-${year}.csv"` },
  });
}
