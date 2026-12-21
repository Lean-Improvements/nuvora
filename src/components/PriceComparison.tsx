import Link from "next/link";
import { priceComparison } from "@/lib/household";
import { normalizeText } from "@/lib/domain/article";
import { formatDate, formatMoney } from "@/lib/format";
import { ScaleIcon, SearchIcon } from "./Icons";

/** Productos comprados en varias tiendas: dónde sale más barato cada uno. */
export async function Comparison({ needle, q }: { needle: string; q: string }) {
  const all = await priceComparison();
  const rows = all.filter((p) => !needle || normalizeText(`${p.name} ${p.offers.map((o) => o.merchantName).join(" ")}`).includes(needle));
  const saving = rows.reduce((s, p) => s + p.yearlySaving, 0);
  return (
    <>
      {rows.length > 0 && (
        <p className="notice">
          <ScaleIcon />
          <span>
            Comprando cada producto donde te sale más barato habrías ahorrado <b>{formatMoney(saving)}</b> en el último año.
          </span>
        </p>
      )}
      <section className="card list-card" aria-labelledby="cmp-title">
        <div className="card-head">
          <h2 id="cmp-title">
            {rows.length} {rows.length === 1 ? "producto comprado en varias tiendas" : "productos comprados en varias tiendas"}
          </h2>
          <form className="search" role="search">
            <input type="hidden" name="vista" value="comparar" />
            <SearchIcon />
            <input name="q" defaultValue={q} placeholder="Buscar producto o tienda…" aria-label="Buscar en la comparación" />
          </form>
        </div>
        {rows.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <ScaleIcon />
            </span>
            <p>{q ? `Nada coincide con «${q}».` : "Aún no hay productos comprados en más de una tienda. Sube tickets de distintos súper para comparar."}</p>
          </div>
        ) : (
          <ul className="compare-list">
            {rows.map((p) => {
              const max = p.offers[p.offers.length - 1].lastPrice;
              return (
                <li key={p.key} className="compare-item">
                  <div className="compare-head">
                    <b>{p.name}</b>
                    <span className="muted">por {p.unit}</span>
                    {p.yearlySaving > 0 && <span className="chip OK">Ahorro {formatMoney(p.yearlySaving)} al año</span>}
                  </div>
                  <ol className="offers">
                    {p.offers.map((o, i) => (
                      <li key={o.merchantKey} className={i === 0 ? "best" : undefined}>
                        <span className="store">
                          {i === 0 && <span className="best-tag">Más barato</span>}
                          {o.articleId ? <Link href={`/productos/${o.articleId}`}>{o.merchantName}</Link> : o.merchantName}
                        </span>
                        <span className="bar" aria-hidden="true">
                          <span style={{ width: `${Math.max(8, (o.lastPrice / max) * 100)}%` }} />
                        </span>
                        <span className="num">{formatMoney(o.lastPrice)}</span>
                        <span className="muted when">{formatDate(o.lastDate)}</span>
                      </li>
                    ))}
                  </ol>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
