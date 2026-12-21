import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ask } from "@/lib/premium";
import { normalizeText } from "@/lib/domain/article";
import { SEARCH_PAGES } from "@/lib/nav";

export const dynamic = "force-dynamic";

/**
 * Buscador y preguntas: devuelve las páginas, comercios y productos que coinciden y, si la
 * entiende, la respuesta a la pregunta.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ answer: null, hits: [] });
  const n = normalizeText(q);
  const words = n.split(" ").filter((w) => w.length >= 2);
  const matches = (s: string) => {
    const t = normalizeText(s);
    return words.length > 0 && words.every((w) => t.includes(w));
  };

  const pages = SEARCH_PAGES.filter((p) => matches(`${p.label} ${p.section} ${p.keywords}`)).map((p) => ({ type: "page" as const, label: p.label, hint: p.section, href: p.href }));
  const [companies, articles, merchantNames] = await Promise.all([
    prisma.company.findMany({ select: { id: true, name: true, defaultCategory: true } }),
    prisma.article.findMany({ select: { id: true, name: true, unitPrice: true } }),
    prisma.invoice.findMany({ where: { supplierId: null, supplierName: { not: null } }, distinct: ["supplierName"], select: { supplierName: true } }),
  ]);
  const merchants = [
    ...companies.filter((c) => matches(c.name)).map((c) => ({ type: "merchant" as const, label: c.name, hint: c.defaultCategory ?? "Comercio", href: `/comercios/${c.id}` })),
    ...merchantNames.filter((m) => matches(m.supplierName!)).map((m) => ({ type: "merchant" as const, label: m.supplierName!, hint: "Sin dar de alta", href: `/gastos?q=${encodeURIComponent(m.supplierName!)}` })),
  ];
  const products = articles.filter((a) => matches(a.name)).map((a) => ({ type: "product" as const, label: a.name, hint: "Producto", href: `/productos/${a.id}` }));

  const looksLikeQuestion = /[¿?]|^(cuant|donde|que |cual|en que|me deben|debo)/i.test(normalizeText(q)) || /^(¿)/.test(q);
  const answer = looksLikeQuestion || (pages.length + merchants.length + products.length === 0 && words.length >= 2) ? await ask(q) : null;

  return NextResponse.json({
    answer: answer && answer.ok ? answer : null,
    hits: [...pages.slice(0, 5), ...merchants.slice(0, 4), ...products.slice(0, 4), { type: "search" as const, label: `Buscar «${q}» en tus gastos`, hint: "Gastos", href: `/gastos?q=${encodeURIComponent(q)}` }],
  });
}
