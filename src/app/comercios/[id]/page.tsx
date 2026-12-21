import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatIban } from "@/lib/domain/iban";
import { formatDate, formatMoney } from "@/lib/format";
import { Avatar, CategoryTag, companyColor } from "@/components/Supplier";
import { StatusChip } from "@/components/StatusChip";
import { CompanyForm, DeleteButton } from "@/components/CatalogForms";
import { ArrowLeftIcon, CheckCircleIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

const monthKey = (d: Date) => d.toISOString().slice(0, 7);

export default async function MerchantPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ alta?: string }> }) {
  const { id } = await params;
  const { alta } = await searchParams;
  const c = await prisma.company.findUnique({
    where: { id },
    include: { suppliedInvoices: { orderBy: { issueDate: "desc" } }, articles: { orderBy: { name: "asc" } } },
  });
  if (!c) notFound();

  const invoices = c.suppliedInvoices;
  const counted = invoices.filter((i) => i.status !== "DUPLICATE");
  const total = counted.reduce((a, i) => a + (i.totalAmount ?? 0), 0);
  const last = counted[0]?.issueDate ?? null;
  const months = new Set(counted.filter((i) => i.issueDate).map((i) => monthKey(i.issueDate!)));
  const perMonth = months.size ? Math.round(total / months.size) : 0;
  const average = counted.length ? Math.round(total / counted.length) : 0;

  return (
    <>
      <Link href="/comercios" className="back">
        <ArrowLeftIcon /> Comercios
      </Link>

      {alta && (
        <p className="ok-box fade-in" style={{ marginBottom: 16 }}>
          <CheckCircleIcon /> Comercio dado de alta.{" "}
          {invoices.length > 0 && `${invoices.length === 1 ? "Su gasto ya está vinculado" : `Sus ${invoices.length} gastos ya están vinculados`}.`}
        </p>
      )}

      <div className="detail-head">
        <Avatar name={c.name} color={companyColor(c)} size={56} />
        <div className="who">
          <h1>{c.name}</h1>
          <p className="sub">
            <span className="mono">{c.taxId ?? "Sin NIF"}</span>
            {c.city && <span>{c.city}</span>}
            {c.defaultCategory && <CategoryTag category={c.defaultCategory} />}
          </p>
        </div>
      </div>

      <div className="kpis">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(total)}</span>
          <span className="label">Gastado en total</span>
          <span className="amount">sin contar duplicados</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{counted.length}</span>
          <span className="label">{counted.length === 1 ? "Gasto" : "Gastos"}</span>
          <span className="amount">último {formatDate(last)}</span>
        </div>
        <div className="card kpi tone-mark">
          <span className="big">{formatMoney(average)}</span>
          <span className="label">De media por visita</span>
          <span className="amount">{formatMoney(perMonth)} al mes</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{c.articles.length}</span>
          <span className="label">Productos</span>
          <span className="amount">con su último precio</span>
        </div>
      </div>

      <div className="detail">
        <section className="card card-pad" aria-labelledby="data-title">
          <div className="card-head">
            <h2 id="data-title">Datos</h2>
            <span className="hint">
              {c.source === "invoice" ? "Alta desde un ticket" : "Alta manual"} · {formatDate(c.createdAt)}
            </span>
          </div>
          <CompanyForm id={c.id} submitLabel="Guardar cambios" values={{ ...c, iban: c.iban ? formatIban(c.iban) : null }} />
          <div className="danger-zone">
            <DeleteButton kind="company" id={c.id} what={c.name} />
          </div>
        </section>

        <div className="side-col">
          <section className="card list-card" aria-labelledby="inv-title">
            <div className="card-head">
              <h2 id="inv-title">Gastos</h2>
              {c.key && (
                <Link className="hint" href={`/gastos?comercio=${encodeURIComponent(c.key)}`}>
                  Ver en el listado
                </Link>
              )}
            </div>
            {invoices.length === 0 ? (
              <p className="empty">Aún no hay gastos en este comercio.</p>
            ) : (
              <ul className="mini-list">
                {invoices.slice(0, 12).map((i) => (
                  <li key={i.id}>
                    <Link href={`/gastos/${i.id}`}>
                      <span className="what">
                        <b>{formatDate(i.issueDate)}</b>
                        <span>{i.invoiceNumber ?? (i.docType === "FACTURA" ? "Factura" : "Ticket")}</span>
                      </span>
                      <span className="num">{formatMoney(i.totalAmount)}</span>
                      <StatusChip status={i.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {c.articles.length > 0 && (
            <section className="card list-card" aria-labelledby="art-title">
              <div className="card-head">
                <h2 id="art-title">Lo que compras aquí</h2>
              </div>
              <ul className="mini-list">
                {c.articles.map((a) => (
                  <li key={a.id}>
                    <Link href={`/productos/${a.id}`}>
                      <span className="what">
                        <b>{a.name}</b>
                        <span>última compra {formatDate(a.lastPurchasedAt)}</span>
                      </span>
                      <span className="num">
                        {formatMoney(a.unitPrice)} / {a.unit}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
