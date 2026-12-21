import Link from "next/link";
import { listInvoices } from "@/lib/invoiceList";
import { activeCount, ISSUE_FILTERS, parseFilters, SHARED_FILTERS, SORTS, toQuery, type InvoiceFilters, type SearchParams, type Sort } from "@/lib/domain/invoiceFilters";
import { DOC_TYPE_LABELS, DOC_TYPES, INVOICE_STATUSES, STATUS_LABELS, type DocType } from "@/lib/domain/types";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusChip } from "@/components/StatusChip";
import { Avatar, CategoryTag } from "@/components/Supplier";
import { InvoiceFilterForm } from "@/components/InvoiceFilterForm";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, DownloadIcon, FileIcon, SearchIcon, UploadIcon, UsersIcon, XIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const r = await listInvoices(f);
  const active = activeCount(f);
  const q = (patch: Partial<InvoiceFilters>) => `/gastos${toQuery({ ...f, pagina: 1, ...patch })}`;
  const label = (opts: { value: string; label: string }[], v: string | null) => opts.find((o) => o.value === v)?.label ?? v;

  // Chips de filtros activos: cada uno se quita con su ×.
  const chips: { text: string; href: string }[] = [];
  if (f.q) chips.push({ text: `«${f.q}»`, href: q({ q: "" }) });
  for (const e of f.estados) chips.push({ text: STATUS_LABELS[e], href: q({ estados: f.estados.filter((x) => x !== e) }) });
  if (f.categoria) chips.push({ text: f.categoria, href: q({ categoria: null }) });
  if (f.comercio) chips.push({ text: `En ${label(r.merchants, f.comercio)}`, href: q({ comercio: null }) });
  if (f.tipo) chips.push({ text: DOC_TYPE_LABELS[f.tipo], href: q({ tipo: null }) });
  if (f.pago) chips.push({ text: f.pago, href: q({ pago: null }) });
  if (f.cuenta) chips.push({ text: label(r.accounts, f.cuenta) ?? f.cuenta, href: q({ cuenta: null }) });
  if (f.compartido) chips.push({ text: SHARED_FILTERS[f.compartido], href: q({ compartido: null }) });
  if (f.desde) chips.push({ text: `Desde ${formatDate(new Date(f.desde))}`, href: q({ desde: null }) });
  if (f.hasta) chips.push({ text: `Hasta ${formatDate(new Date(f.hasta))}`, href: q({ hasta: null }) });
  if (f.min != null) chips.push({ text: `≥ ${formatMoney(f.min)}`, href: q({ min: null }) });
  if (f.max != null) chips.push({ text: `≤ ${formatMoney(f.max)}`, href: q({ max: null }) });
  if (f.incidencias) chips.push({ text: ISSUE_FILTERS[f.incidencias], href: q({ incidencias: null }) });

  const sortLink = (asc: Sort, desc: Sort) => q({ orden: f.orden === desc ? asc : desc });
  const arrow = (asc: Sort, desc: Sort) => (f.orden === desc ? " ↓" : f.orden === asc ? " ↑" : "");
  const anyShared = r.all.some((i) => i.shared);

  return (
    <>
      {sp.borrado && (
        <p className="ok-box fade-in" style={{ marginBottom: 16 }}>
          <CheckCircleIcon /> Gasto borrado.
        </p>
      )}
      <div className="page-head">
        <div>
          <span className="eyebrow">Gastos</span>
          <h1>Todos tus tickets y facturas</h1>
          <p className="sub">Busca, filtra y ordena. Los filtros quedan en la dirección de la página: puedes guardarla o compartirla.</p>
        </div>
        <div className="decision">
          <a className="btn ghost" href={`/api/invoices/export${toQuery({ ...f, pagina: 1 })}`} download>
            <DownloadIcon /> Exportar CSV
          </a>
          <Link className="btn" href="/subir">
            <UploadIcon /> Subir tickets
          </Link>
        </div>
      </div>

      <InvoiceFilterForm key={toQuery({ ...f, pagina: 1 })} action="/gastos" className="card card-pad filters">
        <div className="filters-top">
          <label className="search big">
            <SearchIcon />
            <input name="q" type="search" defaultValue={f.q} placeholder="Comercio, categoría, número o NIF…" aria-label="Buscar gastos" />
          </label>
          <label className="field inline">
            <span className="label">Ordenar</span>
            <select name="orden" defaultValue={f.orden}>
              {Object.entries(SORTS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="status-picks">
          <legend className="sr-only">Estado</legend>
          {INVOICE_STATUSES.map((s) => (
            <label key={s} className={`pick chip ${s}${f.estados.includes(s) ? " on" : ""}`}>
              <input type="checkbox" name="estado" value={s} defaultChecked={f.estados.includes(s)} />
              {STATUS_LABELS[s]}
            </label>
          ))}
        </fieldset>

        <div className="filters-grid">
          <label className="field">
            <span className="label">Comercio</span>
            <select name="comercio" defaultValue={f.comercio ?? ""}>
              <option value="">Todos</option>
              {r.merchants.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Categoría</span>
            <select name="categoria" defaultValue={f.categoria ?? ""}>
              <option value="">Todas</option>
              {r.categories.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Documento</span>
            <select name="tipo" defaultValue={f.tipo ?? ""}>
              <option value="">Tickets y facturas</option>
              {DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DOC_TYPE_LABELS[t as DocType]}s
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Forma de pago</span>
            <select name="pago" defaultValue={f.pago ?? ""}>
              <option value="">Cualquiera</option>
              {r.payments.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Cuenta</span>
            <select name="cuenta" defaultValue={f.cuenta ?? ""}>
              <option value="">Cualquiera</option>
              {r.accounts.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label} ({o.count})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Fecha desde</span>
            <input type="date" name="desde" defaultValue={f.desde ?? ""} />
          </label>
          <label className="field">
            <span className="label">Fecha hasta</span>
            <input type="date" name="hasta" defaultValue={f.hasta ?? ""} />
          </label>
          <label className="field">
            <span className="label">Importe mínimo (€)</span>
            <input name="min" inputMode="decimal" className="num-input" defaultValue={f.min != null ? String(f.min / 100).replace(".", ",") : ""} placeholder="0" />
          </label>
          <label className="field">
            <span className="label">Importe máximo (€)</span>
            <input name="max" inputMode="decimal" className="num-input" defaultValue={f.max != null ? String(f.max / 100).replace(".", ",") : ""} placeholder="Sin límite" />
          </label>
          <label className="field">
            <span className="label">Compartidos</span>
            <select name="compartido" defaultValue={f.compartido ?? ""}>
              <option value="">Todos</option>
              {Object.entries(SHARED_FILTERS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Incidencias</span>
            <select name="incidencias" defaultValue={f.incidencias ?? ""}>
              <option value="">Cualquiera</option>
              {Object.entries(ISSUE_FILTERS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="filters-actions">
          <button className="btn sm" type="submit">
            Filtrar
          </button>
          {active > 0 && (
            <Link className="btn ghost sm" href="/gastos">
              <XIcon /> Quitar filtros
            </Link>
          )}
          <span className="hint">Se aplican solos al cambiarlos.</span>
        </div>
      </InvoiceFilterForm>

      {chips.length > 0 && (
        <div className="active-filters" aria-label="Filtros activos">
          {chips.map((c) => (
            <Link key={c.text} href={c.href} className="active-chip" aria-label={`Quitar filtro ${c.text}`}>
              {c.text} <XIcon />
            </Link>
          ))}
        </div>
      )}

      <section className="card list-card" aria-labelledby="results-title">
        <div className="totals-bar">
          <h2 id="results-title">{r.all.length === r.totalCount ? `${r.totalCount} gastos` : `${r.all.length} de ${r.totalCount} gastos`}</h2>
          <dl>
            {anyShared && (
              <div>
                <dt>Tu parte</dt>
                <dd>{formatMoney(r.totals.mine)}</dd>
              </div>
            )}
            <div className="grand">
              <dt>Total</dt>
              <dd>{formatMoney(r.totals.total)}</dd>
            </div>
          </dl>
        </div>

        {r.items.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <FileIcon />
            </span>
            <p>{r.totalCount === 0 ? "Todavía no hay gastos." : "Ningún gasto coincide con estos filtros."}</p>
            {r.totalCount === 0 ? (
              <Link className="btn" href="/subir">
                <UploadIcon /> Subir tickets
              </Link>
            ) : (
              <Link className="btn ghost" href="/gastos">
                Quitar filtros
              </Link>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="invoices-table">
              <thead>
                <tr>
                  <th>
                    <Link href={sortLink("fecha_asc", "fecha_desc")}>Fecha{arrow("fecha_asc", "fecha_desc")}</Link>
                  </th>
                  <th>
                    <Link href={q({ orden: "comercio" })}>Comercio{f.orden === "comercio" ? " ↓" : ""}</Link>
                  </th>
                  <th>Categoría</th>
                  <th>Pago</th>
                  <th className="num">
                    <Link href={sortLink("total_asc", "total_desc")}>Total{arrow("total_asc", "total_desc")}</Link>
                  </th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((i) => (
                  <tr key={i.id}>
                    <td>{formatDate(i.issueDate)}</td>
                    <td>
                      <div className="sup">
                        <Avatar name={i.supplierName} category={i.category} />
                        <div>
                          <Link href={`/gastos/${i.id}`}>{i.supplierName ?? i.fileName}</Link>
                          <small>
                            {DOC_TYPE_LABELS[i.docType as DocType] ?? "Ticket"}
                            {i.invoiceNumber ? ` · ${i.invoiceNumber}` : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <CategoryTag category={i.category} />
                    </td>
                    <td className="muted">{i.paymentMethod ?? "—"}</td>
                    <td className="num total">
                      {formatMoney(i.totalAmount)}
                      {i.shared && (
                        <small className="share-note" title="Gasto compartido: tu parte">
                          <UsersIcon /> {formatMoney(i.myAmount)}
                        </small>
                      )}
                    </td>
                    <td>
                      <span className="status-cell">
                        <StatusChip status={i.status} />
                        {i.errorCount > 0 && (
                          <span className="issue-dot err" title={`${i.errorCount} ${i.errorCount === 1 ? "error" : "errores"}`}>
                            <AlertIcon />
                          </span>
                        )}
                        {i.errorCount === 0 && i.warningCount > 0 && (
                          <span className="issue-dot warn" title={`${i.warningCount} ${i.warningCount === 1 ? "aviso" : "avisos"}`}>
                            <AlertIcon />
                          </span>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {r.pages > 1 && (
          <nav className="pager" aria-label="Páginas">
            {r.page > 1 ? (
              <Link className="btn ghost sm" href={`/gastos${toQuery({ ...f, pagina: r.page - 1 })}`}>
                <ArrowLeftIcon /> Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className="muted">
              Página {r.page} de {r.pages}
            </span>
            {r.page < r.pages ? (
              <Link className="btn ghost sm" href={`/gastos${toQuery({ ...f, pagina: r.page + 1 })}`}>
                Siguiente <ArrowRightIcon />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </>
  );
}
