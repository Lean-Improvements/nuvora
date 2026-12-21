/**
 * Funciones premium: cuentas, garantías, reclamaciones, bajas, ahorro conseguido, metas,
 * precios (tu inflación, reduflación, lista de la compra), renta, preguntas y «qué hacer ahora».
 * Cargan los datos y llaman a la lógica pura de src/lib/domain.
 */
import { rm } from "node:fs/promises";
import path from "node:path";
import { prisma, rawPrisma } from "./db";
import { DEMO_USER } from "./demoUser";
import { currentUserId } from "./userContext";
import { counts, loadExpenses, me, myAmount, pricePoints, recurringCharges } from "./expenses";
import { sharedSummary, subscriptions } from "./household";
import { latestSavings } from "./savings";
import { parseDetails } from "./domain/party";
import { applyRate } from "./domain/validation";
import { HOLDER } from "./extraction/mockParties";
import { deadlinesFor, suggestWarranties, warrantyStatus, type WarrantyKind } from "./domain/warranties";
import { CLAIM_FOLLOW_UP_DAYS, claimDraft, type ClaimKind, type ClaimStatus } from "./domain/claims";
import { achievedSavings } from "./domain/achieved";
import { comparePrices, smartBuys } from "./domain/prices";
import { detectShrinkflation, personalInflation } from "./domain/inflation";
import { usualBasket } from "./domain/shopping";
import { goalProgress, unallocatedSavings, accountForPayment } from "./domain/goals";
import { taxSummary } from "./domain/tax";
import { answerQuestion, type AskContext } from "./domain/ask";
import { CATEGORIES } from "./domain/types";
import { friendDealsNow } from "./friends";
import { recurringIncomes, INCOME_KIND_LABELS, type IncomeKind } from "./domain/income";

const DAY = 86400000;

// ── Cuentas ──

export async function accounts() {
  return prisma.account.findMany({ orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
}

/** Cuenta que toca a un gasto nuevo según cómo se pagó. */
export async function defaultAccountFor(paymentMethod: string | null): Promise<string | null> {
  return accountForPayment(paymentMethod, await accounts());
}

export async function accountSummary(now = new Date()) {
  const [list, accs, yo, incomes] = await Promise.all([loadExpenses(), accounts(), me(), prisma.income.findMany({ where: { date: { lte: now } } })]);
  const month = now.toISOString().slice(0, 7);
  const valid = list.filter((e) => counts(e) && e.issueDate);
  const rows = accs.map((a) => {
    const mine = valid.filter((e) => e.accountId === a.id);
    const thisMonth = mine.filter((e) => e.issueDate!.toISOString().slice(0, 7) === month);
    return {
      account: a,
      monthSpent: thisMonth.reduce((s, e) => s + myAmount(e, yo.id), 0),
      monthCount: thisMonth.length,
      yearSpent: mine.filter((e) => e.issueDate!.getTime() >= now.getTime() - 365 * DAY).reduce((s, e) => s + myAmount(e, yo.id), 0),
      latest: mine.slice(0, 4),
      yearIncome: incomes.filter((x) => x.accountId === a.id && x.date.getTime() >= now.getTime() - 365 * DAY).reduce((s, x) => s + x.amount, 0),
      monthIncome: incomes.filter((x) => x.accountId === a.id && x.date.toISOString().slice(0, 7) === month).reduce((s, x) => s + x.amount, 0),
    };
  });
  const unassigned = valid.filter((e) => !e.accountId);
  return { rows, unassigned: unassigned.length, monthTotal: rows.reduce((s, r) => s + r.monthSpent, 0) };
}

export async function setInvoiceAccount(invoiceId: string, accountId: string | null) {
  await prisma.invoice.update({ where: { id: invoiceId }, data: { accountId } });
}

const ACCOUNT_COLORS = ["#0B8574", "#5B8DEF", "#D9A21B", "#8E6BD1", "#E07A5F", "#3AA3C2"];

export async function saveAccount(input: { id?: string; name: string; kind: string; last4: string | null; isDefault: boolean }) {
  const name = input.name.trim();
  if (!name) throw new Error("Pon un nombre a la cuenta.");
  const last4 = input.last4?.replace(/\D/g, "").slice(-4) || null;
  if (input.isDefault) await prisma.account.updateMany({ data: { isDefault: false } });
  if (input.id) return prisma.account.update({ where: { id: input.id }, data: { name, kind: input.kind, last4, isDefault: input.isDefault } });
  const n = await prisma.account.count();
  return prisma.account.create({ data: { userId: await currentUserId(),  name, kind: input.kind, last4, isDefault: input.isDefault || n === 0, color: ACCOUNT_COLORS[n % ACCOUNT_COLORS.length] } });
}

export async function deleteAccount(id: string) {
  await prisma.account.delete({ where: { id } });
}

// ── Garantías y devoluciones ──

/** Crea el seguimiento de los productos de un gasto que lo merecen (al subirlo). */
export async function createWarrantiesForInvoice(invoiceId: string): Promise<number> {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { lines: true, warranties: true } });
  if (inv.status === "DUPLICATE") return 0;
  const drafts = suggestWarranties({ date: inv.issueDate, lines: inv.lines }).filter((d) => !inv.warranties.some((w) => w.lineId === d.lineId));
  for (const d of drafts) await prisma.warranty.create({ data: { ...d, invoiceId } });
  return drafts.length;
}

export async function addWarranty(invoiceId: string, lineId: string, kind: WarrantyKind) {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { lines: true, warranties: true } });
  const line = inv.lines.find((l) => l.id === lineId);
  if (!line) throw new Error("No encuentro ese producto en el ticket.");
  if (inv.warranties.some((w) => w.lineId === lineId)) return;
  const date = inv.issueDate ?? inv.createdAt;
  await prisma.warranty.create({ data: { invoiceId, lineId, productName: line.description, kind, amount: line.amount, purchaseDate: date, ...deadlinesFor(kind, date) } });
}

export async function updateWarranty(id: string, data: { status?: string; returnUntil?: Date | null; warrantyUntil?: Date | null; notes?: string | null }) {
  await prisma.warranty.update({ where: { id }, data });
}

export async function deleteWarranty(id: string) {
  await prisma.warranty.delete({ where: { id } });
}

export async function warrantyList(now = new Date()) {
  const rows = await prisma.warranty.findMany({
    orderBy: { purchaseDate: "desc" },
    include: { invoice: { select: { id: true, supplierName: true, invoiceNumber: true, category: true } }, },
  });
  const claims = await prisma.claim.findMany({ where: { kind: "GARANTIA" }, select: { id: true, sourceKey: true, status: true } });
  const items = rows.map((w) => ({ ...w, state: warrantyStatus(w, now), claim: claims.find((c) => c.sourceKey === `garantia-${w.id}`) ?? null }));
  const active = items.filter((w) => w.state.active);
  return {
    items,
    active,
    urgent: active.filter((w) => w.state.urgent),
    returnable: active.filter((w) => w.state.returnState === "abierta" || w.state.returnState === "pronto"),
    covered: active.filter((w) => w.state.warrantyState === "vigente" || w.state.warrantyState === "pronto"),
    past: items.filter((w) => !w.state.active),
    /** Valor de lo que tienes en garantía. */
    coveredValue: active.filter((w) => w.state.warrantyState === "vigente" || w.state.warrantyState === "pronto").reduce((s, w) => s + w.amount, 0),
  };
}

// ── Reclamaciones ──

async function merchantInfo(invoiceId: string | null, merchantKey?: string | null) {
  const inv = invoiceId
    ? await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { supplier: true, lines: true } })
    : await prisma.invoice.findFirst({ where: { supplierKey: merchantKey ?? "" }, orderBy: { issueDate: "desc" }, include: { supplier: true, lines: true } });
  if (!inv) throw new Error("No encuentro el gasto.");
  const det = parseDetails(inv.supplierDetails);
  const s = inv.supplier;
  const address = [s?.address ?? det.address, [s?.postalCode ?? det.postalCode, s?.city ?? det.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") || null;
  return { inv, merchantName: s?.name ?? inv.supplierName ?? "Comercio", merchantTaxId: s?.taxId ?? inv.supplierTaxId, merchantAddress: address };
}

/** Quién firma las reclamaciones: el usuario. La demo conserva su nombre y dirección de ejemplo. */
async function holderData() {
  const userId = await currentUserId();
  if (userId === DEMO_USER.id) return { holderName: HOLDER.name, holderAddress: HOLDER.address };
  const u = await rawPrisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  return { holderName: u?.name ?? "", holderAddress: "[Tu dirección]" };
}

async function upsertClaim(sourceKey: string, kind: ClaimKind, invoiceId: string | null, merchantName: string, merchantKey: string | null, draft: { subject: string; body: string; amount: number | null }) {
  const existing = await prisma.claim.findFirst({ where: { sourceKey } });
  if (existing) return existing;
  return prisma.claim.create({ data: { userId: await currentUserId(),  sourceKey, kind, invoiceId, merchantName, merchantKey, amount: draft.amount, subject: draft.subject, body: draft.body } });
}

/** Prepara la reclamación de un ticket cobrado de más o con el IVA mal. */
export async function claimFromInvoice(invoiceId: string, now = new Date()) {
  const m = await merchantInfo(invoiceId);
  const inv = m.inv;
  const linesTotal = inv.lines.reduce((s, l) => s + l.amount, 0);
  let kind: ClaimKind;
  let correct: number;
  if (inv.lines.length && inv.totalAmount != null && inv.totalAmount - linesTotal > 2) {
    kind = "COBRO_DE_MAS";
    correct = linesTotal;
  } else if (inv.baseAmount != null && inv.vatRate != null && inv.totalAmount != null) {
    kind = "IVA";
    correct = inv.baseAmount + applyRate(inv.baseAmount, inv.vatRate);
  } else throw new Error("Este gasto no tiene un cobro de más que reclamar.");
  if ((inv.totalAmount ?? 0) - correct <= 2) throw new Error("Este gasto no tiene un cobro de más que reclamar.");
  const draft = claimDraft({ kind, ...m, ...(await holderData()), today: now, documentNumber: inv.invoiceNumber, documentDate: inv.issueDate, charged: inv.totalAmount, correct, vatRate: inv.vatRate });
  return upsertClaim(`error-${invoiceId}`, kind, invoiceId, m.merchantName, inv.supplierKey, draft);
}

export async function claimFromWarranty(warrantyId: string, now = new Date()) {
  const w = await prisma.warranty.findUniqueOrThrow({ where: { id: warrantyId } });
  const m = await merchantInfo(w.invoiceId);
  const draft = claimDraft({ kind: "GARANTIA", ...m, ...(await holderData()), today: now, documentNumber: m.inv.invoiceNumber, documentDate: w.purchaseDate, productName: w.productName });
  return upsertClaim(`garantia-${w.id}`, "GARANTIA", w.invoiceId, m.merchantName, m.inv.supplierKey, draft);
}

/** Escrito para pedir la baja de una suscripción. */
export async function claimCancel(merchantKey: string, now = new Date()) {
  const m = await merchantInfo(null, merchantKey);
  const draft = claimDraft({ kind: "BAJA", ...m, ...(await holderData()), today: now });
  return upsertClaim(`baja-${merchantKey}`, "BAJA", m.inv.id, m.merchantName, merchantKey, draft);
}

/** Reclamación de lo cobrado después de darte de baja. */
export async function claimAfterCancel(merchantKey: string, now = new Date()) {
  const [m, cancel, list] = await Promise.all([merchantInfo(null, merchantKey), prisma.subscriptionCancel.findFirst({ where: { merchantKey } }), loadExpenses()]);
  if (!cancel) throw new Error("No has marcado esta suscripción como dada de baja.");
  const after = recurringCharges(list).filter((c) => c.merchantKey === merchantKey && c.date > cancel.cancelledAt);
  if (after.length === 0) throw new Error("No hay cargos después de la baja.");
  const draft = claimDraft({ kind: "COBRO_TRAS_BAJA", ...m, ...(await holderData()), today: now, cancelledAt: cancel.cancelledAt, chargesAfter: after.map((c) => ({ date: c.date, amount: c.amount })) });
  return upsertClaim(`trasbaja-${merchantKey}`, "COBRO_TRAS_BAJA", after[after.length - 1].invoiceId, m.merchantName, merchantKey, draft);
}

export async function updateClaim(id: string, data: { status?: ClaimStatus; recovered?: number | null; body?: string; notes?: string | null }, now = new Date()) {
  const c = await prisma.claim.findUniqueOrThrow({ where: { id } });
  const patch: Record<string, unknown> = { ...data };
  if (data.status === "ENVIADA" && !c.sentAt) patch.sentAt = now;
  if (data.status === "BORRADOR") Object.assign(patch, { sentAt: null, resolvedAt: null, recovered: null });
  if (data.status === "GANADA" || data.status === "PERDIDA") {
    patch.resolvedAt = now;
    if (!c.sentAt) patch.sentAt = now;
    if (data.status === "GANADA" && data.recovered == null) patch.recovered = c.amount ?? 0;
    if (data.status === "PERDIDA") patch.recovered = null;
  }
  return prisma.claim.update({ where: { id }, data: patch });
}

export async function deleteClaim(id: string) {
  await prisma.claim.delete({ where: { id } });
}

export async function claimList(now = new Date()) {
  const rows = await prisma.claim.findMany({ orderBy: { createdAt: "desc" } });
  const items = rows.map((c) => ({ ...c, waiting: c.status === "ENVIADA" && !!c.sentAt && now.getTime() - c.sentAt.getTime() > CLAIM_FOLLOW_UP_DAYS * DAY }));
  return {
    items,
    open: items.filter((c) => c.status === "BORRADOR" || c.status === "ENVIADA"),
    recovered: items.filter((c) => c.status === "GANADA").reduce((s, c) => s + (c.recovered ?? 0), 0),
    pending: items.filter((c) => c.status === "BORRADOR" || c.status === "ENVIADA").reduce((s, c) => s + (c.amount ?? 0), 0),
  };
}

// ── Bajas de suscripciones ──

export async function cancelSubscription(merchantKey: string, date: Date) {
  const subs = await subscriptions(date);
  const s = subs.subs.find((x) => x.merchantKey === merchantKey);
  if (!s) throw new Error("No encuentro esa suscripción.");
  const monthlyAmount = Math.round(s.yearlyCost / 12);
  await prisma.subscriptionCancel.upsert({
    where: { userId_merchantKey: { userId: await currentUserId(), merchantKey } },
    create: { userId: await currentUserId(), merchantKey, merchantName: s.merchantName, monthlyAmount, cancelledAt: date },
    update: { cancelledAt: date, monthlyAmount },
  });
}

export async function undoCancelSubscription(merchantKey: string) {
  await prisma.subscriptionCancel.deleteMany({ where: { merchantKey } });
}

// ── Ahorro conseguido ──

export async function achieved(now = new Date()) {
  const [list, claims, cancels] = await Promise.all([loadExpenses(), prisma.claim.findMany({ where: { status: "GANADA" } }), prisma.subscriptionCancel.findMany()]);
  const charges = recurringCharges(list);
  return achievedSavings(
    {
      duplicates: list
        .filter((e) => e.status === "DUPLICATE" && e.totalAmount)
        .map((e) => ({ id: e.id, merchantName: e.supplierName ?? e.fileName, amount: e.totalAmount!, date: e.issueDate ?? e.createdAt })),
      claims: claims.map((c) => ({ id: c.id, merchantName: c.merchantName, recovered: c.recovered ?? 0, resolvedAt: c.resolvedAt ?? c.updatedAt })),
      cancellations: cancels.map((c) => ({
        ...c,
        chargedAfter: charges.filter((x) => x.merchantKey === c.merchantKey && x.date > c.cancelledAt).reduce((s, x) => s + x.amount, 0),
      })),
      smartBuys: smartBuys(pricePoints(list), now),
    },
    now,
  );
}

// ── Metas ──

export async function goals(now = new Date()) {
  const [rows, ach] = await Promise.all([prisma.goal.findMany({ orderBy: { createdAt: "asc" }, include: { contributions: { orderBy: { date: "desc" } } } }), achieved(now)]);
  const all = rows.flatMap((g) => g.contributions);
  return {
    goals: rows.map((g) => ({ ...g, progress: goalProgress(g, g.contributions, now) })),
    achievedTotal: ach.total,
    unallocated: unallocatedSavings(ach.total, all),
    totalSaved: all.reduce((s, c) => s + c.amount, 0),
  };
}

const GOAL_COLORS = ["#0B8574", "#5B8DEF", "#D9A21B", "#E07A5F", "#8E6BD1"];

export async function createGoal(input: { name: string; target: number; deadline: Date | null; icon: string }) {
  const n = await prisma.goal.count();
  return prisma.goal.create({ data: { userId: await currentUserId(),  ...input, color: GOAL_COLORS[n % GOAL_COLORS.length] } });
}

export async function deleteGoal(id: string) {
  await prisma.goal.delete({ where: { id } });
}

export async function addContribution(goalId: string, amount: number, note: string | null, source: "manual" | "ahorro" = "manual", date = new Date()) {
  if (!Number.isInteger(amount) || amount === 0) throw new Error("Escribe un importe.");
  return prisma.goalContribution.create({ data: { goalId, amount, note, source, date } });
}

/** Mueve a una meta el ahorro conseguido que no está todavía en ninguna. */
export async function allocateSavings(goalId: string, now = new Date()) {
  const g = await goals(now);
  if (g.unallocated <= 0) throw new Error("No tienes ahorro conseguido sin asignar.");
  return addContribution(goalId, g.unallocated, "Lo que Nuvora te ha ahorrado", "ahorro", now);
}

// ── Precios: comparar, tu inflación, reduflación y lista de la compra ──

export async function priceInsights(now = new Date()) {
  const points = pricePoints(await loadExpenses());
  return {
    comparison: comparePrices(points, now),
    inflation: personalInflation(points, now),
    shrink: detectShrinkflation(points),
    // Lista de la compra: solo lo que compras en más de una tienda (lo demás no se puede comparar).
    basket: usualBasket(points, now).filter((i) => i.offers.length >= 2),
  };
}

// ── Renta ──

export async function taxData(year: number) {
  const [list, yo] = await Promise.all([loadExpenses(), me()]);
  return taxSummary(
    list
      .filter((e) => counts(e) && e.issueDate)
      .map((e) => ({ id: e.id, date: e.issueDate!, merchantName: e.supplierName ?? e.fileName, category: e.category, text: e.lines.map((l) => l.description).join(" "), amount: myAmount(e, yo.id) })),
    year,
  );
}

// ── Pregunta a Nuvora ──

export async function askContext(now = new Date()): Promise<AskContext> {
  const [list, yo, shared, subs] = await Promise.all([loadExpenses(), me(), sharedSummary(), subscriptions(now)]);
  const name = (id: string) => shared.people.find((p) => p.id === id)?.name ?? "?";
  const net = shared.balances.find((b) => b.personId === yo.id)?.net ?? 0;
  return {
    now,
    categories: CATEGORIES,
    expenses: list
      .filter((e) => counts(e) && e.issueDate)
      .map((e) => ({
        id: e.id,
        date: e.issueDate!,
        merchantName: e.supplierName ?? e.fileName,
        category: e.category,
        total: e.totalAmount ?? 0,
        mine: myAmount(e, yo.id),
        lines: e.lines.map((l) => ({ description: l.description, amount: l.amount, quantity: l.quantity, unit: l.unit })),
      })),
    balance: {
      net,
      owesMe: shared.transfers.filter((t) => t.to === yo.id).map((t) => ({ name: name(t.from), amount: t.amount })),
      iOwe: shared.transfers.filter((t) => t.from === yo.id).map((t) => ({ name: name(t.to), amount: t.amount })),
    },
    prices: comparePrices(pricePoints(list), now).map((c) => ({ name: c.name, unit: c.unit, offers: c.offers.map((o) => ({ merchantName: o.merchantName, lastPrice: o.lastPrice })) })),
    subscriptions: { monthly: subs.monthlyTotal, count: subs.active.length },
    friendDeals: (await friendDealsNow(now)).map((d) => ({ name: d.name, unit: d.unit, price: d.best.price, merchantName: d.best.merchantName, friends: d.best.friends, myPrice: d.myPrice, myMerchantName: d.myMerchantName })),
    incomes: (await prisma.income.findMany({ select: { date: true, amount: true, kind: true, source: true } })).filter((x) => x.date <= now),
  };
}

export async function ask(question: string, now = new Date()) {
  return answerQuestion(question, await askContext(now));
}

// ── Qué hacer ahora ──

export interface TodoItem {
  key: string;
  tone: "warn" | "mark" | "accent";
  icon: "alert" | "shield" | "repeat" | "mail" | "trend" | "piggy" | "spark" | "wallet";
  title: string;
  detail: string;
  href: string;
  cta: string;
}

/** Lo que merece tu atención hoy, de lo más urgente a lo menos. Máximo `limit`. */
export async function todoList(now = new Date(), limit = 6): Promise<TodoItem[]> {
  const [list, w, claims, subs, savings, goalData, prices] = await Promise.all([
    loadExpenses(),
    warrantyList(now),
    claimList(now),
    subscriptions(now),
    latestSavings(),
    goals(now),
    priceInsights(now),
  ]);
  const out: TodoItem[] = [];
  const money = (c: number) => `${(c / 100).toFixed(2).replace(".", ",")} €`;
  const days = (n: number) => (n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);

  for (const x of w.urgent.filter((x) => x.state.returnState === "pronto"))
    out.push({ key: `ret-${x.id}`, tone: "warn", icon: "shield", title: `Último plazo para devolver ${x.productName}`, detail: `Se cierra ${days(x.state.returnDaysLeft ?? 0)} (${x.invoice.supplierName}).`, href: "/garantias", cta: "Ver plazo" });
  for (const s of subs.cancelled.filter((s) => s.chargesAfterCancel.length > 0))
    out.push({ key: `after-${s.merchantKey}`, tone: "warn", icon: "repeat", title: `${s.merchantName} te sigue cobrando`, detail: `Te diste de baja y te han cobrado ${money(s.chargesAfterCancel.reduce((a, c) => a + c.amount, 0))} después.`, href: "/suscripciones", cta: "Reclamar" });
  const review = list.filter((e) => e.status === "NEEDS_REVIEW").length;
  if (review > 0) out.push({ key: "review", tone: "warn", icon: "alert", title: `${review} ${review === 1 ? "ticket por revisar" : "tickets por revisar"}`, detail: "Cobros de más o datos dudosos.", href: "/gastos?estado=NEEDS_REVIEW", cta: "Revisar" });
  const claimed = new Set(claims.items.map((c) => c.sourceKey));
  const toClaim = savings.report.opportunities.filter((o) => o.kind === "BILLING_ERROR" && !claimed.has(o.id));
  if (toClaim.length > 0)
    out.push({ key: "claim", tone: "mark", icon: "mail", title: `${money(toClaim.reduce((s, o) => s + o.amount, 0))} cobrados de más sin reclamar`, detail: `En ${toClaim.length} ${toClaim.length === 1 ? "ticket" : "tickets"}. Nuvora te prepara el escrito.`, href: "/reclamaciones", cta: "Reclamar" });
  for (const c of claims.items.filter((c) => c.waiting))
    out.push({ key: `wait-${c.id}`, tone: "mark", icon: "mail", title: `${c.merchantName} no contesta`, detail: `Enviaste la reclamación hace más de ${CLAIM_FOLLOW_UP_DAYS} días. Toca insistir.`, href: `/reclamaciones/${c.id}`, cta: "Ver" });
  for (const x of w.urgent.filter((x) => x.state.warrantyState === "pronto"))
    out.push({ key: `war-${x.id}`, tone: "mark", icon: "shield", title: `La garantía de ${x.productName} caduca pronto`, detail: `Quedan ${x.state.warrantyDaysLeft} días. Si falla algo, reclámalo antes.`, href: "/garantias", cta: "Ver" });
  const recentShrink = prices.shrink.filter((s) => now.getTime() - s.date.getTime() < 180 * DAY);
  const fdeals = await friendDealsNow(now);
  if (fdeals.length && fdeals[0].yearlySaving >= 500) {
    const top = fdeals[0];
    out.push({ key: `friends-${top.key}`, tone: "accent", icon: "spark", title: `Tus amigos pagan menos por: ${top.name}`, detail: `Lo han visto a ${money(top.best.price)} en ${top.best.merchantName} (tú, ${money(top.myPrice)}): unos ${money(top.yearlySaving)} al año${fdeals.length > 1 ? ` y ${fdeals.length - 1} productos más` : ""}.`, href: "/amigos", cta: "Ver" });
  }
  if (recentShrink.length > 0) {
    const s = recentShrink[0];
    out.push({ key: "shrink", tone: "mark", icon: "trend", title: `${s.newName}: mismo precio, menos producto`, detail: `En ${s.merchantName} pasó de ${s.oldSize} a ${s.newSize} ${s.sizeUnit}: sube un ${Math.round(s.effectiveRise * 100)} % de verdad.`, href: "/precios?vista=inflacion", cta: "Ver" });
  }
  for (const r of recurringIncomes(await prisma.income.findMany(), now).filter((r) => r.late))
    out.push({ key: `late-${r.key}`, tone: "warn", icon: "wallet", title: `No ha llegado: ${INCOME_KIND_LABELS[r.kind as IncomeKind] ?? "ingreso"} de ${r.source}`, detail: `Lo esperábamos el ${r.nextDate.getUTCDate()}/${r.nextDate.getUTCMonth() + 1}. Si ya te ha llegado, apúntalo.`, href: "/ingresos", cta: "Apuntar" });
  if (goalData.unallocated > 0 && goalData.goals.length > 0)
    out.push({ key: "goal", tone: "accent", icon: "piggy", title: `Mueve ${money(goalData.unallocated)} a tus metas`, detail: "Es lo que Nuvora te ha ahorrado y aún no has apartado.", href: "/metas", cta: "Apartar" });
  return out.slice(0, limit);
}

// ── Privacidad: exportar y borrar ──

export async function exportAll() {
  const [invoices, companies, articles, people, budgets, accountsRows, warranties, claims, cancels, goalsRows, incomes, friendsRows] = await Promise.all([
    prisma.invoice.findMany({ include: { lines: true, shares: true } }),
    prisma.company.findMany(),
    prisma.article.findMany(),
    prisma.person.findMany(),
    prisma.budget.findMany(),
    prisma.account.findMany(),
    prisma.warranty.findMany(),
    prisma.claim.findMany(),
    prisma.subscriptionCancel.findMany(),
    prisma.goal.findMany({ include: { contributions: true } }),
    prisma.income.findMany(),
    prisma.friend.findMany({ include: { prices: true } }),
  ]);
  return { exportedAt: new Date().toISOString(), app: "Nuvora", invoices, companies, articles, people, budgets, accounts: accountsRows, warranties, claims, cancelledSubscriptions: cancels, goals: goalsRows, incomes, friends: friendsRows };
}

export async function deleteAllData(storageDir: string) {
  // Solo tus ficheros: la carpeta de subidas es compartida por todas las cuentas.
  const files = await prisma.invoice.findMany({ select: { storedPath: true } });
  await prisma.$transaction([
    prisma.goalContribution.deleteMany(),
    prisma.income.deleteMany(),
    prisma.friendPrice.deleteMany(),
    prisma.friend.deleteMany(),
    prisma.goal.deleteMany(),
    prisma.claim.deleteMany(),
    prisma.warranty.deleteMany(),
    prisma.subscriptionCancel.deleteMany(),
    prisma.savingsSnapshot.deleteMany(),
    prisma.expenseShare.deleteMany(),
    prisma.invoiceLine.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.article.deleteMany(),
    prisma.company.deleteMany(),
    prisma.budget.deleteMany(),
    prisma.account.deleteMany(),
    prisma.person.deleteMany({ where: { isMe: false } }),
  ]);
  for (const f of files) {
    if (!f.storedPath || !path.resolve(f.storedPath).startsWith(path.resolve(storageDir))) continue;
    await rm(f.storedPath, { force: true });
    await rm(`${f.storedPath}.preview.png`, { force: true });
  }
}
