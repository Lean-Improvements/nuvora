import Link from "next/link";
import type { ReactNode } from "react";
import { latestSavings } from "@/lib/savings";
import { SavingsStatus } from "@/components/SavingsStatus";
import { KIND_LABELS, SAVINGS_RULES, type Opportunity, type OpportunityKind } from "@/lib/domain/savings";
import { formatDate, formatMoney } from "@/lib/format";
import { achieved, claimList } from "@/lib/premium";
import { ACHIEVED_LABELS, type AchievedKind } from "@/lib/domain/achieved";
import { ClaimInvoiceButton } from "@/components/PremiumButtons";
import { AlertIcon, ArrowRightIcon, CheckCircleIcon, PiggyIcon, RepeatIcon, SparkIcon, TrendUpIcon, UploadIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

const KIND_STYLE: Record<OpportunityKind, { tone: string; icon: ReactNode }> = {
  BILLING_ERROR: { tone: "tone-warn", icon: <AlertIcon /> },
  PRICE_INCREASE: { tone: "tone-mark", icon: <TrendUpIcon /> },
  CHEAPER_SUPPLIER: { tone: "tone-accent", icon: <SparkIcon /> },
  SUBSCRIPTION_OVERLAP: { tone: "tone-mark", icon: <RepeatIcon /> },
  TARIFF_COMPARE: { tone: "tone-neutral", icon: <PiggyIcon /> },
};

const CONFIDENCE: Record<Opportunity["confidence"], string> = {
  alta: "Segura: sale de tus tickets",
  media: "Probable: si es el mismo producto",
  estimada: "Estimación: depende de negociar",
};

const KINDS = Object.keys(KIND_LABELS) as OpportunityKind[];

/** «lunes, 14 de diciembre de 2026, 14:41:05», en hora de Madrid. */
const WHEN = new Intl.DateTimeFormat("es-ES", { dateStyle: "full", timeStyle: "medium", timeZone: "Europe/Madrid" });

export default async function SavingsPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  const filter = KINDS.includes(tipo as OpportunityKind) ? (tipo as OpportunityKind) : undefined;
  // Se muestra el último cálculo guardado; se rehace al subir o cambiar gastos y con «Recalcular».
  const [saved, ach, claims] = await Promise.all([latestSavings(), achieved(), claimList()]);
  const claimBySource = new Map(claims.items.map((c) => [c.sourceKey, c.id]));
  const r = saved.report;
  const shown = filter ? r.opportunities.filter((o) => o.kind === filter) : r.opportunities;
  const pct = (x: number) => `${Math.round(x * 100)} %`;

  return (
    <>
      <section className="hero fade-in" aria-label="Resumen de ahorro">
        <div>
          <span className="eyebrow">Asesor de ahorro</span>
          <h1>
            {r.opportunities.length === 0 ? (
              <>
                De momento <em>no vemos dónde recortar</em>
              </>
            ) : (
              <>
                Puedes ahorrar unos <em>{formatMoney(r.yearly)}</em> al año
              </>
            )}
          </h1>
          <p className="lead">
            {r.once > 0 && (
              <>
                Y recuperar <b>{formatMoney(r.once)}</b> que te han cobrado de más.{" "}
              </>
            )}
            Nuvora compara tus tickets y recibos entre sí: precios que suben, productos más baratos en otra tienda, suscripciones repetidas,
            cobros de más y tarifas que conviene revisar.
          </p>
          <div className="hero-stats">
            <div className="hero-stat">
              <div className="v">{r.opportunities.length}</div>
              <div className="k">{r.opportunities.length === 1 ? "oportunidad" : "oportunidades"}</div>
            </div>
            <a className="hero-stat gold" href="#conseguido">
              <div className="v">{formatMoney(ach.total)}</div>
              <div className="k">ya ahorrados con Nuvora →</div>
            </a>
            <div className="hero-stat">
              <div className="v">{r.analyzedInvoices}</div>
              <div className="k">gastos analizados</div>
            </div>
          </div>
        </div>
        <div className="hero-art savings-art" aria-hidden="true">
          <PiggyIcon width={150} height={150} strokeWidth={1.2} />
        </div>
      </section>

      <section className="card card-pad achieved" id="conseguido" aria-labelledby="ach-title">
        <div className="card-head">
          <h2 id="ach-title">
            <PiggyIcon className="h-ico" /> Lo que ya has ahorrado: {formatMoney(ach.total)}
          </h2>
          <Link className="hint" href="/metas">
            Apártalo en una meta →
          </Link>
        </div>
        <div className="ach-kinds">
          {(Object.keys(ACHIEVED_LABELS) as AchievedKind[]).map((k) => (
            <div key={k} className={ach.byKind[k] ? "on" : undefined}>
              <b>{formatMoney(ach.byKind[k])}</b>
              <span>{ACHIEVED_LABELS[k]}</span>
            </div>
          ))}
        </div>
        {ach.items.length > 0 && (
          <details className="ach-items">
            <summary>De dónde sale ({ach.items.length})</summary>
            <ul className="mini-list">
              {ach.items.map((i) => (
                <li key={`${i.kind}-${i.href}-${i.title}`}>
                  <Link href={i.href}>
                    <span className="what">
                      <b>{i.title}</b>
                      <span>
                        {formatDate(i.date)} · {i.detail}
                      </span>
                    </span>
                    <span className="num pos">+{formatMoney(i.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <h2 className="section-title" id="consejos">
        Dónde puedes ahorrar más
      </h2>

      <SavingsStatus
        snapshotId={saved.id}
        calculatedAtIso={saved.calculatedAt.toISOString()}
        calculatedAtText={WHEN.format(saved.calculatedAt)}
        reason={saved.reason}
        delta={saved.delta}
      />

      {r.opportunities.length > 0 && (
        <nav className="tabs savings-tabs" aria-label="Filtrar por tipo">
          <Link href="/ahorro" aria-current={!filter ? "true" : undefined}>
            Todas<span className="count">{r.opportunities.length}</span>
          </Link>
          {KINDS.map((k) => {
            const n = r.opportunities.filter((o) => o.kind === k).length;
            return n ? (
              <Link key={k} href={`/ahorro?tipo=${k}`} aria-current={filter === k ? "true" : undefined}>
                {KIND_LABELS[k]}
                <span className="count">{n}</span>
              </Link>
            ) : null;
          })}
        </nav>
      )}

      {r.opportunities.length === 0 ? (
        <section className="card empty">
          <span className="ico tone-accent" style={{ width: 56, height: 56, borderRadius: "50%" }}>
            <CheckCircleIcon />
          </span>
          <p>
            No hay subidas de precio, cobros de más ni suscripciones repetidas a la vista. Cuantos más tickets subas (y más productos tengan), más
            comparaciones puede hacer.
          </p>
          <Link className="btn" href="/subir">
            <UploadIcon /> Subir tickets
          </Link>
        </section>
      ) : (
        <ul className="opps">
          {shown.map((o) => {
            const s = KIND_STYLE[o.kind];
            return (
              <li key={o.id} className={`card opp ${s.tone} fade-in`}>
                <span className="ico">{s.icon}</span>
                <div className="opp-body">
                  <div className="opp-tags">
                    <span className="opp-kind">{KIND_LABELS[o.kind]}</span>
                    <span className={`conf conf-${o.confidence}`}>{CONFIDENCE[o.confidence]}</span>
                  </div>
                  <h2>{o.title}</h2>
                  <p>{o.detail}</p>
                  <dl className="opp-evidence">
                    {o.evidence.map((e) => (
                      <div key={e.label}>
                        <dt>{e.label}</dt>
                        <dd>{e.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {(o.links.length > 0 || o.kind === "BILLING_ERROR") && (
                    <div className="decision">
                      {o.kind === "BILLING_ERROR" &&
                        (claimBySource.has(o.id) ? (
                          <Link className="btn sm mark" href={`/reclamaciones/${claimBySource.get(o.id)}`}>
                            Ver reclamación
                          </Link>
                        ) : (
                          <ClaimInvoiceButton invoiceId={o.id.slice(6)} />
                        ))}
                      {o.links.map((l, i) => (
                        <Link key={l.href} className={`btn sm${i || o.kind === "BILLING_ERROR" ? " ghost" : ""}`} href={l.href}>
                          {l.label} {i === 0 && <ArrowRightIcon />}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <div className="opp-amount">
                  <b>{formatMoney(o.amount)}</b>
                  <span>{o.recurrence === "year" ? "al año" : "a reclamar"}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <details className="card card-pad how-calc">
        <summary>
          <h2>Cómo se calcula</h2>
        </summary>
        <ul>
          <li>
            <b>Cobro de más.</b> La suma de los productos frente al total cobrado (o base + IVA frente al total). Si te cobraron de más, es dinero que
            recuperas una vez: guarda el ticket y reclámalo.
          </li>
          <li>
            <b>Subida de precio.</b> Último precio de un producto o suscripción frente al más bajo que pagaste antes en el mismo comercio, si sube más
            de un {pct(SAVINGS_RULES.minPriceIncrease)}. Se multiplica por lo que compraste en los últimos {SAVINGS_RULES.windowDays} días.
          </li>
          <li>
            <b>Más barato en otra tienda.</b> El mismo producto (mismo nombre y unidad) comprado en otro comercio por menos, con más de un{" "}
            {pct(SAVINGS_RULES.minSupplierGap)} de diferencia. Supone que es el mismo producto: compruébalo.
          </li>
          <li>
            <b>Suscripciones repetidas.</b> Dos o más servicios del mismo tipo activos a la vez (vídeo, música, gimnasio). El ahorro es dar de baja el
            más barato; depende de si los usas.
          </li>
          <li>
            <b>Comparar tarifa.</b> Luz, gas, agua, teléfono o seguros en los que has gastado más de {formatMoney(SAVINGS_RULES.tariffThreshold)} en el
            último año. Se estima un {pct(SAVINGS_RULES.tariffSaving)} de ahorro pidiendo oferta a otras compañías; puede ser más o menos.
          </li>
          <li>
            No se cuentan los duplicados, y si dos consejos hablan del mismo producto, el total anual solo suma el mayor. Los cobros repetidos que
            se detectaron aparecen como dinero ya ahorrado.
          </li>
        </ul>
      </details>
    </>
  );
}
