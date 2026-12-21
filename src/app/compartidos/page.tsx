import Link from "next/link";
import { sharedSummary } from "@/lib/household";
import { formatDate, formatMoney } from "@/lib/format";
import { AddPersonForm, RemovePersonButton } from "@/components/HouseholdForms";
import { ArrowRightIcon, CheckCircleIcon, UsersIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function SharedPage() {
  const r = await sharedSummary();
  const byId = new Map(r.people.map((p) => [p.id, p]));
  const name = (id: string) => (byId.get(id)?.isMe ? "Tú" : (byId.get(id)?.name ?? "?"));
  const totalShared = r.shared.reduce((s, e) => s + (e.totalAmount ?? 0), 0);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Gastos compartidos</span>
          <h1>Cuentas claras con tu gente</h1>
          <p className="sub">
            Reparte un gasto desde su ficha (apartado «Compartir gasto»): quién pagó y entre quiénes se divide. Nuvora calcula quién debe a quién con
            el menor número de transferencias.
          </p>
        </div>
      </div>

      <section className="card card-pad people-card" aria-labelledby="people-title">
        <div className="card-head">
          <h2 id="people-title">
            <UsersIcon className="h-ico" /> Personas
          </h2>
          <span className="hint">Con quién compartes piso, viajes o gastos de pareja</span>
        </div>
        <ul className="people">
          {r.people.map((p) => (
            <li key={p.id} className="person" style={{ ["--pc" as string]: p.color }}>
              <span className="dot" aria-hidden="true">
                {p.name[0]}
              </span>
              <span>{p.isMe ? `${p.name} (tú)` : p.name}</span>
              {!p.isMe && <RemovePersonButton id={p.id} name={p.name} />}
            </li>
          ))}
        </ul>
        <AddPersonForm />
      </section>

      {r.people.length > 1 && (
        <div className="panels">
          <section className="card card-pad" aria-labelledby="bal-title">
            <div className="card-head">
              <h2 id="bal-title">Saldos</h2>
              <span className="hint">
                {r.shared.length} {r.shared.length === 1 ? "gasto compartido" : "gastos compartidos"} · {formatMoney(totalShared)}
              </span>
            </div>
            <ul className="balances">
              {r.balances.map((b) => {
                const p = byId.get(b.personId);
                if (!p) return null;
                return (
                  <li key={b.personId} style={{ ["--pc" as string]: p.color }}>
                    <span className="dot" aria-hidden="true">
                      {p.name[0]}
                    </span>
                    <span className="who">
                      <b>{p.isMe ? `${p.name} (tú)` : p.name}</b>
                      <span>
                        Pagó {formatMoney(b.paid)} · le tocaba {formatMoney(b.owes)}
                      </span>
                    </span>
                    <span className={`net ${b.net > 0 ? "pos" : b.net < 0 ? "neg" : ""}`}>
                      {b.net === 0 ? "En paz" : b.net > 0 ? `le deben ${formatMoney(b.net)}` : `debe ${formatMoney(-b.net)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card card-pad settle-card" aria-labelledby="settle-title">
            <div className="card-head">
              <h2 id="settle-title">Para quedar en paz</h2>
            </div>
            {r.transfers.length === 0 ? (
              <p className="ok-box">
                <CheckCircleIcon /> Nadie debe nada a nadie.
              </p>
            ) : (
              <ol className="transfers">
                {r.transfers.map((t, i) => (
                  <li key={i}>
                    <span className="from">{name(t.from)}</span>
                    <span className="arrow">
                      <ArrowRightIcon />
                    </span>
                    <span className="to">{name(t.to)}</span>
                    <b className="num">{formatMoney(t.amount)}</b>
                  </li>
                ))}
              </ol>
            )}
            <p className="help">Haz la transferencia o el Bizum y, cuando estéis en paz, puedes dejar de compartir los gastos ya saldados.</p>
          </section>
        </div>
      )}

      <section className="card list-card" aria-labelledby="shared-title">
        <div className="card-head">
          <h2 id="shared-title">Gastos compartidos</h2>
          <Link className="hint" href="/gastos?compartido=si">
            Ver en el listado
          </Link>
        </div>
        {r.shared.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <UsersIcon />
            </span>
            <p>Todavía no has compartido ningún gasto. Abre uno en Gastos y usa «Compartir gasto».</p>
            <Link className="btn ghost" href="/gastos">
              Ir a Gastos
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Gasto</th>
                  <th>Pagó</th>
                  <th>Reparto</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {r.shared.map((e) => (
                  <tr key={e.id}>
                    <td>{formatDate(e.issueDate)}</td>
                    <td>
                      <Link href={`/gastos/${e.id}`}>{e.supplierName ?? e.fileName}</Link>
                    </td>
                    <td>{name(e.paidById ?? r.me.id)}</td>
                    <td>
                      <span className="split">
                        {e.shares.map((s) => (
                          <span key={s.personId} className="split-chip" style={{ ["--pc" as string]: byId.get(s.personId)?.color }}>
                            {name(s.personId)} {formatMoney(s.amount)}
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="num total">{formatMoney(e.totalAmount)}</td>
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
