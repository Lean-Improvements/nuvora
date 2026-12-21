import Link from "next/link";
import { friendsOverview } from "@/lib/friends";
import { FRIEND_PRICE_DAYS } from "@/lib/domain/friends";
import { formatMoney } from "@/lib/format";
import { AddFriendForm } from "@/components/PremiumForms";
import { CopyButton, RemoveFriendButton, ShareMineButton, SimulateAcceptButton } from "@/components/PremiumButtons";
import { CartIcon, LockIcon, UsersIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Amigos" };

const DAY = 86400000;
const ago = (d: Date, now: Date) => {
  const days = Math.floor((now.getTime() - d.getTime()) / DAY);
  return days <= 0 ? "hoy" : days === 1 ? "ayer" : days < 7 ? `hace ${days} días` : days < 14 ? "hace 1 semana" : `hace ${Math.floor(days / 7)} semanas`;
};
const unitLabel = (u: string) => (u === "ud" ? "" : ` / ${u}`);
const monthFmt = new Intl.DateTimeFormat("es-ES", { month: "short", year: "numeric", timeZone: "UTC" });

export default async function FriendsPage() {
  const now = new Date();
  const o = await friendsOverview(now);
  const pending = o.friends.filter((f) => f.status !== "AMIGO");

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Amigos</span>
          <h1>Lo que tus amigos pagan menos</h1>
          <p className="sub">
            Tus amigos no ven tus tickets, ni tú los suyos. Nuvora solo cruza precios (producto, tienda y fecha) y te avisa cuando alguno ha encontrado más barato algo que
            tú compras. Nunca sabrás quién lo compró ni qué más había en su cesta.
          </p>
        </div>
      </div>

      <div className="kpis three">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(o.yearly)}</span>
          <span className="label">Podrías ahorrar al año</span>
          <span className="amount">
            en {o.deals.length} {o.deals.length === 1 ? "producto" : "productos"} que tus amigos han visto más baratos
          </span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{o.active}</span>
          <span className="label">{o.active === 1 ? "Amigo" : "Amigos"} en Nuvora</span>
          <span className="amount">{pending.length ? `y ${pending.length} ${pending.length === 1 ? "invitación pendiente" : "invitaciones pendientes"}` : "cruzando precios contigo"}</span>
        </div>
        <div className="card kpi tone-mark">
          <span className="big">{o.iShare.length}</span>
          <span className="label">Precios que compartes</span>
          <span className="amount">
            de {o.iShareStores} tiendas, con {o.sharingWith} {o.sharingWith === 1 ? "amigo" : "amigos"}
          </span>
        </div>
      </div>

      <div className="goals-layout">
        <div className="friends-main">
          <section className="card list-card" aria-labelledby="deals-title">
            <div className="card-head">
              <h2 id="deals-title">
                <CartIcon className="h-ico" /> Más barato, según tus amigos
              </h2>
              <span className="hint">Precios de los últimos {FRIEND_PRICE_DAYS} días</span>
            </div>
            {o.deals.length === 0 ? (
              <p className="empty-line">
                {o.active === 0
                  ? "Cuando tengas amigos en Nuvora, aquí verás lo que ellos encuentran más barato."
                  : "Ahora mismo pagas lo mismo o menos que tus amigos en todo lo que compras. ¡Bien!"}
              </p>
            ) : (
              <ul className="deal-list">
                {o.deals.map((d) => (
                  <li key={d.key}>
                    <div className="deal-what">
                      <b>{d.name}</b>
                      <span>
                        Tú: {formatMoney(d.myPrice)}
                        {unitLabel(d.unit)} en {d.myMerchantName}
                      </span>
                    </div>
                    <div className="deal-best">
                      <span className="deal-price">
                        {formatMoney(d.best.price)}
                        {unitLabel(d.unit)} <em>−{Math.round(d.diff * 100)} %</em>
                      </span>
                      <span>
                        {d.sameStore ? "En tu misma tienda" : `En ${d.best.merchantName}`}
                        {d.newStore && <i className="pill">tienda nueva</i>} · {d.best.friends === 1 ? "lo vio un amigo" : `lo vieron ${d.best.friends} amigos`} {ago(d.best.seenAt, now)}
                      </span>
                      {d.others.length > 0 && (
                        <span className="deal-others">
                          También: {d.others.map((x) => `${formatMoney(x.price)} en ${x.merchantName}`).join(" · ")}
                        </span>
                      )}
                    </div>
                    <div className="deal-save">
                      {d.yearlySaving > 0 ? (
                        <>
                          <b>{formatMoney(d.yearlySaving)}</b>
                          <span>al año</span>
                        </>
                      ) : (
                        <span>—</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <details className="card card-pad share-preview">
            <summary>
              <h2>
                <LockIcon className="h-ico" /> Lo que ven tus amigos de ti
              </h2>
              <span className="hint">{o.iShare.length} precios · sin tickets, sin totales</span>
            </summary>
            <p className="muted">
              Esto es todo lo que sale de tu Nuvora: el último precio de cada producto en cada tienda. Solo compras de tienda: nunca la farmacia, la educación ni los
              donativos, ni tus recibos (luz, seguros, teléfono, suscripciones), ni con quién compartes gastos. Tus amigos no ven tu nombre junto a los precios.
            </p>
            <table className="share-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Tienda</th>
                  <th>Mes</th>
                  <th className="num">Precio</th>
                </tr>
              </thead>
              <tbody>
                {o.iShare.map((p) => (
                  <tr key={`${p.name}|${p.unit}|${p.merchantKey}`}>
                    <td>{p.name}</td>
                    <td>{p.merchantName}</td>
                    <td>{monthFmt.format(p.seenAt)}</td>
                    <td className="num">
                      {formatMoney(p.unitPrice)}
                      {unitLabel(p.unit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>

        <aside className="friends-aside">
          <section className="card card-pad">
            <h2>Tu código de amigo</h2>
            <p className="muted">Dáselo a quien quieras añadir. Solo con él pueden invitarte.</p>
            <div className="friend-code">
              <code>{o.code}</code>
              <CopyButton text={o.code} label="Copiar" />
            </div>
          </section>

          <section className="card card-pad">
            <h2>Tus amigos</h2>
            {o.friends.length === 0 ? (
              <p className="muted">Aún no has añadido a nadie.</p>
            ) : (
              <ul className="friend-list">
                {o.friends.map((f) => (
                  <li key={f.id}>
                    <span className="avatar" style={{ background: f.color }} aria-hidden="true">
                      {f.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="what">
                      <b>{f.name}</b>
                      <span>
                        {f.status === "AMIGO"
                          ? `${f._count.prices} precios cruzados${f.shareMine ? "" : " · no le compartes los tuyos"}`
                          : "Invitación enviada: falta que acepte"}
                      </span>
                    </span>
                    <span className="row-actions">
                      {f.status === "AMIGO" ? <ShareMineButton id={f.id} share={f.shareMine} /> : <SimulateAcceptButton id={f.id} />}
                      <RemoveFriendButton id={f.id} name={f.name} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card card-pad">
            <h2>Añadir un amigo</h2>
            <AddFriendForm />
            <p className="muted small-note">
              <UsersIcon /> Para repartir gastos con alguien (el piso, una cena) usa <Link href="/compartidos">Compartidos</Link>; es otra cosa.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
