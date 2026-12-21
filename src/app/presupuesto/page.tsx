import Link from "next/link";
import { budgets } from "@/lib/household";
import { cashflow } from "@/lib/income";
import { WARN_RATIO } from "@/lib/domain/budgets";
import { formatMoney } from "@/lib/format";
import { monthName } from "@/lib/ui";
import { CategoryTag } from "@/components/Supplier";
import { BudgetLimitForm } from "@/components/HouseholdForms";
import { AlertIcon, CheckCircleIcon, WalletIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

const STATE_LABEL = { pasado: "Te has pasado", cerca: "Cerca del límite", bien: "Vas bien", "sin-limite": "Sin límite" } as const;

export default async function BudgetPage() {
  const [r, flow] = await Promise.all([budgets(), cashflow()]);
  const share = flow.averageIncome > 0 && r.totalLimit > 0 ? r.totalLimit / flow.averageIncome : null;
  const withLimit = r.lines.filter((l) => l.limit != null);
  const over = withLimit.filter((l) => l.state === "pasado");
  const near = withLimit.filter((l) => l.state === "cerca");
  const progress = r.daysElapsed / r.daysInMonth;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Presupuesto · {monthName(r.month)}</span>
          <h1>Cuánto quieres gastar al mes</h1>
          <p className="sub">
            Pon un límite a cada categoría. Cuenta tu parte de cada gasto (si es compartido, solo lo que te toca). Te avisamos al llegar al{" "}
            {Math.round(WARN_RATIO * 100)} %.
          </p>
        </div>
      </div>

      {share != null && (
        <p className={`notice${share > 0.9 ? " warn" : ""}`}>
          <WalletIcon />
          <span>
            Ingresas de media <b>{formatMoney(flow.averageIncome)}</b> al mes y tus límites suman <b>{formatMoney(r.totalLimit)}</b> ({Math.round(share * 100)} %).{" "}
            {share > 0.9
              ? "Te deja muy poco margen para ahorrar y para lo que no tiene límite."
              : `Si los cumples, te quedan unos ${formatMoney(flow.averageIncome - r.totalLimit)} para lo demás y para ahorrar.`}
          </span>
          <Link className="btn sm" href="/ingresos">
            Ingresos
          </Link>
        </p>
      )}

      <div className="kpis">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(r.totalSpent)}</span>
          <span className="label">Gastado este mes</span>
          <span className="amount">
            día {r.daysElapsed} de {r.daysInMonth}
          </span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{withLimit.length ? formatMoney(r.totalLimit) : "—"}</span>
          <span className="label">Suma de tus límites</span>
          <span className="amount">
            {withLimit.length} {withLimit.length === 1 ? "categoría" : "categorías"} con límite
            {share != null && ` · ${Math.round(share * 100)} % de lo que ingresas`}
          </span>
        </div>
        <div className="card kpi tone-mark">
          <span className="big">{formatMoney(r.totalProjected)}</span>
          <span className="label">Previsión a fin de mes</span>
          <span className="amount">si sigues a este ritmo</span>
        </div>
        <div className={`card kpi ${over.length ? "tone-warn" : "tone-accent"}`}>
          <span className="big">{over.length}</span>
          <span className="label">{over.length === 1 ? "Categoría pasada" : "Categorías pasadas"}</span>
          <span className="amount">{near.length} cerca del límite</span>
        </div>
      </div>

      {(over.length > 0 || near.length > 0) && (
        <p className="notice warn">
          <AlertIcon />
          <span>
            {over.length > 0 && (
              <>
                Te has pasado en <b>{over.map((l) => l.category).join(", ")}</b>.{" "}
              </>
            )}
            {near.length > 0 && (
              <>
                Cerca del límite: <b>{near.map((l) => l.category).join(", ")}</b>.
              </>
            )}
          </span>
        </p>
      )}

      <section className="card list-card" aria-labelledby="budget-title">
        <div className="card-head">
          <h2 id="budget-title">Por categoría</h2>
          <span className="hint">La línea vertical marca cuánto del mes ha pasado ({Math.round(progress * 100)} %)</span>
        </div>
        <ul className="budget-list">
          {r.lines.map((l) => {
            const pct = l.limit ? Math.min(100, (l.spent / l.limit) * 100) : 0;
            const projPct = l.limit ? Math.min(100, (l.projected / l.limit) * 100) : 0;
            return (
              <li key={l.category} className={`budget-row state-${l.state}`}>
                <div className="b-cat">
                  <CategoryTag category={l.category} />
                  <span className={`b-state ${l.state}`}>
                    {l.state === "pasado" ? <AlertIcon /> : l.state === "bien" ? <CheckCircleIcon /> : null}
                    {STATE_LABEL[l.state]}
                  </span>
                </div>
                <div className="b-bar">
                  {l.limit ? (
                    <>
                      <span className="meter-bar big" aria-hidden="true">
                        <span className="proj" style={{ width: `${projPct}%` }} />
                        <span style={{ width: `${pct}%` }} />
                        <i style={{ left: `${progress * 100}%` }} />
                      </span>
                      <span className="b-nums">
                        <b>{formatMoney(l.spent)}</b> de {formatMoney(l.limit)}
                        {l.spent <= l.limit ? ` · quedan ${formatMoney(l.limit - l.spent)}` : ` · ${formatMoney(l.spent - l.limit)} por encima`}
                        {l.projected > l.limit && l.spent <= l.limit && <em> · a este ritmo acabarás en {formatMoney(l.projected)}</em>}
                      </span>
                    </>
                  ) : (
                    <span className="b-nums">
                      <b>{formatMoney(l.spent)}</b> este mes
                    </span>
                  )}
                  <span className="b-prev">
                    {l.count} {l.count === 1 ? "gasto" : "gastos"} · media de los 3 meses anteriores: {formatMoney(l.previousAverage)}
                    {l.count > 0 && (
                      <>
                        {" · "}
                        <Link href={`/gastos?categoria=${encodeURIComponent(l.category)}&desde=${r.month}-01`}>ver gastos</Link>
                      </>
                    )}
                  </span>
                </div>
                <BudgetLimitForm category={l.category} limit={l.limit} />
              </li>
            );
          })}
        </ul>
      </section>

      {withLimit.length === 0 && (
        <p className="help">
          <WalletIcon className="inline-ico" /> Consejo: empieza por las categorías en las que más gastas, con un límite parecido a tu media de los últimos meses.
        </p>
      )}
    </>
  );
}
