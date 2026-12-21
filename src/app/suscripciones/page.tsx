import Link from "next/link";
import { subscriptions } from "@/lib/household";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { Avatar, CategoryTag } from "@/components/Supplier";
import { CancelSubscriptionButton, ClaimAfterCancelButton, ClaimCancelButton, UndoCancelButton } from "@/components/PremiumButtons";
import { AlertIcon, CalendarIcon, CheckIcon, RepeatIcon, TrendUpIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Suscripciones" };

const pct = (x: number) => `${x > 0 ? "+" : ""}${(Math.round(x * 1000) / 10).toLocaleString("es-ES")} %`;
const per = { mensual: "mes", bimestral: "2 meses", trimestral: "trimestre", anual: "año" } as const;

type Sub = Awaited<ReturnType<typeof subscriptions>>["subs"][number];

export default async function SubscriptionsPage() {
  const [r, claims] = await Promise.all([subscriptions(), prisma.claim.findMany({ where: { kind: { in: ["BAJA", "COBRO_TRAS_BAJA"] } }, select: { id: true, sourceKey: true } })]);
  const claimFor = (key: string) => claims.find((c) => c.sourceKey === key)?.id ?? null;
  const rising = r.active.filter((s) => s.change >= 0.05 && !s.variable);
  const leaking = r.cancelled.filter((s) => s.chargesAfterCancel.length > 0);
  const savedByCancelling = r.cancelled.reduce((s, x) => s + Math.round(x.yearlyCost / 12), 0);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Suscripciones y recibos</span>
          <h1>Lo que pagas cada mes sin darte cuenta</h1>
          <p className="sub">
            Nuvora detecta los cargos que se repiten (plataformas, gimnasio, móvil, luz, seguros…), avisa si suben y si pagas dos parecidos. Cuando te des de baja, márcalo: si
            te vuelven a cobrar, te prepara la reclamación.
          </p>
        </div>
      </div>

      <div className="kpis">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(r.monthlyTotal)}</span>
          <span className="label">Al mes</span>
          <span className="amount">{formatMoney(r.yearlyTotal)} al año</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{r.active.length}</span>
          <span className="label">Activas</span>
          <span className="amount">{r.cancelled.length ? `${r.cancelled.length} dadas de baja (−${formatMoney(savedByCancelling)}/mes)` : "ninguna dada de baja"}</span>
        </div>
        <div className={`card kpi ${rising.length ? "tone-warn" : "tone-accent"}`}>
          <span className="big">{rising.length}</span>
          <span className="label">{rising.length === 1 ? "Ha subido" : "Han subido"}</span>
          <span className="amount">desde el primer cargo</span>
        </div>
        <div className={`card kpi ${r.overlaps.length ? "tone-mark" : "tone-neutral"}`}>
          <span className="big">{r.overlaps.length}</span>
          <span className="label">{r.overlaps.length === 1 ? "Solape" : "Solapes"}</span>
          <span className="amount">servicios del mismo tipo</span>
        </div>
      </div>

      {leaking.map((s) => {
        const id = claimFor(`trasbaja-${s.merchantKey}`);
        return (
          <p key={s.merchantKey} className="notice warn">
            <AlertIcon />
            <span>
              Te diste de baja de <b>{s.merchantName}</b> el {formatDate(s.cancel!.cancelledAt)} y te han cobrado{" "}
              <b>{formatMoney(s.chargesAfterCancel.reduce((a, c) => a + c.amount, 0))}</b> después ({s.chargesAfterCancel.map((c) => formatDate(c.date)).join(", ")}).
            </span>
            {id ? (
              <Link className="btn sm" href={`/reclamaciones/${id}`}>
                Ver reclamación
              </Link>
            ) : (
              <ClaimAfterCancelButton merchantKey={s.merchantKey} />
            )}
          </p>
        );
      })}

      {r.overlaps.map(({ group, subs }) => (
        <p key={group.key} className="notice">
          <RepeatIcon />
          <span>
            Pagas {subs.length} {group.label}: <b>{subs.map((s) => s.merchantName).join(" y ")}</b>, {formatMoney(subs.reduce((s, x) => s + x.yearlyCost, 0))} al año entre
            todas. ¿Las usas todas? Si dejas una, dale a «Pedir la baja».
          </span>
        </p>
      ))}

      <section className="card list-card" aria-labelledby="subs-title">
        <div className="card-head">
          <h2 id="subs-title">
            {r.active.length} {r.active.length === 1 ? "cargo activo" : "cargos activos"}
          </h2>
          <span className="hint">De más caro a más barato al año</span>
        </div>
        {r.active.length === 0 ? (
          <div className="empty">
            <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
              <RepeatIcon />
            </span>
            <p>Aún no hay cargos que se repitan. Aparecerán cuando subas dos o más recibos del mismo comercio.</p>
          </div>
        ) : (
          <ul className="subs-list">
            {r.active.map((s) => (
              <SubRow key={s.merchantKey} s={s}>
                {claimFor(`baja-${s.merchantKey}`) ? (
                  <Link className="btn ghost sm" href={`/reclamaciones/${claimFor(`baja-${s.merchantKey}`)}`}>
                    Ver escrito de baja
                  </Link>
                ) : (
                  <ClaimCancelButton merchantKey={s.merchantKey} />
                )}
                <CancelSubscriptionButton merchantKey={s.merchantKey} name={s.merchantName} />
              </SubRow>
            ))}
          </ul>
        )}
      </section>

      {r.cancelled.length > 0 && (
        <section className="card list-card" aria-labelledby="cancel-title">
          <div className="card-head">
            <h2 id="cancel-title">Dadas de baja</h2>
            <span className="hint">Nuvora vigila que no te vuelvan a cobrar</span>
          </div>
          <ul className="subs-list">
            {r.cancelled.map((s) => (
              <SubRow key={s.merchantKey} s={s} cancelled>
                <UndoCancelButton merchantKey={s.merchantKey} />
              </SubRow>
            ))}
          </ul>
        </section>
      )}

      {r.stopped.length > 0 && (
        <section className="card list-card" aria-labelledby="stopped-title">
          <div className="card-head">
            <h2 id="stopped-title">Sin cargos recientes</h2>
            <span className="hint">Ya debería haber llegado el siguiente cargo. ¿La cancelaste?</span>
          </div>
          <ul className="subs-list">
            {r.stopped.map((s) => (
              <SubRow key={s.merchantKey} s={s} stopped>
                <CancelSubscriptionButton merchantKey={s.merchantKey} name={s.merchantName} />
              </SubRow>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function SubRow({ s, children, cancelled, stopped }: { s: Sub; children?: React.ReactNode; cancelled?: boolean; stopped?: boolean }) {
  const last12 = s.charges.slice(-12);
  const max = Math.max(...last12.map((x) => x.amount));
  return (
    <li className={`sub-row${cancelled || stopped ? " stopped" : ""}`}>
      <Avatar name={s.merchantName} category={s.category} size={44} />
      <div className="sub-main">
        <b>{s.merchantId ? <Link href={`/comercios/${s.merchantId}`}>{s.merchantName}</Link> : s.merchantName}</b>
        <span className="sub-meta">
          <CategoryTag category={s.category} /> · {s.frequency} · {s.charges.length} cargos desde {formatDate(s.charges[0].date)}
        </span>
        <span className="sub-flags">
          {s.variable && <span className="flag neutral">Importe variable</span>}
          {!s.variable && s.change >= 0.05 && (
            <span className="flag up">
              <TrendUpIcon /> {pct(s.change)} ({formatMoney(s.firstAmount)} → {formatMoney(s.lastAmount)})
            </span>
          )}
          {cancelled ? (
            s.chargesAfterCancel.length > 0 ? (
              <span className="flag warn">
                <AlertIcon /> Baja el {formatDate(s.cancel!.cancelledAt)}, pero te siguen cobrando
              </span>
            ) : (
              <span className="flag next">
                <CheckIcon /> Baja el {formatDate(s.cancel!.cancelledAt)}: sin cargos desde entonces
              </span>
            )
          ) : stopped ? (
            <span className="flag warn">
              <AlertIcon /> Sin cargos desde {formatDate(s.lastDate)}
            </span>
          ) : (
            <span className="flag next">
              <CalendarIcon /> Próximo: {formatDate(s.nextDate)}
            </span>
          )}
        </span>
        <span className="spark" aria-hidden="true">
          {last12.map((c) => (
            <i key={c.invoiceId} className={s.cancel && c.date > s.cancel.cancelledAt ? "after" : undefined} style={{ height: `${Math.max(12, (c.amount / max) * 100)}%` }} title={`${formatDate(c.date)}: ${formatMoney(c.amount)}`} />
          ))}
        </span>
        {children && <span className="row-actions">{children}</span>}
      </div>
      <div className="sub-amount">
        <b>{s.variable ? `≈ ${formatMoney(s.averageAmount)}` : formatMoney(s.lastAmount)}</b>
        <span>al {per[s.frequency]}</span>
        <span className="yearly">{formatMoney(s.yearlyCost)} al año</span>
      </div>
    </li>
  );
}
