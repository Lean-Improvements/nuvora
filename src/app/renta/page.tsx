import Link from "next/link";
import { taxData } from "@/lib/premium";
import { prisma } from "@/lib/db";
import { yearIncome, INCOME_KIND_LABELS, type IncomeKind } from "@/lib/domain/income";
import { formatDate, formatMoney } from "@/lib/format";
import { DownloadIcon, FileIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Renta" };

export default async function TaxPage({ searchParams }: { searchParams: Promise<{ anio?: string }> }) {
  const sp = await searchParams;
  const current = new Date().getUTCFullYear();
  const years = [current, current - 1, current - 2];
  const year = years.includes(Number(sp.anio)) ? Number(sp.anio) : current;
  const [r, incomes] = await Promise.all([taxData(year), prisma.income.findMany()]);
  const inc = yearIncome(incomes, year);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Renta {year}</span>
          <h1>Lo que puede desgravar, ya reunido</h1>
          <p className="sub">
            Nuvora junta los gastos de tus tickets que pueden dar derecho a deducción en la declaración de la renta. Es una ayuda para no olvidarte de nada: las deducciones
            dependen de tu comunidad y de tus ingresos, así que revísalas en el borrador de Hacienda.
          </p>
        </div>
        <a className="btn ghost" href={`/api/renta?year=${year}`}>
          <DownloadIcon /> Descargar CSV
        </a>
      </div>

      <nav className="tabs view-tabs" aria-label="Año">
        {years.map((y) => (
          <Link key={y} href={`/renta?anio=${y}`} aria-current={y === year ? "true" : undefined}>
            {y}
          </Link>
        ))}
      </nav>

      <div className="kpis three">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(r.total)}</span>
          <span className="label">Gastos que pueden desgravar</span>
          <span className="amount">tu parte, en {year}</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{r.groups.length}</span>
          <span className="label">{r.groups.length === 1 ? "Apartado" : "Apartados"}</span>
          <span className="amount">con gastos este año</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{r.groups.reduce((s, g) => s + g.items.length, 0)}</span>
          <span className="label">Justificantes</span>
          <span className="amount">guardados en Nuvora</span>
        </div>
      </div>

      {inc.net > 0 && (
        <section className="card card-pad" aria-labelledby="inc-title">
          <div className="card-head">
            <h2 id="inc-title">Tus ingresos de {year}</h2>
            <Link className="hint" href="/ingresos">
              Ver ingresos
            </Link>
          </div>
          <div className="ach-kinds">
            <div className="on">
              <b>{formatMoney(inc.net)}</b>
              <span>Neto: lo que te ha entrado</span>
            </div>
            <div className={inc.gross ? "on" : undefined}>
              <b>{inc.gross ? formatMoney(inc.gross) : "—"}</b>
              <span>Bruto del trabajo{inc.missingGross ? ` (faltan ${inc.missingGross} nóminas)` : ""}</span>
            </div>
            <div className={inc.withheld ? "on" : undefined}>
              <b>{inc.withheld ? formatMoney(inc.withheld) : "—"}</b>
              <span>Retenciones de IRPF ya pagadas</span>
            </div>
            <div className="on">
              <b>{inc.byKind.length}</b>
              <span>{inc.byKind.map((k) => INCOME_KIND_LABELS[k.kind as IncomeKind] ?? k.kind).join(", ")}</span>
            </div>
          </div>
          <p className="muted tax-inc-note">
            Compara el bruto y las retenciones con los datos fiscales de Hacienda: si coinciden, el borrador está bien. Los alquileres que cobras y las ventas con
            ganancia también se declaran.
          </p>
        </section>
      )}

      {r.groups.length === 0 ? (
        <div className="card empty">
          <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
            <FileIcon />
          </span>
          <p>En {year} no hay donativos, gastos de educación, gimnasio, guardería ni alquiler en tus tickets.</p>
        </div>
      ) : (
        r.groups.map((g) => (
          <section key={g.rule.key} className="card list-card" aria-labelledby={`tax-${g.rule.key}`}>
            <div className="card-head">
              <h2 id={`tax-${g.rule.key}`}>
                {g.rule.label} <span className={`chip ${g.rule.scope === "estatal" ? "OK" : "DUPLICATE"}`}>{g.rule.scope}</span>
              </h2>
              <span className="num total">{formatMoney(g.total)}</span>
            </div>
            <p className="muted tax-note">{g.rule.description}</p>
            <ul className="mini-list">
              {g.items.map((e) => (
                <li key={e.id}>
                  <Link href={`/gastos/${e.id}`}>
                    <span className="what">
                      <b>{e.merchantName}</b>
                      <span>{formatDate(e.date)}</span>
                    </span>
                    <span className="num">{formatMoney(e.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
