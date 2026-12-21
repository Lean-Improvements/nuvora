import { cashflow, defaultIncomeAccount } from "@/lib/income";
import { prisma } from "@/lib/db";
import { INCOME_KIND_COLORS, INCOME_KIND_LABELS, type IncomeKind, type MonthFlow } from "@/lib/domain/income";
import { centsToInput, dateToInput, formatDate, formatMoney } from "@/lib/format";
import { IncomeForm } from "@/components/PremiumForms";
import { DeleteIncomeButton, ReceiveExpectedButton } from "@/components/PremiumButtons";
import { CalendarIcon, WalletIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ingresos" };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (x: number | null) => (x == null ? "—" : `${Math.round(x * 100)} %`);
const monthFmt = new Intl.DateTimeFormat("es-ES", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });

export default async function IncomePage() {
  const now = new Date();
  const [c, accounts, defaultAccountId] = await Promise.all([cashflow(now), prisma.account.findMany({ orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }), defaultIncomeAccount()]);
  const p = c.payday;
  const accs = accounts.map((a) => ({ id: a.id, name: a.name, last4: a.last4 }));
  const today = now.toISOString().slice(0, 10);

  // Ingresos agrupados por mes, del más reciente al más antiguo.
  const byMonth = new Map<string, typeof c.incomes>();
  for (const x of c.incomes) {
    const k = x.date.toISOString().slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), x]);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Ingresos</span>
          <h1>Lo que entra, y lo que te queda</h1>
          <p className="sub">
            Apunta tu nómina, las pagas extra y cualquier otro ingreso. Nuvora cuenta de cobro a cobro, como se vive el mes: cuánto te queda hasta la próxima nómina y qué
            parte de lo que ganas consigues ahorrar.
          </p>
        </div>
      </div>

      {!c.hasIncome ? (
        <div className="goals-layout">
          <div className="card empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <WalletIcon />
            </span>
            <p>Apunta tu primera nómina y Nuvora te dirá cuánto te queda cada mes y cuánto ahorras de lo que ganas.</p>
          </div>
          <aside className="card card-pad">
            <h2>Apuntar ingreso</h2>
            <IncomeForm accounts={accs} defaultAccountId={defaultAccountId} today={today} />
          </aside>
        </div>
      ) : (
        <>
          <section className={`card left-card ${p.left < 0 ? "neg" : p.projected < 0 ? "tight" : ""}`} aria-labelledby="left-title">
            <div>
              <span className="kicker">{p.payday ? `Desde tu nómina del ${dayFmt.format(p.since)}` : `Desde el 1 de ${monthFmt.format(now)}`}</span>
              <h2 id="left-title">
                {p.left >= 0 ? (
                  <>
                    Te quedan <em>{formatMoney(p.left)}</em>
                  </>
                ) : (
                  <>
                    Llevas <em>{formatMoney(-p.left)}</em> más gastado que ingresado
                  </>
                )}
              </h2>
              <p>
                Han entrado {formatMoney(p.income)} y has gastado {formatMoney(p.spent)}. Quedan {p.daysLeft} días hasta {p.payday ? `la próxima nómina (${dayFmt.format(p.nextPayday)})` : "fin de mes"}.
              </p>
            </div>
            <div className="left-stats">
              <div>
                <b>{formatMoney(p.perDay)}</b>
                <span>al día para llegar</span>
              </div>
              <div>
                <b className={p.projected < 0 ? "neg" : "pos"}>{formatMoney(p.projected)}</b>
                <span>{p.projected >= 0 ? "te sobrarán a este ritmo" : "te faltarán a este ritmo"}</span>
              </div>
              <span className="meter-bar big" aria-hidden="true">
                <span style={{ width: `${Math.min(100, p.income ? (p.spent / p.income) * 100 : 100)}%`, background: p.spent > p.income ? "var(--warn)" : undefined }} />
              </span>
            </div>
          </section>

          <div className="kpis">
            <div className="card kpi tone-accent">
              <span className="big">{formatMoney(c.year.net)}</span>
              <span className="label">Ingresado en {now.getUTCFullYear()}</span>
              <span className="amount">neto, lo que te ha entrado</span>
            </div>
            <div className="card kpi tone-neutral">
              <span className="big">{formatMoney(c.averageIncome)}</span>
              <span className="label">Al mes de media</span>
              <span className="amount">últimos 3 meses completos</span>
            </div>
            <div className={`card kpi ${c.rate3 != null && c.rate3 < 0.1 ? "tone-warn" : "tone-accent"}`}>
              <span className="big">{pct(c.rate3)}</span>
              <span className="label">Tasa de ahorro</span>
              <span className="amount">lo que no gastas, últimos 3 meses ({pct(c.rate12)} en 12)</span>
            </div>
            <div className={`card kpi ${c.averageLeft < 0 ? "tone-warn" : "tone-mark"}`}>
              <span className="big">{formatMoney(c.averageLeft)}</span>
              <span className="label">Te sobra al mes</span>
              <span className="amount">de media: lo que puedes llevar a tus metas</span>
            </div>
          </div>

          {c.recurring.length > 0 && (
            <section className="card list-card" aria-labelledby="exp-title">
              <div className="card-head">
                <h2 id="exp-title">
                  <CalendarIcon className="h-ico" /> Próximos cobros
                </h2>
                <span className="hint">Ingresos que se repiten cada mes</span>
              </div>
              <ul className="claim-list">
                {c.recurring.map((r) => (
                  <li key={r.key} className={r.late ? "late" : undefined}>
                    <span className="ico tone-accent" style={{ ["--tone" as string]: INCOME_KIND_COLORS[r.kind as IncomeKind] }}>
                      <WalletIcon />
                    </span>
                    <span className="what">
                      <b>
                        {INCOME_KIND_LABELS[r.kind as IncomeKind]} · {r.source}
                      </b>
                      <span>{r.late ? `Se esperaba el ${dayFmt.format(r.nextDate)} y no está apuntada` : `Esperada el ${dayFmt.format(r.nextDate)}`}</span>
                    </span>
                    <span className="num">≈ {formatMoney(r.lastAmount)}</span>
                    <span className="row-actions">{r.nextDate.getTime() - now.getTime() < 7 * 86400000 && <ReceiveExpectedButton incomeKey={r.key} />}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card card-pad" aria-labelledby="flow-title">
            <div className="card-head">
              <h2 id="flow-title">Entra y sale, mes a mes</h2>
              <span className="legend-inline">
                <i className="in" /> Ingresos <i className="out" /> Gastos (tu parte) <span className="saved-key"><span className="pos-txt">+€</span> te quedó</span>
              </span>
            </div>
            <FlowChart months={c.months} />
          </section>

          <div className="goals-layout">
            <section className="card list-card" aria-labelledby="list-title">
              <div className="card-head">
                <h2 id="list-title">Tus ingresos</h2>
                <span className="hint">{c.incomes.length} apuntados</span>
              </div>
              <div className="income-months">
                {[...byMonth.entries()].map(([month, xs]) => (
                  <div key={month}>
                    <h3>
                      {cap(monthLong.format(new Date(`${month}-01T00:00:00Z`)))} <span className="num">{formatMoney(xs.reduce((s, x) => s + x.amount, 0))}</span>
                    </h3>
                    <ul className="income-list">
                      {xs.map((x) => (
                        <li key={x.id}>
                          <details>
                            <summary>
                              <i style={{ background: INCOME_KIND_COLORS[x.kind as IncomeKind] }} />
                              <span className="what">
                                <b>{x.source}</b>
                                <span>
                                  {INCOME_KIND_LABELS[x.kind as IncomeKind]} · {formatDate(x.date)}
                                  {x.account && ` · ${x.account.name}`}
                                  {x.gross != null && ` · bruto ${formatMoney(x.gross)}`}
                                  {x.recurring && " · cada mes"}
                                </span>
                              </span>
                              <span className="num pos">+{formatMoney(x.amount)}</span>
                            </summary>
                            <div className="income-edit">
                              <IncomeForm
                                accounts={accs}
                                defaultAccountId={defaultAccountId}
                                today={today}
                                income={{
                                  id: x.id,
                                  date: dateToInput(x.date),
                                  amount: centsToInput(x.amount),
                                  gross: centsToInput(x.gross),
                                  withheld: centsToInput(x.withheld),
                                  kind: x.kind,
                                  source: x.source,
                                  recurring: x.recurring,
                                  accountId: x.accountId,
                                  notes: x.notes ?? "",
                                }}
                              />
                              <DeleteIncomeButton id={x.id} />
                            </div>
                          </details>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
            <aside className="card card-pad income-aside">
              <h2>Apuntar ingreso</h2>
              <IncomeForm accounts={accs} defaultAccountId={defaultAccountId} today={today} />
            </aside>
          </div>
        </>
      )}
    </>
  );
}

/** Barras de ingresos y gastos por mes, con el ahorro (o lo que falta) encima. */
function FlowChart({ months }: { months: MonthFlow[] }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.spent]));
  const H = 160;
  const w = 100 / months.length;
  return (
    <div className="flow-chart">
      <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" role="img" aria-label="Ingresos y gastos de los últimos 12 meses">
        {months.map((m, i) => {
          const hi = (m.income / max) * (H - 4);
          const hs = (m.spent / max) * (H - 4);
          const x = i * w + w * 0.14;
          const bw = w * 0.34;
          return (
            <g key={m.month}>
              <rect x={x} y={H - hi} width={bw} height={hi} rx="0.8" className="bar-in">
                <title>{`Ingresos: ${formatMoney(m.income)}`}</title>
              </rect>
              <rect x={x + bw + w * 0.04} y={H - hs} width={bw} height={hs} rx="0.8" className="bar-out">
                <title>{`Gastos: ${formatMoney(m.spent)}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      <ol className="flow-axis" style={{ gridTemplateColumns: `repeat(${months.length}, 1fr)` }}>
        {months.map((m) => (
          <li key={m.month}>
            <span className={`flow-saved ${m.saved < 0 ? "neg" : "pos"}`}>{m.income || m.spent ? `${m.saved >= 0 ? "+" : "−"}${Math.round(Math.abs(m.saved) / 100)} €` : ""}</span>
            <span className="flow-m">{monthFmt.format(new Date(`${m.month}-01T00:00:00Z`)).replace(".", "")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
