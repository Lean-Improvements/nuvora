import Link from "next/link";
import { prisma } from "@/lib/db";
import { unknownMerchants } from "@/lib/companies";
import { normalizeText } from "@/lib/domain/article";
import { formatDate, formatMoney } from "@/lib/format";
import { Avatar, CategoryTag, companyColor } from "@/components/Supplier";
import { QuickCreateButton } from "@/components/CatalogForms";
import { BuildingIcon, PlusIcon, SearchIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function MerchantsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: rawQ } = await searchParams;
  const q = rawQ?.trim() ?? "";
  const [all, spend, unknown] = await Promise.all([
    prisma.company.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { articles: true } } } }),
    prisma.invoice.groupBy({
      by: ["supplierId"],
      where: { supplierId: { not: null }, status: { not: "DUPLICATE" } },
      _count: { _all: true },
      _sum: { totalAmount: true },
      _max: { issueDate: true },
    }),
    unknownMerchants(),
  ]);
  const needle = normalizeText(q);
  const merchants = all
    .filter((c) => !needle || normalizeText(`${c.name} ${c.taxId ?? ""} ${c.city ?? ""} ${c.defaultCategory ?? ""}`).includes(needle))
    .map((c) => {
      const s = spend.find((g) => g.supplierId === c.id);
      return { ...c, count: s?._count._all ?? 0, total: s?._sum.totalAmount ?? 0, last: s?._max.issueDate ?? null };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Comercios</span>
          <h1>Dónde gastas</h1>
          <p className="sub">Supermercados, restaurantes, compañías de luz o de móvil… Se dan de alta solos desde tus tickets, con los datos ya leídos.</p>
        </div>
        <Link className="btn" href="/comercios/nuevo">
          <PlusIcon /> Nuevo comercio
        </Link>
      </div>

      {unknown.length > 0 && (
        <section className="detect-card fade-in" aria-labelledby="detected-title">
          <div className="card-head">
            <div>
              <h2 id="detected-title">Nuevos en tus tickets</h2>
              <span className="hint">Aparecen en tus gastos pero no están en tu lista. Sus datos ya están leídos.</span>
            </div>
          </div>
          <ul className="detect-list">
            {unknown.map((u) => (
              <li key={u.key}>
                <Avatar name={u.name} color="var(--muted)" />
                <span className="what">
                  <b>{u.name}</b>
                  <span>
                    {u.invoiceCount} {u.invoiceCount === 1 ? "gasto" : "gastos"} · {formatMoney(u.total)}
                    {u.key.startsWith("n:") && " · sin NIF en el ticket"}
                  </span>
                </span>
                <span className="decision">
                  <QuickCreateButton invoiceId={u.invoiceId} />
                  <Link className="btn ghost sm" href={`/comercios/nuevo?gasto=${u.invoiceId}`}>
                    Revisar datos
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card list-card" aria-labelledby="list-title">
        <div className="card-head">
          <h2 id="list-title">
            {merchants.length} {merchants.length === 1 ? "comercio" : "comercios"}
          </h2>
          <form className="search" role="search">
            <SearchIcon />
            <input name="q" defaultValue={q} placeholder="Buscar por nombre, población, categoría…" aria-label="Buscar comercios" />
          </form>
        </div>

        {merchants.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <BuildingIcon />
            </span>
            <p>{q ? `Nada coincide con «${q}».` : "Todavía no hay comercios. Sube tickets y aparecerán aquí."}</p>
          </div>
        ) : (
          <div className="entity-grid">
            {merchants.map((c) => (
              <Link key={c.id} href={`/comercios/${c.id}`} className="entity">
                <span className="entity-top">
                  <Avatar name={c.name} color={companyColor(c)} size={44} />
                  <span className="who">
                    <b>{c.name}</b>
                    <span className="mono">{c.taxId ?? "Sin NIF"}</span>
                  </span>
                </span>
                {c.defaultCategory && <CategoryTag category={c.defaultCategory} />}
                <span className="entity-meta">{c.last ? `Último gasto: ${formatDate(c.last)}` : "Sin gastos todavía"}</span>
                <span className="entity-stats">
                  <span>
                    <b>{c.count}</b> {c.count === 1 ? "gasto" : "gastos"}
                  </span>
                  {c._count.articles > 0 && (
                    <span>
                      <b>{c._count.articles}</b> prod.
                    </span>
                  )}
                  <span className="num">{formatMoney(c.total)}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
