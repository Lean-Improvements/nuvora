import Link from "next/link";
import { accountSummary } from "@/lib/premium";
import { ACCOUNT_KIND_LABELS, type AccountKind } from "@/lib/domain/goals";
import { formatDate, formatMoney } from "@/lib/format";
import { AccountForm } from "@/components/PremiumForms";
import { DeleteAccountButton } from "@/components/PremiumButtons";
import { BankIcon, CardIcon, CashIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cuentas" };

const ICON: Record<string, (p: { className?: string }) => React.ReactNode> = { TARJETA: CardIcon, CREDITO: CardIcon, CUENTA: BankIcon, EFECTIVO: CashIcon };
const monthFmt = new Intl.DateTimeFormat("es-ES", { month: "long", timeZone: "UTC" });

export default async function AccountsPage() {
  const s = await accountSummary();
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Cuentas</span>
          <h1>Todos tus pagos en un sitio</h1>
          <p className="sub">
            Tarjetas de distintos bancos, la cuenta de los recibos y el efectivo. Nuvora asigna cada ticket según cómo pagaste; puedes cambiarlo en el gasto. No se conecta a tu
            banco ni guarda números completos.
          </p>
        </div>
      </div>

      <div className="account-grid">
        {s.rows.map(({ account: a, monthSpent, monthCount, yearSpent, latest, monthIncome, yearIncome }) => {
          const Icon = ICON[a.kind] ?? CardIcon;
          return (
            <section key={a.id} className="card account-card" style={{ ["--acc" as string]: a.color }}>
              <div className="acc-face">
                <Icon />
                <span className="acc-name">{a.name}</span>
                <span className="acc-num">{a.last4 ? `•••• ${a.last4}` : ACCOUNT_KIND_LABELS[a.kind as AccountKind]}</span>
                {a.isDefault && <span className="acc-default">Principal</span>}
              </div>
              <div className="acc-body">
                <div className="acc-stats">
                  <span>
                    <b>{formatMoney(monthSpent)}</b> en {monthFmt.format(new Date())} ({monthCount})
                  </span>
                  {monthIncome > 0 && (
                    <span className="acc-in">
                      <b>+{formatMoney(monthIncome)}</b> han entrado · neto {formatMoney(monthIncome - monthSpent)}
                    </span>
                  )}
                  <span className="muted">
                    {formatMoney(yearSpent)} gastados{yearIncome > 0 && <> y <b className="acc-in-y">+{formatMoney(yearIncome)}</b> ingresados</>} en el último año
                  </span>
                </div>
                {latest.length > 0 && (
                  <ul className="acc-latest">
                    {latest.map((e) => (
                      <li key={e.id}>
                        <Link href={`/gastos/${e.id}`}>
                          <span>{e.supplierName ?? e.fileName}</span>
                          <span className="muted">{formatDate(e.issueDate)}</span>
                          <span className="num">{formatMoney(e.totalAmount)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="row-actions">
                  <Link className="btn ghost sm" href={`/gastos?cuenta=${a.id}`}>
                    Ver gastos
                  </Link>
                  <details className="acc-edit">
                    <summary className="btn ghost sm">Editar</summary>
                    <AccountForm account={a} />
                  </details>
                  <DeleteAccountButton id={a.id} name={a.name} />
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {s.unassigned > 0 && (
        <p className="notice">
          <CardIcon />
          <span>
            {s.unassigned} {s.unassigned === 1 ? "gasto no tiene" : "gastos no tienen"} cuenta. Asígnala desde el gasto.
          </span>
          <Link className="btn sm" href="/gastos?cuenta=ninguna">
            Ver
          </Link>
        </p>
      )}

      <section className="card card-pad" aria-labelledby="new-acc">
        <h2 id="new-acc">Añadir tarjeta, cuenta o efectivo</h2>
        <AccountForm />
      </section>
    </>
  );
}
