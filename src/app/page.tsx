import { auth } from "@/auth";
import Link from "next/link";
import { unknownMerchants } from "@/lib/companies";
import { pendingArticles } from "@/lib/articles";
import { latestSavings } from "@/lib/savings";
import { budgets, sharedSummary, subscriptions } from "@/lib/household";
import { achieved, goals, todoList, type TodoItem } from "@/lib/premium";
import { counts, loadExpenses, me, myAmount } from "@/lib/expenses";
import { cashflow } from "@/lib/income";
import { formatDate, formatMoney } from "@/lib/format";
import { categoryColor } from "@/lib/ui";
import { SECTIONS } from "@/lib/nav";
import { StatusChip } from "@/components/StatusChip";
import { CategoryTag } from "@/components/Supplier";
import { HeroArt } from "@/components/HeroArt";
import { AskBox } from "@/components/Search";
import {
  AlertIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  MailIcon,
  PiggyIcon,
  RepeatIcon,
  ShieldIcon,
  SparkIcon,
  TargetIcon,
  TrendUpIcon,
  UploadIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/Icons";

export const dynamic = "force-dynamic";

const todayFmt = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });
const monthFmt = new Intl.DateTimeFormat("es-ES", { month: "long", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });

const TODO_ICONS: Record<TodoItem["icon"], (p: { className?: string }) => React.ReactNode> = {
  alert: AlertIcon,
  shield: ShieldIcon,
  repeat: RepeatIcon,
  mail: MailIcon,
  trend: TrendUpIcon,
  piggy: PiggyIcon,
  spark: SparkIcon,
  wallet: WalletIcon,
};

export default async function HomePage() {
  const now = new Date();
  const firstName = ((await auth())?.user?.name ?? "").split(" ")[0] || "de nuevo";
  const [list, yo, budget, subs, shared, savings, ach, goalData, todos, newMerchants, newProducts, flow] = await Promise.all([
    loadExpenses(),
    me(),
    budgets(now),
    subscriptions(now),
    sharedSummary(),
    latestSavings().then((s) => s.report),
    achieved(now),
    goals(now),
    todoList(now),
    unknownMerchants(),
    pendingArticles(),
    cashflow(now),
  ]);
  const pay = flow.payday;
  const dayFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });

  // Gasto de este mes (tu parte) frente al mes pasado a la misma altura.
  const month = now.toISOString().slice(0, 7);
  const day = now.getUTCDate();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15));
  const prevMonth = prev.toISOString().slice(0, 7);
  const valid = list.filter((e) => counts(e) && e.issueDate);
  const thisMonth = valid.filter((e) => e.issueDate!.toISOString().slice(0, 7) === month);
  const spent = thisMonth.reduce((s, e) => s + myAmount(e, yo.id), 0);
  const prevSoFar = valid
    .filter((e) => e.issueDate!.toISOString().slice(0, 7) === prevMonth && e.issueDate!.getUTCDate() <= day)
    .reduce((s, e) => s + myAmount(e, yo.id), 0);
  const change = prevSoFar > 0 ? (spent - prevSoFar) / prevSoFar : null;

  const byCat = new Map<string, number>();
  for (const e of thisMonth) byCat.set(e.category, (byCat.get(e.category) ?? 0) + myAmount(e, yo.id));
  const cats = [...byCat.entries()].map(([name, amount]) => ({ name, amount })).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);

  const budgetAlerts = budget.lines.filter((l) => l.state === "pasado" || l.state === "cerca");
  const budgetShown = budget.lines.filter((l) => l.limit != null).slice(0, 4);
  const myBalance = shared.balances.find((b) => b.personId === yo.id)?.net ?? 0;
  const owesMe = shared.transfers.filter((t) => t.to === yo.id);
  const iOwe = shared.transfers.filter((t) => t.from === yo.id);
  const name = (id: string) => shared.people.find((p) => p.id === id)?.name ?? "?";
  const recent = valid.slice(0, 7);
  const possible = savings.yearly + savings.once;

  return (
    <>
      <section className="hero fade-in" aria-label="Resumen del mes">
        <div>
          <span className="eyebrow">Hola, {firstName} · {todayFmt.format(now)}</span>
          <h1>
            {flow.hasIncome ? (
              pay.left >= 0 ? (
                <>
                  Te quedan <em>{formatMoney(pay.left)}</em> {pay.payday ? "hasta la nómina" : "este mes"}
                </>
              ) : (
                <>
                  Llevas <em>{formatMoney(-pay.left)}</em> más gastado que ingresado
                </>
              )
            ) : spent === 0 ? (
              <>
                Sube tu primer ticket y <em>empieza a ahorrar</em>
              </>
            ) : (
              <>
                En {monthFmt.format(now)} llevas <em>{formatMoney(spent)}</em>
              </>
            )}
          </h1>
          {flow.hasIncome && (
            <p className="lead">
              Desde {pay.payday ? `tu nómina del ${dayFmt.format(pay.since)}` : "el día 1"} han entrado {formatMoney(pay.income)} y llevas gastados {formatMoney(pay.spent)}. Puedes gastar unos{" "}
              <b>{formatMoney(pay.perDay)} al día</b> durante {pay.daysLeft} días{pay.projected < 0 ? ", pero a este ritmo no llegas" : ""}.
            </p>
          )}
          <p className={flow.hasIncome ? "hero-left" : "lead"}>
            {change == null
              ? flow.hasIncome
                ? `En ${monthFmt.format(now)} llevas ${formatMoney(spent)}.`
                : "Nuvora lee tus tickets, comprueba que no te cobren de más y convierte cada compra en ahorro."
              : change <= 0
                ? `${flow.hasIncome ? `En ${monthFmt.format(now)} llevas ${formatMoney(spent)}: v` : "V"}as un ${Math.round(-change * 100)} % por debajo de ${monthFmt.format(prev)} a estas alturas. ¡Bien!`
                : `${flow.hasIncome ? `En ${monthFmt.format(now)} llevas ${formatMoney(spent)}: v` : "V"}as un ${Math.round(change * 100)} % por encima de ${monthFmt.format(prev)} a estas alturas.`}
            {budgetAlerts.length > 0 && ` ${budgetAlerts.length === 1 ? "Una categoría está" : `${budgetAlerts.length} categorías están`} cerca o por encima de su límite.`}
          </p>
          <div className="hero-actions">
            <Link className="btn mark lg" href="/subir">
              <UploadIcon /> Subir tickets
            </Link>
            <Link className="btn glass lg" href="/ahorro">
              Tu ahorro <ArrowRightIcon />
            </Link>
          </div>
          <div className="hero-stats">
            <Link className="hero-stat gold" href="/ahorro">
              <div className="v">{formatMoney(ach.total)}</div>
              <div className="k">ya ahorrados con Nuvora →</div>
            </Link>
            {flow.rate3 != null && (
              <Link className="hero-stat" href="/ingresos">
                <div className="v">{Math.round(flow.rate3 * 100)} %</div>
                <div className="k">de lo que ganas, ahorrado →</div>
              </Link>
            )}
            {possible > 0 && (
              <Link className="hero-stat" href="/ahorro#consejos">
                <div className="v">{formatMoney(possible)}</div>
                <div className="k">más que puedes ahorrar →</div>
              </Link>
            )}
            <Link className="hero-stat" href="/suscripciones">
              <div className="v">{formatMoney(subs.monthlyTotal)}</div>
              <div className="k">al mes en recibos →</div>
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <HeroArt saved={formatMoney(ach.total)} />
        </div>
      </section>

      <div className="home-top">
        <section className="card card-pad todo" aria-labelledby="todo-title">
          <div className="card-head">
            <h2 id="todo-title">
              <CheckIcon className="h-ico" /> Qué hacer ahora
            </h2>
            <span className="hint">{todos.length === 0 ? "Nada pendiente" : `${todos.length} ${todos.length === 1 ? "cosa" : "cosas"}`}</span>
          </div>
          {todos.length === 0 ? (
            <div className="all-clear tone-accent">
              <span className="ico">
                <CheckIcon />
              </span>
              <b>Todo en orden</b>
              <span>Sin plazos a punto de cerrarse ni cobros que reclamar.</span>
            </div>
          ) : (
            <ul className="todo-list">
              {todos.map((t) => {
                const Icon = TODO_ICONS[t.icon];
                return (
                  <li key={t.key} className={`tone-${t.tone}`}>
                    <Link href={t.href}>
                      <span className="ico">
                        <Icon />
                      </span>
                      <span className="what">
                        <b>{t.title}</b>
                        <span>{t.detail}</span>
                      </span>
                      <span className="cta">
                        {t.cta} <ArrowRightIcon />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {(newMerchants.length > 0 || newProducts.length > 0) && (
            <p className="todo-foot">
              <SparkIcon /> Tus tickets traen {newMerchants.length > 0 && <Link href="/comercios">{newMerchants.length === 1 ? "1 comercio nuevo" : `${newMerchants.length} comercios nuevos`}</Link>}
              {newMerchants.length > 0 && newProducts.length > 0 && " y "}
              {newProducts.length > 0 && <Link href="/productos">{newProducts.length === 1 ? "1 producto nuevo" : `${newProducts.length} productos nuevos`}</Link>}: dalos de alta en un clic.
            </p>
          )}
        </section>
        <AskBox />
      </div>

      <div className="home-grid">
        <section className="card card-pad" aria-labelledby="budget-title">
          <div className="card-head">
            <h2 id="budget-title">
              <WalletIcon className="h-ico" /> Presupuesto de {monthFmt.format(now)}
            </h2>
            <Link className="hint" href="/presupuesto">
              Ver todo
            </Link>
          </div>
          {budgetShown.length === 0 ? (
            <div className="all-clear tone-neutral">
              <span className="ico">
                <WalletIcon />
              </span>
              <b>Sin límites todavía</b>
              <span>Pon un límite mensual a tus categorías y te avisaremos antes de pasarte.</span>
              <Link className="btn sm" href="/presupuesto">
                Poner límites
              </Link>
            </div>
          ) : (
            <ul className="budget-mini">
              {budgetShown.map((l) => (
                <li key={l.category} className={`state-${l.state}`}>
                  <span className="row">
                    <CategoryTag category={l.category} />
                    <span className="num">
                      {formatMoney(l.spent)} <span className="muted">/ {formatMoney(l.limit)}</span>
                    </span>
                  </span>
                  <span className="meter-bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (l.ratio ?? 0) * 100)}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card card-pad" aria-labelledby="goals-title">
          <div className="card-head">
            <h2 id="goals-title">
              <TargetIcon className="h-ico" /> Tus metas
            </h2>
            <Link className="hint" href="/metas">
              Ver metas
            </Link>
          </div>
          {goalData.goals.length === 0 ? (
            <p className="muted">
              ¿Ahorras para algo? <Link href="/metas">Crea una meta</Link> y mueve a ella lo que Nuvora te ahorra.
            </p>
          ) : (
            <ul className="goal-mini">
              {goalData.goals.slice(0, 3).map((g) => (
                <li key={g.id}>
                  <span className="row">
                    <b>{g.name}</b>
                    <span className="num">
                      {formatMoney(g.progress.saved)} <span className="muted">/ {formatMoney(g.target)}</span>
                    </span>
                  </span>
                  <span className="meter-bar goal" aria-hidden="true">
                    <span style={{ width: `${g.progress.ratio * 100}%`, background: g.color }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {goalData.unallocated > 0 && goalData.goals.length > 0 && (
            <Link className="btn sm mark" href="/metas">
              <PiggyIcon /> Apartar {formatMoney(goalData.unallocated)} ahorrados
            </Link>
          )}
        </section>

        <section className="card card-pad" aria-labelledby="upcoming-title">
          <div className="card-head">
            <h2 id="upcoming-title">
              <CalendarIcon className="h-ico" /> Próximos cargos
            </h2>
            <Link className="hint" href="/suscripciones">
              Suscripciones
            </Link>
          </div>
          {subs.upcoming.length === 0 ? (
            <p className="muted">No esperamos ningún cargo en los próximos 30 días.</p>
          ) : (
            <ul className="upcoming">
              {subs.upcoming.slice(0, 5).map((s) => (
                <li key={s.merchantKey}>
                  <span className="when">{shortDate.format(s.nextDate)}</span>
                  <span className="what">
                    <b>{s.merchantName}</b>
                    <span>{s.frequency}</span>
                  </span>
                  <span className="num">{s.variable ? `≈ ${formatMoney(s.averageAmount)}` : formatMoney(s.lastAmount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card card-pad" aria-labelledby="shared-title">
          <div className="card-head">
            <h2 id="shared-title">
              <UsersIcon className="h-ico" /> Compartidos
            </h2>
            <Link className="hint" href="/compartidos">
              Ver saldos
            </Link>
          </div>
          {shared.people.length < 2 ? (
            <p className="muted">
              ¿Compartes gastos de casa o de pareja? <Link href="/compartidos">Añade a las personas</Link> y Nuvora lleva las cuentas.
            </p>
          ) : myBalance === 0 ? (
            <p className="ok-box">
              <CheckIcon /> Estáis en paz.
            </p>
          ) : (
            <div className="balance-mini">
              <span className={`big ${myBalance > 0 ? "pos" : "neg"}`}>{formatMoney(Math.abs(myBalance))}</span>
              <span className="label">{myBalance > 0 ? "te deben" : "debes"}</span>
              <ul>
                {owesMe.map((t) => (
                  <li key={t.from}>
                    {name(t.from)} te debe <b>{formatMoney(t.amount)}</b>
                  </li>
                ))}
                {iOwe.map((t) => (
                  <li key={t.to}>
                    Debes <b>{formatMoney(t.amount)}</b> a {name(t.to)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="panels">
        <section className="card card-pad" aria-labelledby="cat-title">
          <div className="card-head">
            <h2 id="cat-title">En qué se va este mes</h2>
            <span className="hint">Tu parte de cada gasto</span>
          </div>
          {cats.length > 0 ? (
            <div className="donut-row">
              <Donut slices={cats.map((c) => ({ value: c.amount, color: categoryColor(c.name) }))} total={spent} />
              <ul className="legend">
                {cats.map((c) => {
                  const pct = Math.round((c.amount / spent) * 100);
                  return (
                    <li key={c.name}>
                      <i style={{ background: categoryColor(c.name) }} />
                      <Link href={`/gastos?categoria=${encodeURIComponent(c.name)}&desde=${month}-01`}>{c.name}</Link>
                      <em>{formatMoney(c.amount)}</em>
                      <span className="bar">
                        <span style={{ width: `${pct}%`, background: categoryColor(c.name) }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="muted">Aún no hay gastos este mes.</p>
          )}
        </section>

        <section className="card list-card" aria-labelledby="recent-title">
          <div className="card-head">
            <h2 id="recent-title">
              Últimos gastos{" "}
              <Link href="/gastos" className="see-all">
                Ver todos →
              </Link>
            </h2>
          </div>
          <ul className="mini-list">
            {recent.map((e) => (
              <li key={e.id}>
                <Link href={`/gastos/${e.id}`}>
                  <span className="what">
                    <b>{e.supplierName ?? e.fileName}</b>
                    <span>
                      {formatDate(e.issueDate)} · {e.category}
                    </span>
                  </span>
                  <span className="num">{formatMoney(e.totalAmount)}</span>
                  <StatusChip status={e.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="app-map" aria-labelledby="map-title">
        <h2 id="map-title">Todo Nuvora</h2>
        <p className="muted">Cinco secciones, siempre en el mismo sitio. También puedes buscar o preguntar con Ctrl + K.</p>
        <div className="map-grid">
          {SECTIONS.slice(1).map((s) => (
            <div key={s.key} className="card map-card">
              <Link href={s.href} className="map-head">
                <b>{s.label}</b>
                <ArrowRightIcon />
              </Link>
              <p>{s.purpose}</p>
              <ul>
                {s.tabs.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href}>
                      <b>{t.label}</b>
                      <span>{t.hint}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** Donut con círculos de circunferencia 100 (r = 15,915): cada porción es su porcentaje. */
function Donut({ slices, total }: { slices: { value: number; color: string }[]; total: number }) {
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <circle cx="21" cy="21" r="15.915" stroke="var(--band)" />
        {slices.map((s, i) => {
          const pct = (s.value / total) * 100;
          const gap = slices.length > 1 ? 0.6 : 0;
          const el = <circle key={i} cx="21" cy="21" r="15.915" stroke={s.color} strokeDasharray={`${Math.max(pct - gap, 0)} ${100 - pct + gap}`} strokeDashoffset={-offset} />;
          offset += pct;
          return el;
        })}
      </svg>
      <div className="center">
        <b>{formatMoney(total)}</b>
        <span>este mes</span>
      </div>
    </div>
  );
}
