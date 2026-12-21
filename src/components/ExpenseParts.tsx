import Link from "next/link";
import type { Company, Invoice, InvoiceLine } from "@prisma/client";
import { parseDetails } from "@/lib/domain/party";
import { formatMoney } from "@/lib/format";
import { Avatar, companyColor } from "./Supplier";
import { QuickCreateButton } from "./CatalogForms";
import { CreateInvoiceArticlesButton, DismissMerchantButton } from "./InvoiceCatalog";
import { SparkIcon } from "./Icons";

/** Comercio del gasto, con alta en un clic si aún no está dado de alta. */
export function MerchantPanel({ inv }: { inv: Invoice & { supplier: Company | null } }) {
  const d = parseDetails(inv.supplierDetails);
  const unknown = !inv.supplier && !!inv.supplierKey;
  const prompting = unknown && !inv.merchantPromptDismissed;
  return (
    <section className={`card card-pad parties${prompting ? " prompting" : ""}`} aria-labelledby="merchant-title">
      <div className="card-head">
        <h2 id="merchant-title">Comercio</h2>
        {prompting && <DismissMerchantButton invoiceId={inv.id} />}
      </div>
      {prompting && (
        <p className="autofill">
          <SparkIcon />
          <span>Este comercio no está en tu lista. Puedes darlo de alta con los datos leídos del {inv.docType === "FACTURA" ? "recibo" : "ticket"}.</span>
        </p>
      )}
      {inv.supplier ? (
        <Link href={`/comercios/${inv.supplier.id}`} className="party-body linked">
          <Avatar name={inv.supplier.name} color={companyColor(inv.supplier)} />
          <span className="what">
            <b>{inv.supplier.name}</b>
            <span>{[inv.supplier.taxId, inv.supplier.city].filter(Boolean).join(" · ") || "Sin NIF"}</span>
          </span>
          <span className="role supplier">Ver ficha</span>
        </Link>
      ) : inv.supplierName ? (
        <div className="party-body">
          <Avatar name={inv.supplierName} color="var(--muted)" />
          <span className="what">
            <b>{inv.supplierName}</b>
            <span>{[inv.supplierTaxId ?? "Sin NIF", d.address, d.phone].filter(Boolean).join(" · ")}</span>
          </span>
          {unknown && (
            <span className="decision">
              <span className="chip DUPLICATE">Nuevo</span>
              <QuickCreateButton invoiceId={inv.id} />
              <Link className="btn ghost sm" href={`/comercios/nuevo?gasto=${inv.id}`}>
                Revisar datos
              </Link>
            </span>
          )}
        </div>
      ) : (
        <p className="muted">No se ha leído el comercio.</p>
      )}
    </section>
  );
}

type LineWithArticle = InvoiceLine & { article: { id: string; name: string } | null };

/** Productos del ticket y su ficha de producto. */
export function ProductLines({ invoiceId, lines, total }: { invoiceId: string; lines: LineWithArticle[]; total: number | null }) {
  if (lines.length === 0) return null;
  const pending = lines.filter((l) => !l.article).length;
  const sum = lines.reduce((s, l) => s + l.amount, 0);
  return (
    <section className="card list-card lines-card" id="productos" aria-labelledby="lines-title">
      <div className="card-head">
        <h2 id="lines-title">Productos</h2>
        {pending > 0 ? <CreateInvoiceArticlesButton invoiceId={invoiceId} count={pending} /> : <span className="hint">Todos tienen ficha de producto</span>}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th className="num">Cantidad</th>
              <th className="num">Precio</th>
              <th className="num">Importe</th>
              <th>Ficha</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id}>
                <td>{l.description}</td>
                <td className="num">
                  {l.quantity.toLocaleString("es-ES")} {l.unit}
                </td>
                <td className="num">{formatMoney(l.unitPrice)}</td>
                <td className="num total">{formatMoney(l.amount)}</td>
                <td>
                  {l.article ? (
                    <Link href={`/productos/${l.article.id}`} className="role supplier">
                      Ver precios
                    </Link>
                  ) : (
                    <span className="chip DUPLICATE">Nuevo</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Suma de los productos</td>
              <td className="num total">{formatMoney(sum)}</td>
              <td className={total != null && total !== sum ? "msg err" : "muted"}>{total != null && total !== sum ? `Cobrado ${formatMoney(total)}` : "Cuadra con el total"}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
