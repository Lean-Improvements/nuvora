import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { pendingArticles } from "@/lib/articles";
import { normalizeText } from "@/lib/domain/article";
import { formatDate, formatMoney } from "@/lib/format";
import { CategoryTag } from "@/components/Supplier";
import { CreateAllArticlesButton } from "@/components/CatalogForms";
import { BoxIcon, PlusIcon, SearchIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; comercio?: string; vista?: string }> }) {
  const sp = await searchParams;
  if (sp.vista === "comparar") redirect(`/precios${sp.q ? `?q=${encodeURIComponent(sp.q)}` : ""}`);
  const q = sp.q?.trim() ?? "";
  const needle = normalizeText(q);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Productos</span>
          <h1>Lo que compras y lo que te cuesta</h1>
          <p className="sub">Cada ticket guarda el precio de lo que compras. Así ves cuándo sube algo y en qué tienda te cuesta menos.</p>
        </div>
        <Link className="btn ghost" href="/productos/nuevo">
          <PlusIcon /> Nuevo producto
        </Link>
      </div>

      <MyProducts needle={needle} q={q} merchant={sp.comercio} />
    </>
  );
}

async function MyProducts({ needle, q, merchant }: { needle: string; q: string; merchant?: string }) {
  const [all, pending, merchants] = await Promise.all([
    prisma.article.findMany({ orderBy: [{ name: "asc" }], include: { supplier: { select: { id: true, name: true } }, _count: { select: { lines: true } } } }),
    pendingArticles(),
    prisma.company.findMany({ where: { articles: { some: {} } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const articles = all
    .filter((a) => !merchant || a.supplierId === merchant)
    .filter((a) => !needle || normalizeText(`${a.name} ${a.code ?? ""} ${a.supplier?.name ?? ""}`).includes(needle));

  return (
    <>
      {pending.length > 0 && (
        <section className="detect-card fade-in" aria-labelledby="detected-title">
          <div className="card-head">
            <div>
              <h2 id="detected-title">Nuevos en tus tickets</h2>
              <span className="hint">Productos que aparecen en tus tickets y aún no tienen ficha. Precio y comercio ya están leídos.</span>
            </div>
            <span className="decision">
              <CreateAllArticlesButton count={pending.length} />
            </span>
          </div>
          <ul className="detect-list">
            {pending.slice(0, 6).map((p) => (
              <li key={p.matchKey}>
                <span className="ico tone-mark">
                  <BoxIcon />
                </span>
                <span className="what">
                  <b>{p.name}</b>
                  <span>
                    {p.supplierName ?? "Sin comercio"} · {formatMoney(p.unitPrice)} / {p.unit}
                  </span>
                </span>
                <Link className="btn ghost sm" href={`/gastos/${p.invoiceId}#productos`}>
                  Ver ticket
                </Link>
              </li>
            ))}
            {pending.length > 6 && <li className="more">y {pending.length - 6} más</li>}
          </ul>
        </section>
      )}

      <section className="card list-card" aria-labelledby="list-title">
        <div className="card-head">
          <h2 id="list-title">
            {articles.length} {articles.length === 1 ? "producto" : "productos"}
          </h2>
          <div className="decision">
            {merchants.length > 1 && (
              <nav className="tabs" aria-label="Filtrar por comercio">
                <Link href={`/productos${q ? `?q=${encodeURIComponent(q)}` : ""}`} aria-current={!merchant ? "true" : undefined}>
                  Todos
                </Link>
                {merchants.map((s) => (
                  <Link key={s.id} href={`/productos?comercio=${s.id}`} aria-current={merchant === s.id ? "true" : undefined}>
                    {s.name.replace(/\s+(S\.?L\.?|S\.?A\.?)$/i, "")}
                  </Link>
                ))}
              </nav>
            )}
            <form className="search" role="search">
              {merchant && <input type="hidden" name="comercio" value={merchant} />}
              <SearchIcon />
              <input name="q" defaultValue={q} placeholder="Buscar producto…" aria-label="Buscar productos" />
            </form>
          </div>
        </div>

        {articles.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <BoxIcon />
            </span>
            <p>{q ? `Nada coincide con «${q}».` : "Todavía no hay productos. Se crean desde los tickets."}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Comercio</th>
                  <th>Categoría</th>
                  <th className="num">Último precio</th>
                  <th>Última compra</th>
                  <th className="num">Veces</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="sup">
                        <span className="ico tone-accent" style={{ width: 36, height: 36, borderRadius: 10 }}>
                          <BoxIcon />
                        </span>
                        <div>
                          <Link href={`/productos/${a.id}`}>{a.name}</Link>
                          <small>{a.unit}</small>
                        </div>
                      </div>
                    </td>
                    <td>{a.supplier?.name ?? <span className="muted">—</span>}</td>
                    <td>{a.category ? <CategoryTag category={a.category} /> : <span className="muted">—</span>}</td>
                    <td className="num total">
                      {formatMoney(a.unitPrice)} <span className="muted">/ {a.unit}</span>
                    </td>
                    <td>{formatDate(a.lastPurchasedAt)}</td>
                    <td className="num">{a._count.lines}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

