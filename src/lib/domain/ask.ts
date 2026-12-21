/**
 * «Pregunta a Nuvora»: responde preguntas en español sobre tus gastos («¿cuánto gasté en el
 * súper este mes?», «¿cuántos cafés he pagado este año?», «¿dónde compro más barato el
 * aceite?»). Sin IA: entiende un conjunto de preguntas habituales y las calcula con tus datos,
 * así que la respuesta siempre es exacta. Función pura.
 */
import { normalizeText } from "./article";
import { formatCents } from "./validation";
import { INCOME_KIND_LABELS, untilPayday, type IncomeKind } from "./income";

export interface AskExpense {
  id: string;
  date: Date;
  merchantName: string;
  category: string;
  total: number;
  /** Tu parte (si es compartido) o el total. */
  mine: number;
  lines: { description: string; amount: number; quantity: number; unit: string }[];
}

export interface AskContext {
  now: Date;
  expenses: AskExpense[];
  categories: readonly string[];
  balance?: { net: number; owesMe: { name: string; amount: number }[]; iOwe: { name: string; amount: number }[] };
  prices?: { name: string; unit: string; offers: { merchantName: string; lastPrice: number }[] }[];
  subscriptions?: { monthly: number; count: number };
  incomes?: { date: Date; amount: number; kind: string; source: string }[];
  /** Lo que tus amigos han visto más barato (sin decir quién). */
  friendDeals?: { name: string; unit: string; price: number; merchantName: string; friends: number; myPrice: number; myMerchantName: string }[];
}

export interface Period {
  from: Date;
  to: Date;
  label: string;
}

export interface Answer {
  ok: boolean;
  title: string;
  text: string;
  amount?: number;
  rows?: { label: string; value: string; href?: string }[];
  href?: string;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const utc = (y: number, m: number, d = 1) => new Date(Date.UTC(y, m, d));
const endOfDay = (d: Date) => new Date(d.getTime() + 86400000 - 1);
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Sinónimos de categorías tal y como se dicen. */
const CATEGORY_WORDS: [string, string][] = [
  ["super", "Supermercado"],
  ["supermercado", "Supermercado"],
  ["supermercados", "Supermercado"],
  ["compra", "Supermercado"],
  ["comida", "Supermercado"],
  ["restaurante", "Restaurantes"],
  ["restaurantes", "Restaurantes"],
  ["comer fuera", "Restaurantes"],
  ["cenas", "Restaurantes"],
  ["bares", "Restaurantes"],
  ["transporte", "Transporte"],
  ["coche", "Transporte"],
  ["casa", "Hogar"],
  ["hogar", "Hogar"],
  ["recibos de casa", "Hogar"],
  ["movil", "Telefonía e internet"],
  ["telefono", "Telefonía e internet"],
  ["internet", "Telefonía e internet"],
  ["salud", "Salud"],
  ["farmacia", "Salud"],
  ["medicinas", "Salud"],
  ["suscripciones", "Suscripciones"],
  ["plataformas", "Suscripciones"],
  ["ocio", "Ocio"],
  ["ropa", "Ropa"],
  ["seguros", "Seguros"],
  ["seguro", "Seguros"],
  ["educacion", "Educación"],
  ["colegio", "Educación"],
  ["tecnologia", "Tecnología"],
  ["electronica", "Tecnología"],
  ["donativos", "Donativos"],
  ["donaciones", "Donativos"],
  ["ong", "Donativos"],
];

const STOP = new Set(
  "cuanto cuanta cuantos cuantas he has ha hemos gaste gastado gastamos gastado gasto gastos llevo llevamos pague pagado pagar pago me costo costaron cuesta en el la los las de del al a un una mi mis tu tus que y o por para con este esta estos estas ultimo ultimos ultima ultimas mes meses ano anos semana dia dias hoy ayer pasado pasada desde hasta veces vez fui ido compre comprado total todo dinero euros sido donde compro mas barato barata sale cual es mayor caro hice".split(
    " ",
  ),
);

export function normalizeQuestion(q: string): string {
  return normalizeText(q.replace(/[¿?¡!]/g, " "));
}

/** Periodo de la pregunta, o null si no dice ninguno. */
export function parsePeriod(q: string, now: Date): Period | null {
  const t = normalizeQuestion(q);
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const today = utc(y, m, now.getUTCDate());
  if (/\bhoy\b/.test(t)) return { from: today, to: endOfDay(today), label: "hoy" };
  if (/\bayer\b/.test(t)) {
    const d = new Date(today.getTime() - 86400000);
    return { from: d, to: endOfDay(d), label: "ayer" };
  }
  if (/\b(esta semana)\b/.test(t)) {
    const dow = (today.getUTCDay() + 6) % 7;
    return { from: new Date(today.getTime() - dow * 86400000), to: endOfDay(today), label: "esta semana" };
  }
  if (/\b(semana pasada)\b/.test(t)) {
    const dow = (today.getUTCDay() + 6) % 7;
    const start = new Date(today.getTime() - (dow + 7) * 86400000);
    return { from: start, to: endOfDay(new Date(start.getTime() + 6 * 86400000)), label: "la semana pasada" };
  }
  const lastN = t.match(/\bultim[oa]s (\d+|dos|tres|seis|doce) (dias|meses|semanas)\b/);
  if (lastN) {
    const words: Record<string, number> = { dos: 2, tres: 3, seis: 6, doce: 12 };
    const n = words[lastN[1]] ?? Number(lastN[1]);
    const days = lastN[2] === "dias" ? n : lastN[2] === "semanas" ? n * 7 : Math.round(n * 30.4);
    return { from: new Date(today.getTime() - (days - 1) * 86400000), to: endOfDay(today), label: `los últimos ${n} ${lastN[2] === "dias" ? "días" : lastN[2]}` };
  }
  if (/\b(mes pasado)\b/.test(t)) return { from: utc(y, m - 1), to: new Date(utc(y, m).getTime() - 1), label: `en ${MONTHS[(m + 11) % 12]}` };
  if (/\b(este mes|en lo que va de mes)\b/.test(t)) return { from: utc(y, m), to: endOfDay(today), label: "este mes" };
  if (/\b(ano pasado)\b/.test(t)) return { from: utc(y - 1, 0), to: new Date(utc(y, 0).getTime() - 1), label: `en ${y - 1}` };
  if (/\b(este ano|en lo que va de ano)\b/.test(t)) return { from: utc(y, 0), to: endOfDay(today), label: "este año" };
  const since = t.match(new RegExp(`\\bdesde (${MONTHS.join("|")})\\b`));
  if (since) {
    const mi = MONTHS.indexOf(since[1]);
    const yy = mi > m ? y - 1 : y;
    return { from: utc(yy, mi), to: endOfDay(today), label: `desde ${since[1]}` };
  }
  const month = t.match(new RegExp(`\\b(${MONTHS.join("|")})(?: de (\\d{4}))?\\b`));
  if (month) {
    const mi = MONTHS.indexOf(month[1]);
    const yy = month[2] ? Number(month[2]) : mi > m ? y - 1 : y;
    return { from: utc(yy, mi), to: new Date(utc(yy, mi + 1).getTime() - 1), label: `en ${month[1]}${month[2] || yy !== y ? ` de ${yy}` : ""}` };
  }
  const year = t.match(/\b(20\d\d)\b/);
  if (year) {
    const yy = Number(year[1]);
    return { from: utc(yy, 0), to: new Date(utc(yy + 1, 0).getTime() - 1), label: `en ${yy}` };
  }
  return null;
}

/** Quita el periodo de la pregunta para quedarse con «de qué». */
function stripPeriod(t: string): string {
  return t
    .replace(/\b(hoy|ayer|esta semana|semana pasada|mes pasado|este mes|en lo que va de (mes|ano)|ano pasado|este ano)\b/g, " ")
    .replace(/\bultim[oa]s (\d+|dos|tres|seis|doce) (dias|meses|semanas)\b/g, " ")
    .replace(new RegExp(`\\b(desde )?(${MONTHS.join("|")})( de \\d{4})?\\b`, "g"), " ")
    .replace(/\b20\d\d\b/g, " ");
}

/** Formas en singular de una palabra: «cafés» → cafe, «yogures» → yogur, «huevos» → huevo. */
const forms = (w: string) => [w, w.replace(/s$/, ""), w.replace(/es$/, "")].filter((x) => x.length >= 3);
const stem = (w: string) => w;

export type Target = { type: "all" } | { type: "category"; value: string } | { type: "merchant"; value: string } | { type: "product"; value: string; words: string[] };

export function parseTarget(q: string, ctx: Pick<AskContext, "expenses" | "categories">): Target {
  const t = ` ${stripPeriod(normalizeQuestion(q))} `;
  // 1. Categoría (por su nombre o por cómo se dice).
  for (const c of ctx.categories) if (t.includes(` ${normalizeText(c)} `)) return { type: "category", value: c };
  for (const [w, c] of CATEGORY_WORDS) if (t.includes(` ${w} `)) return { type: "category", value: c };
  const words = t.split(" ").filter((w) => w.length >= 3 && !STOP.has(w));
  if (words.length === 0) return { type: "all" };
  // 2. Comercio: alguna palabra de la pregunta es una palabra de su nombre.
  const merchants = [...new Set(ctx.expenses.map((e) => e.merchantName))];
  let best: { name: string; score: number } | null = null;
  for (const name of merchants) {
    const parts = normalizeText(name).split(" ");
    const score = words.filter((w) => parts.some((p) => p === w || (p.startsWith(w) && w.length >= 5))).length;
    if (score > 0 && (!best || score > best.score)) best = { name, score };
  }
  if (best) return { type: "merchant", value: best.name };
  // 3. Producto: se busca en las líneas de los tickets.
  const stems = words.map(stem);
  return { type: "product", value: words.join(" "), words: stems };
}

const lineMatches = (description: string, words: string[]) => {
  const d = normalizeText(description).split(" ");
  return words.every((w) => d.some((x) => forms(w).some((f) => forms(x).includes(f) || (f.length >= 6 && x.startsWith(f)))));
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function answerQuestion(question: string, ctx: AskContext): Answer {
  const t = normalizeQuestion(question);
  if (!t) return { ok: false, title: "", text: "" };

  // Ingresos: lo que te queda, lo que has cobrado y lo que has ahorrado.
  if (ctx.incomes) {
    const spends = ctx.expenses.map((e) => ({ date: e.date, amount: e.mine }));
    if (/\b(me queda|te queda|queda hasta|llego a fin de mes|llegare|llego a la nomina)\b/.test(t)) {
      const p = untilPayday(ctx.incomes, spends, ctx.now);
      return {
        ok: true,
        title: p.left >= 0 ? `Te quedan ${formatCents(p.left)}` : `Has gastado ${formatCents(-p.left)} más de lo que ha entrado`,
        text: `Desde ${p.payday ? "tu última nómina" : "el día 1"} (el ${p.since.getUTCDate()}/${p.since.getUTCMonth() + 1}) han entrado ${formatCents(p.income)} y has gastado ${formatCents(p.spent)}. Quedan ${plural(p.daysLeft, "día", "días")} hasta ${p.payday ? "la próxima nómina" : "fin de mes"}: puedes gastar unos ${formatCents(p.perDay)} al día.`,
        amount: p.left,
        href: "/ingresos",
      };
    }
    const earned = /\b(ingrese|ingresado|ingresos|ingreso|cobre|cobrado|gane|ganado|me pagaron|me han pagado|nomina|nominas)\b/.test(t);
    const saved = /\b(ahorre|ahorrado|ahorro|he ahorrado|tasa de ahorro)\b/.test(t) && !/\b(puedo ahorrar|podria ahorrar|donde ahorro)\b/.test(t);
    if (earned || saved) {
      const period = parsePeriod(t, ctx.now) ?? { from: utc(ctx.now.getUTCFullYear(), 0), to: endOfDay(ctx.now), label: "este año" };
      const inP = (d: Date) => d >= period.from && d <= period.to;
      const xs = ctx.incomes.filter((x) => inP(x.date));
      const income = xs.reduce((s, x) => s + x.amount, 0);
      if (saved && !earned) {
        const spent = spends.filter((x) => inP(x.date)).reduce((s, x) => s + x.amount, 0);
        const left = income - spent;
        return {
          ok: true,
          title: left >= 0 ? `Has ahorrado ${formatCents(left)} ${period.label}` : `${period.label[0].toUpperCase()}${period.label.slice(1)} gastaste ${formatCents(-left)} más de lo que ingresaste`,
          text: income > 0 ? `Ingresaste ${formatCents(income)} y gastaste ${formatCents(spent)}: ahorras el ${Math.round((left / income) * 100)} % de lo que ganas.` : `No hay ingresos apuntados ${period.label}.`,
          amount: left,
          href: "/ingresos",
        };
      }
      const byKind = new Map<string, number>();
      for (const x of xs) byKind.set(x.kind, (byKind.get(x.kind) ?? 0) + x.amount);
      return {
        ok: true,
        title: `${formatCents(income)} ingresados ${period.label}`,
        text: xs.length ? `En ${plural(xs.length, "ingreso", "ingresos")}.` : `No hay ingresos apuntados ${period.label}.`,
        amount: income,
        rows: [...byKind.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: INCOME_KIND_LABELS[k as IncomeKind] ?? k, value: formatCents(v) })),
        href: "/ingresos",
      };
    }
  }

  // Cuentas compartidas.
  if (/\b(me deben|debo|deuda|deudas|saldo|en paz)\b/.test(t) && ctx.balance) {
    const b = ctx.balance;
    const rows = [...b.owesMe.map((x) => ({ label: `${x.name} te debe`, value: formatCents(x.amount) })), ...b.iOwe.map((x) => ({ label: `Debes a ${x.name}`, value: formatCents(x.amount) }))];
    return {
      ok: true,
      title: b.net === 0 ? "Estáis en paz" : b.net > 0 ? `Te deben ${formatCents(b.net)}` : `Debes ${formatCents(-b.net)}`,
      text: b.net === 0 ? "No hay nada pendiente en los gastos compartidos." : "Según los gastos compartidos que has registrado.",
      amount: Math.abs(b.net),
      rows,
      href: "/compartidos",
    };
  }

  // Dónde está más barato.
  if (/\b(mas barat[oa]s?|mejor precio|donde compro)\b/.test(t) && (ctx.prices || ctx.friendDeals)) {
    const words = stripPeriod(t)
      .split(" ")
      .filter((w) => w.length >= 3 && !STOP.has(w))
      .map(stem);
    const found = (ctx.prices ?? []).filter((p) => words.length > 0 && lineMatches(p.name, words));
    const fd = ctx.friendDeals?.find((d) => words.length > 0 && lineMatches(d.name, words));
    const friendRow = fd && { label: `${fd.merchantName} (${fd.friends === 1 ? "lo vio un amigo" : `lo vieron ${fd.friends} amigos`})`, value: formatCents(fd.price) };
    const ownBest = found[0] ? Math.min(...found[0].offers.map((o) => o.lastPrice)) : Infinity;
    if (fd && friendRow && fd.price < ownBest) {
      const own = found[0] ? [...found[0].offers].sort((a, b) => a.lastPrice - b.lastPrice).map((o) => ({ label: `${o.merchantName} (tú)`, value: formatCents(o.lastPrice) })) : [{ label: `${fd.myMerchantName} (tú)`, value: formatCents(fd.myPrice) }];
      return {
        ok: true,
        title: `${fd.name}: en ${fd.merchantName}`,
        text: `Tus amigos lo han visto a ${formatCents(fd.price)} en ${fd.merchantName}, un ${Math.round((1 - fd.price / fd.myPrice) * 100)} % menos de lo que pagaste tú la última vez (${formatCents(fd.myPrice)} en ${fd.myMerchantName}). No sabrás quién lo compró.`,
        amount: fd.price,
        rows: [friendRow, ...own],
        href: "/amigos",
      };
    }
    if (found.length === 0)
      return { ok: true, title: "No lo tengo en dos tiendas", text: "Para comparar necesito que lo hayas comprado en al menos dos tiendas distintas.", href: "/precios" };
    const p = found[0];
    const [cheap, ...rest] = [...p.offers].sort((a, b) => a.lastPrice - b.lastPrice);
    const dear = rest[rest.length - 1];
    return {
      ok: true,
      title: `${p.name}: en ${cheap.merchantName}`,
      text: dear
        ? `Lo pagaste a ${formatCents(cheap.lastPrice)} en ${cheap.merchantName} y a ${formatCents(dear.lastPrice)} en ${dear.merchantName} (un ${Math.round((1 - cheap.lastPrice / dear.lastPrice) * 100)} % menos).`
        : `Lo pagaste a ${formatCents(cheap.lastPrice)} en ${cheap.merchantName}.`,
      amount: cheap.lastPrice,
      rows: [...[cheap, ...rest].map((o) => ({ label: o.merchantName, value: formatCents(o.lastPrice) })), ...(friendRow ? [friendRow] : [])],
      href: "/precios",
    };
  }

  // Suscripciones al mes.
  if (/\b(suscripcion|suscripciones|recibos)\b/.test(t) && /\b(al mes|cada mes|mensual)\b/.test(t) && ctx.subscriptions) {
    return {
      ok: true,
      title: `${formatCents(ctx.subscriptions.monthly)} al mes`,
      text: `Entre ${plural(ctx.subscriptions.count, "cargo periódico", "cargos periódicos")}: ${formatCents(ctx.subscriptions.monthly * 12)} al año.`,
      amount: ctx.subscriptions.monthly,
      href: "/suscripciones",
    };
  }

  const target = parseTarget(question, ctx);
  const explicit = parsePeriod(question, ctx.now);
  const y = ctx.now.getUTCFullYear();
  const period: Period =
    explicit ??
    (target.type === "product" || target.type === "merchant"
      ? { from: utc(y, 0), to: ctx.now, label: "este año" }
      : { from: utc(y, ctx.now.getUTCMonth()), to: ctx.now, label: "este mes" });
  const inPeriod = ctx.expenses.filter((e) => e.date >= period.from && e.date <= period.to);
  const range = `desde=${iso(period.from)}&hasta=${iso(period.to)}`;

  // Mayor gasto.
  if (/\b(mayor gasto|mas caro|en que gasto mas|en que gaste mas|donde gasto mas|donde gaste mas)\b/.test(t)) {
    if (inPeriod.length === 0) return { ok: true, title: "Sin gastos", text: `No hay gastos ${period.label}.` };
    const byCat = new Map<string, number>();
    for (const e of inPeriod) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.mine);
    const cats = [...byCat].sort((a, b) => b[1] - a[1]);
    const top = inPeriod.reduce((a, b) => (b.mine > a.mine ? b : a));
    return {
      ok: true,
      title: `${cats[0][0]}: ${formatCents(cats[0][1])}`,
      text: `Es en lo que más gastas ${period.label}. El gasto más grande fue ${top.merchantName} (${formatCents(top.mine)}).`,
      amount: cats[0][1],
      rows: cats.slice(0, 5).map(([c, v]) => ({ label: c, value: formatCents(v), href: `/gastos?categoria=${encodeURIComponent(c)}&${range}` })),
      href: `/gastos?${range}&orden=total_desc`,
    };
  }

  const countVisits = /\b(cuantas veces|cuantos tickets|cuantos gastos)\b/.test(t);
  const countUnits = !countVisits && /^(cuantos|cuantas)\b/.test(t) && target.type === "product";

  if (target.type === "product") {
    const hits = inPeriod.flatMap((e) => e.lines.filter((l) => lineMatches(l.description, target.words)).map((l) => ({ e, l })));
    if (hits.length === 0)
      return { ok: true, title: "No encuentro ese gasto", text: `No hay ningún ticket con «${target.value}» ${period.label}.`, href: `/gastos?q=${encodeURIComponent(target.value)}` };
    const amount = hits.reduce((s, h) => s + h.l.amount, 0);
    const units = hits.reduce((s, h) => s + h.l.quantity, 0);
    const tickets = new Set(hits.map((h) => h.e.id)).size;
    const byMerchant = new Map<string, number>();
    for (const h of hits) byMerchant.set(h.e.merchantName, (byMerchant.get(h.e.merchantName) ?? 0) + h.l.amount);
    const unit = hits[0].l.unit;
    const qty = unit === "ud" ? String(Math.round(units)) : `${units.toLocaleString("es-ES", { maximumFractionDigits: 1 })} ${unit}`;
    return {
      ok: true,
      title: countUnits ? `${qty} ${period.label}` : `${formatCents(amount)} ${period.label}`,
      text: countUnits
        ? `Has pagado ${qty} de «${target.value}» ${period.label}: ${formatCents(amount)} en ${plural(tickets, "ticket", "tickets")}.`
        : `En «${target.value}» llevas ${formatCents(amount)} ${period.label}, en ${plural(tickets, "ticket", "tickets")}.`,
      amount,
      rows: [...byMerchant].sort((a, b) => b[1] - a[1]).map(([m, v]) => ({ label: m, value: formatCents(v) })),
      href: `/gastos?q=${encodeURIComponent(target.value)}&${range}`,
    };
  }

  const list =
    target.type === "category" ? inPeriod.filter((e) => e.category === target.value) : target.type === "merchant" ? inPeriod.filter((e) => e.merchantName === target.value) : inPeriod;
  const what = target.type === "all" ? "en total" : `en ${target.value}`;
  const mine = list.reduce((s, e) => s + e.mine, 0);
  const total = list.reduce((s, e) => s + e.total, 0);
  const href =
    target.type === "category"
      ? `/gastos?categoria=${encodeURIComponent(target.value)}&${range}`
      : target.type === "merchant"
        ? `/gastos?q=${encodeURIComponent(target.value)}&${range}`
        : `/gastos?${range}`;
  if (countVisits)
    return { ok: true, title: plural(list.length, "vez", "veces"), text: `${plural(list.length, "gasto", "gastos")} ${what} ${period.label}, por ${formatCents(mine)}.`, amount: mine, href };
  const groupBy = target.type === "category" || target.type === "all" ? (e: AskExpense) => (target.type === "all" ? e.category : e.merchantName) : null;
  const rows = groupBy
    ? [...list.reduce((m, e) => m.set(groupBy(e), (m.get(groupBy(e)) ?? 0) + e.mine), new Map<string, number>())]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([k, v]) => ({ label: k, value: formatCents(v) }))
    : undefined;
  return {
    ok: true,
    title: `${formatCents(mine)} ${period.label}`,
    text:
      list.length === 0
        ? `No hay gastos ${what} ${period.label}.`
        : `Llevas ${formatCents(mine)} ${what} ${period.label} (${plural(list.length, "gasto", "gastos")})${total !== mine ? `. Es tu parte: en total se pagaron ${formatCents(total)}` : ""}.`,
    amount: mine,
    rows,
    href,
  };
}

/** Preguntas de ejemplo para enseñar qué se puede preguntar. */
export const EXAMPLE_QUESTIONS = [
  "¿Cuánto llevo en el súper este mes?",
  "¿Cuántos cafés he pagado este año?",
  "¿Dónde compro más barato el aceite?",
  "¿En qué gasté más el mes pasado?",
  "¿Cuánto me queda hasta la nómina?",
  "¿Cuánto he ahorrado este año?",
  "¿Cuánto me deben?",
  "¿Cuánto pago en suscripciones al mes?",
];
