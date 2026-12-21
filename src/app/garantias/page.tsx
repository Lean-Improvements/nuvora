import Link from "next/link";
import { warrantyList } from "@/lib/premium";
import { formatDate, formatMoney } from "@/lib/format";
import { ClaimWarrantyButton, DeleteWarrantyButton, WarrantyStatusButton } from "@/components/PremiumButtons";
import { ShieldIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Garantías" };

const left = (n: number | null) => (n == null ? "" : n <= 0 ? "hoy" : n === 1 ? "1 día" : n < 60 ? `${n} días` : n < 730 ? `${Math.round(n / 30.4)} meses` : `${Math.round((n / 365) * 10) / 10} años`.replace(".", ","));

type W = Awaited<ReturnType<typeof warrantyList>>["items"][number];

function Row({ w }: { w: W }) {
  const st = w.state;
  return (
    <li className={`warranty${st.urgent ? " urgent" : ""}${st.active ? "" : " past"}`}>
      <span className="ico tone-accent">
        <ShieldIcon />
      </span>
      <span className="what">
        <b>{w.productName}</b>
        <span>
          <Link href={`/gastos/${w.invoice.id}`}>{w.invoice.supplierName ?? "Ticket"}</Link> · {formatDate(w.purchaseDate)} · {formatMoney(w.amount)} · {w.kind}
        </span>
      </span>
      <span className="deadlines">
        {w.status === "RETURNED" ? (
          <span className="chip DUPLICATE">Devuelto</span>
        ) : w.status === "DISMISSED" ? (
          <span className="chip DUPLICATE">Sin seguir</span>
        ) : (
          <>
            {st.returnState && (
              <span className={`deadline ${st.returnState}`}>
                <small>Devolución</small>
                {st.returnState === "cerrada" ? "cerrada" : `quedan ${left(st.returnDaysLeft)}`}
                {w.returnUntil && <em>{formatDate(w.returnUntil)}</em>}
              </span>
            )}
            {st.warrantyState && (
              <span className={`deadline ${st.warrantyState}`}>
                <small>Garantía</small>
                {st.warrantyState === "caducada" ? "caducada" : `quedan ${left(st.warrantyDaysLeft)}`}
                {w.warrantyUntil && <em>{formatDate(w.warrantyUntil)}</em>}
              </span>
            )}
          </>
        )}
      </span>
      <span className="row-actions">
        {st.active && (st.warrantyState === "vigente" || st.warrantyState === "pronto") &&
          (w.claim ? (
            <Link className="btn ghost sm" href={`/reclamaciones/${w.claim.id}`}>
              Ver reclamación
            </Link>
          ) : (
            <ClaimWarrantyButton warrantyId={w.id} />
          ))}
        {st.active && (st.returnState === "abierta" || st.returnState === "pronto") && <WarrantyStatusButton id={w.id} status="RETURNED" label="Lo he devuelto" />}
        {st.active ? <WarrantyStatusButton id={w.id} status="DISMISSED" label="No seguir" /> : <WarrantyStatusButton id={w.id} status="ACTIVE" label="Volver a seguir" />}
        <DeleteWarrantyButton id={w.id} />
      </span>
    </li>
  );
}

export default async function WarrantiesPage() {
  const w = await warrantyList();
  const others = w.active.filter((x) => !x.state.urgent);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Garantías y devoluciones</span>
          <h1>Tus compras, cubiertas</h1>
          <p className="sub">
            Nuvora guarda el ticket de lo que compras de valor y te avisa antes de que se cierre el plazo para devolverlo o de que caduque la garantía (3 años por ley para
            productos nuevos). Si algo falla, te prepara el escrito.
          </p>
        </div>
      </div>

      <div className="kpis three">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(w.coveredValue)}</span>
          <span className="label">En garantía</span>
          <span className="amount">{w.covered.length} productos cubiertos</span>
        </div>
        <div className={`card kpi ${w.returnable.length ? "tone-mark" : "tone-neutral"}`}>
          <span className="big">{w.returnable.length}</span>
          <span className="label">Aún puedes devolver</span>
          <span className="amount">plazo de devolución abierto</span>
        </div>
        <div className={`card kpi ${w.urgent.length ? "tone-warn" : "tone-neutral"}`}>
          <span className="big">{w.urgent.length}</span>
          <span className="label">{w.urgent.length === 1 ? "Plazo a punto de cerrarse" : "Plazos a punto de cerrarse"}</span>
          <span className="amount">devolución en 7 días o garantía en 2 meses</span>
        </div>
      </div>

      {w.urgent.length > 0 && (
        <section className="card list-card" aria-labelledby="urgent-title">
          <div className="card-head">
            <h2 id="urgent-title">Atento a estos plazos</h2>
          </div>
          <ul className="warranty-list">
            {w.urgent.map((x) => (
              <Row key={x.id} w={x} />
            ))}
          </ul>
        </section>
      )}

      <section className="card list-card" aria-labelledby="all-title">
        <div className="card-head">
          <h2 id="all-title">{w.urgent.length ? "El resto" : "Lo que tienes cubierto"}</h2>
          <span className="hint">Se añaden solos al subir un ticket con electrónica, electrodomésticos, ropa o deporte de más de 15 €</span>
        </div>
        {others.length === 0 && w.urgent.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <ShieldIcon />
            </span>
            <p>Aún no sigues ninguna garantía. Sube el ticket de algo que hayas comprado (unos auriculares, una cafetera…) y aparecerá aquí.</p>
          </div>
        ) : (
          <ul className="warranty-list">
            {others.map((x) => (
              <Row key={x.id} w={x} />
            ))}
          </ul>
        )}
      </section>

      {w.past.length > 0 && (
        <details className="card list-card past-block">
          <summary className="card-head">
            <h2>Caducadas, devueltas o sin seguir ({w.past.length})</h2>
          </summary>
          <ul className="warranty-list">
            {w.past.map((x) => (
              <Row key={x.id} w={x} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
