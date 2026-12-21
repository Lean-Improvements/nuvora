import Link from "next/link";
import { claimList } from "@/lib/premium";
import { latestSavings } from "@/lib/savings";
import { CLAIM_KIND_LABELS, CLAIM_STATUS_LABELS, type ClaimKind, type ClaimStatus } from "@/lib/domain/claims";
import { formatDate, formatMoney } from "@/lib/format";
import { ClaimInvoiceButton } from "@/components/PremiumButtons";
import { ArrowRightIcon, CheckIcon, MailIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reclamaciones" };

export default async function ClaimsPage() {
  const [c, savings] = await Promise.all([claimList(), latestSavings()]);
  const claimed = new Set(c.items.map((x) => x.sourceKey));
  const toClaim = savings.report.opportunities.filter((o) => o.kind === "BILLING_ERROR" && !claimed.has(o.id));
  const done = c.items.filter((x) => x.status === "GANADA" || x.status === "PERDIDA");

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Reclamaciones</span>
          <h1>Que te devuelvan lo que es tuyo</h1>
          <p className="sub">
            Cuando un ticket no cuadra, una suscripción te cobra después de darte de baja o algo se estropea en garantía, Nuvora te escribe la reclamación con los datos del
            ticket. Tú solo la copias y la envías.
          </p>
        </div>
      </div>

      <div className="kpis three">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(c.recovered)}</span>
          <span className="label">Recuperado</span>
          <span className="amount">en reclamaciones ganadas</span>
        </div>
        <div className={`card kpi ${c.open.length ? "tone-mark" : "tone-neutral"}`}>
          <span className="big">{formatMoney(c.pending)}</span>
          <span className="label">En juego</span>
          <span className="amount">
            {c.open.length} {c.open.length === 1 ? "reclamación abierta" : "reclamaciones abiertas"}
          </span>
        </div>
        <div className={`card kpi ${toClaim.length ? "tone-warn" : "tone-neutral"}`}>
          <span className="big">{formatMoney(toClaim.reduce((s, o) => s + o.amount, 0))}</span>
          <span className="label">Sin reclamar</span>
          <span className="amount">cobros de más detectados</span>
        </div>
      </div>

      {toClaim.length > 0 && (
        <section className="card list-card" aria-labelledby="detect-title">
          <div className="card-head">
            <h2 id="detect-title">Cobros de más que puedes reclamar</h2>
            <span className="hint">Detectados en tus tickets</span>
          </div>
          <ul className="claim-list">
            {toClaim.map((o) => (
              <li key={o.id}>
                <span className="ico tone-warn">
                  <MailIcon />
                </span>
                <span className="what">
                  <b>{o.title}</b>
                  <span>{o.detail}</span>
                </span>
                <span className="num">{formatMoney(o.amount)}</span>
                <span className="row-actions">
                  {(
                    <Link className="btn ghost sm" href={`/gastos/${o.id.slice(6)}`}>
                      Ver ticket
                    </Link>
                  )}
                  <ClaimInvoiceButton invoiceId={o.id.slice(6)} label="Preparar reclamación" />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card list-card" aria-labelledby="open-title">
        <div className="card-head">
          <h2 id="open-title">En curso</h2>
          <span className="hint">Si en 15 días no contestan, te avisamos para insistir</span>
        </div>
        {c.open.length === 0 ? (
          <div className="all-clear tone-accent">
            <span className="ico">
              <CheckIcon />
            </span>
            <b>Nada en curso</b>
            <span>Cuando prepares una reclamación aparecerá aquí hasta que se resuelva.</span>
          </div>
        ) : (
          <ClaimRows items={c.open} />
        )}
      </section>

      {done.length > 0 && (
        <section className="card list-card" aria-labelledby="done-title">
          <div className="card-head">
            <h2 id="done-title">Resueltas</h2>
          </div>
          <ClaimRows items={done} />
        </section>
      )}
    </>
  );
}

function ClaimRows({ items }: { items: Awaited<ReturnType<typeof claimList>>["items"] }) {
  return (
    <ul className="claim-list">
      {items.map((x) => (
        <li key={x.id}>
          <Link href={`/reclamaciones/${x.id}`} className="claim-link">
            <span className={`ico ${x.status === "GANADA" ? "tone-accent" : x.waiting ? "tone-warn" : "tone-mark"}`}>
              <MailIcon />
            </span>
            <span className="what">
              <b>
                {x.merchantName} · {CLAIM_KIND_LABELS[x.kind as ClaimKind]}
              </b>
              <span>
                {x.sentAt ? `Enviada el ${formatDate(x.sentAt)}` : `Preparada el ${formatDate(x.createdAt)}`}
                {x.waiting && " · sin respuesta, toca insistir"}
              </span>
            </span>
            <span className="num">{x.status === "GANADA" ? `+${formatMoney(x.recovered ?? 0)}` : x.amount ? formatMoney(x.amount) : "—"}</span>
            <span className={`chip claim-${x.status}`}>{CLAIM_STATUS_LABELS[x.status as ClaimStatus]}</span>
            <ArrowRightIcon className="go" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
