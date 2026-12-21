import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { centsToInput } from "@/lib/format";
import { ArticleForm, DeleteButton } from "@/components/CatalogForms";
import { CategoryTag } from "@/components/Supplier";
import { ArrowLeftIcon, BoxIcon, CheckCircleIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ArticlePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ alta?: string }> }) {
  const { id } = await params;
  const { alta } = await searchParams;
  const [a, suppliers] = await Promise.all([
    prisma.article.findUnique({
      where: { id },
      include: {
        supplier: true,
        lines: { include: { invoice: { select: { id: true, supplierName: true, issueDate: true, status: true } } } },
      },
    }),
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { key: true, name: true } }),
  ]);
  if (!a) notFound();

  const history = a.lines
    .filter((l) => l.unitPrice != null)
    .sort((x, y) => (x.invoice.issueDate?.getTime() ?? 0) - (y.invoice.issueDate?.getTime() ?? 0));
  const prices = history.map((l) => l.unitPrice!);
  const min = prices.length ? Math.min(...prices) : null;
  const max = prices.length ? Math.max(...prices) : null;
  const first = prices[0];
  const change = prices.length > 1 && first ? Math.round(((prices[prices.length - 1] - first) / first) * 1000) / 10 : null;
  const quantity = a.lines.reduce((s, l) => s + l.quantity, 0);

  return (
    <>
      <Link href="/productos" className="back">
        <ArrowLeftIcon /> Productos
      </Link>
      {alta && (
        <p className="ok-box fade-in" style={{ marginBottom: 16 }}>
          <CheckCircleIcon /> Producto dado de alta.
        </p>
      )}

      <div className="detail-head">
        <span className="ico tone-accent" style={{ width: 56, height: 56, borderRadius: 14 }}>
          <BoxIcon width={26} height={26} />
        </span>
        <div className="who">
          <h1>{a.name}</h1>
          <p className="sub">
            <span className="mono">{a.code ?? "Sin referencia"}</span>
            {a.supplier ? <Link href={`/comercios/${a.supplier.id}`}>{a.supplier.name}</Link> : <span>Sin comercio</span>}
            {a.category && <CategoryTag category={a.category} />}
          </p>
        </div>
        <div className="amount">
          <b>{formatMoney(a.unitPrice)}</b>
          <span className="muted">por {a.unit}</span>
        </div>
      </div>

      <div className="kpis">
        <div className="card kpi tone-accent">
          <span className="big">{a.lines.length}</span>
          <span className="label">{a.lines.length === 1 ? "Compra" : "Compras"}</span>
          <span className="amount">
            {quantity.toLocaleString("es-ES")} {a.unit} en total
          </span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big" style={{ fontSize: "1.6rem" }}>{formatMoney(min)}</span>
          <span className="label">Precio mínimo</span>
          <span className="amount">máximo {formatMoney(max)}</span>
        </div>
        <div className={`card kpi ${change && change > 0 ? "tone-warn" : "tone-accent"}`}>
          <span className="big">{change == null ? "—" : `${change > 0 ? "+" : ""}${change.toLocaleString("es-ES")} %`}</span>
          <span className="label">Variación de precio</span>
          <span className="amount">desde la primera compra</span>
        </div>
        <div className="card kpi tone-mark">
          <span className="big" style={{ fontSize: "1.6rem" }}>{formatDate(a.lastPurchasedAt)}</span>
          <span className="label">Última compra</span>
          <span className="amount">{a.source === "invoice" ? "alta desde un ticket" : "alta manual"}</span>
        </div>
      </div>

      <div className="detail">
        <section className="card card-pad" aria-labelledby="data-title">
          <div className="card-head">
            <h2 id="data-title">Datos</h2>
          </div>
          <ArticleForm
            id={a.id}
            suppliers={suppliers}
            submitLabel="Guardar cambios"
            values={{
              code: a.code,
              name: a.name,
              unit: a.unit,
              unitPrice: centsToInput(a.unitPrice),
              category: a.category,
              merchantKey: a.merchantKey,
              notes: a.notes,
            }}
          />
          <div className="danger-zone">
            <DeleteButton kind="article" id={a.id} what={a.name} />
          </div>
        </section>

        <section className="card list-card" aria-labelledby="hist-title">
          <div className="card-head">
            <h2 id="hist-title">Historial de precios</h2>
          </div>
          {history.length === 0 ? (
            <p className="empty">Aún no aparece en ningún ticket.</p>
          ) : (
            <ul className="mini-list">
              {[...history].reverse().map((l) => (
                <li key={l.id}>
                  <Link href={`/gastos/${l.invoice.id}`}>
                    <span className="what">
                      <b>{l.invoice.supplierName ?? "Ticket"}</b>
                      <span>
                        {formatDate(l.invoice.issueDate)} · {l.quantity.toLocaleString("es-ES")} {l.unit}
                      </span>
                    </span>
                    <span className="price-bar" aria-hidden="true">
                      <span style={{ width: `${max ? Math.max(8, (l.unitPrice! / max) * 100) : 0}%` }} />
                    </span>
                    <span className="num">{formatMoney(l.unitPrice)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
