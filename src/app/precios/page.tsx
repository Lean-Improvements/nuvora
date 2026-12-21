import Link from "next/link";
import { priceInsights } from "@/lib/premium";
import { REFERENCE_INFLATION } from "@/lib/domain/inflation";
import { normalizeText } from "@/lib/domain/article";
import { formatDate, formatMoney } from "@/lib/format";
import { Comparison } from "@/components/PriceComparison";
import { ShoppingPlanner } from "@/components/ShoppingPlanner";
import { CartIcon, ScaleIcon, ShrinkIcon, TrendUpIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Precios" };

const pct = (x: number) => `${x > 0 ? "+" : ""}${(Math.round(x * 1000) / 10).toLocaleString("es-ES")} %`;
const VIEWS = [
  { key: "comparar", label: "Dónde es más barato", Icon: ScaleIcon },
  { key: "inflacion", label: "Tu inflación", Icon: TrendUpIcon },
  { key: "compra", label: "Lista de la compra", Icon: CartIcon },
] as const;

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ vista?: string; q?: string }> }) {
  const sp = await searchParams;
  const view = VIEWS.find((v) => v.key === sp.vista)?.key ?? "comparar";
  const q = sp.q?.trim() ?? "";
  const data = await priceInsights();

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Precios</span>
          <h1>Paga menos por lo mismo</h1>
          <p className="sub">Con los precios de tus propios tickets: en qué tienda te sale más barato cada cosa, cuánto te han subido a ti los precios y dónde hacer la compra de la semana.</p>
        </div>
      </div>

      <nav className="tabs view-tabs" aria-label="Vista">
        {VIEWS.map(({ key, label, Icon }) => (
          <Link key={key} href={key === "comparar" ? "/precios" : `/precios?vista=${key}`} aria-current={view === key ? "true" : undefined}>
            <Icon /> {label}
          </Link>
        ))}
      </nav>

      {view === "comparar" && <Comparison needle={normalizeText(q)} q={q} />}
      {view === "inflacion" && <Inflation data={data} />}
      {view === "compra" &&
        (data.basket.length === 0 ? (
          <div className="card empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <CartIcon />
            </span>
            <p>Cuando tengas unos meses de tickets del súper, Nuvora sabrá qué compras siempre y te dirá dónde te sale más barato.</p>
          </div>
        ) : (
          <ShoppingPlanner items={data.basket} />
        ))}
    </>
  );
}

function Inflation({ data }: { data: Awaited<ReturnType<typeof priceInsights>> }) {
  const { inflation, shrink } = data;
  const rate = inflation.rate;
  const max = Math.max(...inflation.months.map((m) => m.index), 100);
  const min = Math.min(...inflation.months.map((m) => m.index), 100);
  const span = Math.max(1, max - min);
  const points = inflation.months.map((m, i) => `${(i / Math.max(1, inflation.months.length - 1)) * 300},${70 - ((m.index - min) / span) * 60}`).join(" ");
  const rising = inflation.items.filter((i) => i.change > 0);

  return (
    <>
      <div className="kpis three">
        <div className={`card kpi ${rate != null && rate > REFERENCE_INFLATION ? "tone-warn" : "tone-accent"}`}>
          <span className="big">{rate == null ? "—" : pct(rate)}</span>
          <span className="label">Tu inflación</span>
          <span className="amount">en el último año, según lo que compras</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{pct(REFERENCE_INFLATION)}</span>
          <span className="label">Referencia general</span>
          <span className="amount">orientativa, no es el dato oficial del mes</span>
        </div>
        <div className={`card kpi ${shrink.length ? "tone-mark" : "tone-neutral"}`}>
          <span className="big">{shrink.length}</span>
          <span className="label">Reduflación</span>
          <span className="amount">mismo precio, menos producto</span>
        </div>
      </div>

      {rate != null && (
        <p className="notice">
          <TrendUpIcon />
          <span>
            {rate > REFERENCE_INFLATION
              ? `Lo que tú compras ha subido más que la referencia general. Mira en «Dónde es más barato» si otra tienda te sale mejor.`
              : `Lo que tú compras ha subido menos que la referencia general. ¡Bien elegido!`}
          </span>
        </p>
      )}

      {shrink.length > 0 && (
        <section className="card list-card" aria-labelledby="shrink-title">
          <div className="card-head">
            <h2 id="shrink-title">
              <ShrinkIcon className="h-ico" /> Reduflación: te dan menos por lo mismo
            </h2>
            <span className="hint">El precio no cambia, pero el paquete trae menos</span>
          </div>
          <ul className="shrink-list">
            {shrink.map((s) => (
              <li key={`${s.invoiceId}-${s.newName}`}>
                <span className="what">
                  <b>{s.newName}</b>
                  <span>
                    {s.merchantName} · desde el {formatDate(s.date)}
                  </span>
                </span>
                <span className="shrink-sizes">
                  <s>
                    {s.oldSize} {s.sizeUnit}
                  </s>{" "}
                  → {s.newSize} {s.sizeUnit}
                </span>
                <span className="num">
                  {formatMoney(s.oldPrice)} → {formatMoney(s.newPrice)}
                </span>
                <span className="chip NEEDS_REVIEW">{pct(s.effectiveRise)} de verdad</span>
                <Link className="btn ghost sm" href={`/gastos/${s.invoiceId}`}>
                  Ver ticket
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="panels">
        <section className="card card-pad" aria-labelledby="idx-title">
          <div className="card-head">
            <h2 id="idx-title">Lo que te cuesta tu cesta</h2>
            <span className="hint">100 = primer mes</span>
          </div>
          {inflation.months.length < 2 ? (
            <p className="muted">Aún no hay meses suficientes.</p>
          ) : (
            <>
              <svg viewBox="-4 -4 308 82" className="trend-line" role="img" aria-label={`Índice de precios de tu cesta, de ${inflation.months[0].index} a ${inflation.months[inflation.months.length - 1].index}`}>
                <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <div className="spark-axis">
                <span>{inflation.months[0].month}</span>
                <span>{inflation.months[inflation.months.length - 1].month}</span>
              </div>
            </>
          )}
        </section>

        <section className="card list-card" aria-labelledby="up-title">
          <div className="card-head">
            <h2 id="up-title">Lo que más te ha subido</h2>
            <span className="hint">Mismo producto y misma tienda</span>
          </div>
          {rising.length === 0 ? (
            <p className="muted" style={{ padding: "0 22px 22px" }}>
              Nada ha subido en el último año.
            </p>
          ) : (
            <ul className="mini-list">
              {rising.slice(0, 8).map((i) => (
                <li key={i.key}>
                  <span className="row-plain">
                    <span className="what">
                      <b>{i.name}</b>
                      <span>
                        {i.merchantName} · {formatMoney(i.firstPrice)} → {formatMoney(i.lastPrice)} / {i.unit}
                      </span>
                    </span>
                    <span className="chip NEEDS_REVIEW">{pct(i.change)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
