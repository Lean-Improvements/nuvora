import Link from "next/link";
import { goals } from "@/lib/premium";
import { cashflow } from "@/lib/income";
import { formatDate, formatMoney } from "@/lib/format";
import { GOAL_ICON_LABELS, type GoalIcon, type GoalState } from "@/lib/domain/goals";
import { ContributeForm, GoalForm } from "@/components/PremiumForms";
import { AllocateButton, DeleteGoalButton } from "@/components/PremiumButtons";
import { CarIcon, GiftIcon, HomeIcon, PiggyIcon, PlaneIcon, ShieldIcon, TargetIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Metas" };

const ICONS: Record<GoalIcon, (p: { className?: string }) => React.ReactNode> = { viaje: PlaneIcon, casa: HomeIcon, coche: CarIcon, colchon: ShieldIcon, regalo: GiftIcon, meta: TargetIcon };
const STATE: Record<GoalState, { label: string; tone: string }> = {
  conseguida: { label: "¡Conseguida!", tone: "OK" },
  "en-camino": { label: "Vas bien", tone: "OK" },
  retrasada: { label: "Vas con retraso", tone: "NEEDS_REVIEW" },
  "sin-fecha": { label: "Sin fecha", tone: "DUPLICATE" },
};
const monthYear = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function GoalsPage() {
  const [g, flow] = await Promise.all([goals(), cashflow()]);
  const needed = g.goals.reduce((s, x) => s + (x.progress.monthlyNeeded ?? 0), 0);
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Metas de ahorro</span>
          <h1>Ahorra para lo que te importa</h1>
          <p className="sub">Ponle nombre y fecha a lo que quieres. Nuvora te dice cuánto apartar cada mes y puedes mover a tus metas lo que ya te ha ahorrado.</p>
        </div>
      </div>

      <div className="kpis three">
        <div className="card kpi tone-accent">
          <span className="big">{formatMoney(g.totalSaved)}</span>
          <span className="label">Ahorrado en metas</span>
          <span className="amount">{g.goals.length} {g.goals.length === 1 ? "meta" : "metas"}</span>
        </div>
        <div className="card kpi tone-neutral">
          <span className="big">{formatMoney(needed)}</span>
          <span className="label">Al mes</span>
          <span className="amount">para llegar a tiempo a todas</span>
        </div>
        <div className={`card kpi ${g.unallocated > 0 ? "tone-mark" : "tone-neutral"}`}>
          <span className="big">{formatMoney(g.unallocated)}</span>
          <span className="label">Ahorro por apartar</span>
          <span className="amount">lo que Nuvora te ha ahorrado de {formatMoney(g.achievedTotal)}</span>
        </div>
      </div>

      {flow.hasIncome && needed > 0 && (
        <p className={`notice${flow.averageLeft < needed ? " warn" : ""}`}>
          <PiggyIcon />
          <span>
            {flow.averageLeft >= needed
              ? `Te sobran de media ${formatMoney(flow.averageLeft)} al mes: te llega para apartar los ${formatMoney(needed)} que piden tus metas.`
              : flow.averageLeft > 0
                ? `Tus metas piden ${formatMoney(needed)} al mes y de media te sobran ${formatMoney(flow.averageLeft)}. Recorta gastos o alarga alguna fecha.`
                : `Tus metas piden ${formatMoney(needed)} al mes, pero de media gastas todo lo que ingresas.`}
          </span>
          <Link className="btn sm" href="/ingresos">
            Ver ingresos
          </Link>
        </p>
      )}

      <div className="goals-layout">
        <div className="goal-cards">
          {g.goals.length === 0 && (
            <div className="card empty">
              <span className="ico tone-neutral" style={{ width: 56, height: 56, borderRadius: "50%" }}>
                <TargetIcon />
              </span>
              <p>Crea tu primera meta: un viaje, un colchón para imprevistos, el coche…</p>
            </div>
          )}
          {g.goals.map((goal) => {
            const p = goal.progress;
            const Icon = ICONS[goal.icon as GoalIcon] ?? TargetIcon;
            const st = STATE[p.state];
            return (
              <section key={goal.id} className="card card-pad goal-card" style={{ ["--goal" as string]: goal.color }}>
                <div className="goal-top">
                  <span className="goal-ico">
                    <Icon />
                  </span>
                  <div>
                    <h2>{goal.name}</h2>
                    <span className="muted">
                      {GOAL_ICON_LABELS[goal.icon as GoalIcon] ?? "Meta"}
                      {goal.deadline && ` · para ${monthYear.format(goal.deadline)}`}
                    </span>
                  </div>
                  <span className={`chip ${st.tone}`}>{st.label}</span>
                </div>
                <div className="goal-amounts">
                  <span className="big">{formatMoney(p.saved)}</span>
                  <span className="muted">de {formatMoney(goal.target)}</span>
                  <span className="pct">{Math.round(p.ratio * 100)} %</span>
                </div>
                <span className="meter-bar goal" aria-hidden="true">
                  <span style={{ width: `${p.ratio * 100}%`, background: goal.color }} />
                </span>
                <p className="goal-advice">
                  {p.state === "conseguida"
                    ? "¡Lo tienes! Disfrútalo."
                    : p.monthlyNeeded != null
                      ? `Aparta ${formatMoney(p.monthlyNeeded)} al mes durante ${p.monthsLeft} ${p.monthsLeft === 1 ? "mes" : "meses"} para llegar a tiempo.`
                      : `Te faltan ${formatMoney(p.remaining)}.`}
                  {p.state !== "conseguida" && p.pace > 0 && p.projectedDate && ` A tu ritmo (${formatMoney(p.pace)}/mes) llegarías en ${monthYear.format(p.projectedDate)}.`}
                </p>
                <div className="goal-actions">
                  <ContributeForm goalId={goal.id} />
                  {g.unallocated > 0 && p.state !== "conseguida" && <AllocateButton goalId={goal.id} amount={formatMoney(g.unallocated)} />}
                </div>
                {goal.contributions.length > 0 && (
                  <details className="goal-history">
                    <summary>Movimientos ({goal.contributions.length})</summary>
                    <ul>
                      {goal.contributions.map((c) => (
                        <li key={c.id}>
                          <span>{formatDate(c.date)}</span>
                          <span>{c.source === "ahorro" ? <><PiggyIcon /> {c.note}</> : c.note ?? (c.amount > 0 ? "Aportación" : "Retirada")}</span>
                          <span className={`num ${c.amount < 0 ? "neg" : ""}`}>{formatMoney(c.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <div className="goal-foot">
                  <DeleteGoalButton goalId={goal.id} name={goal.name} />
                </div>
              </section>
            );
          })}
        </div>
        <aside className="card card-pad">
          <h2>Nueva meta</h2>
          <GoalForm />
        </aside>
      </div>
    </>
  );
}
