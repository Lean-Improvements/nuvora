/**
 * Carga datos de ejemplo de gastos personales: `npm run seed`.
 * Borra todo (gastos, comercios, productos, personas, presupuestos) y los ficheros subidos.
 *
 * Carga un año de histórico más los gastos de diciembre de 2026, y deja a propósito:
 * - Moda Urbana y la farmacia sin dar de alta (para probar el alta desde el ticket).
 * - Productos de algunos tickets sin ficha (para probar «Dar de alta los productos»).
 * - Un ticket de la taberna con 2,00 € de más y un ticket de SuperAhorro subido dos veces.
 * - Presupuestos con una categoría cerca del límite y dos pasadas.
 * - Gastos compartidos con Ana (pareja) y Pablo (piso): Ana te debe dinero.
 * - Cuatro cuentas (débito, nómina, crédito para las suscripciones y efectivo).
 * - Reclamaciones: la de la taberna de julio, ganada (3,00 €), y la de SuperAhorro de abril, enviada y sin respuesta.
 * - LectorPlus dado de baja en junio, que vuelve a cobrar en julio.
 * - Dos metas: un viaje a Lisboa y un colchón de emergencia.
 * - Amigos: Lucía y Marcos cruzan precios contigo (sin ver tickets) e Irene aún no ha aceptado.
 * - Ingresos: la nómina de cada día 28 (empresa ficticia), las pagas extra de junio y diciembre, la devolución
 *   de la renta, una bici vendida de segunda mano y unas clases particulares en efectivo.
 */
import { rm } from "node:fs/promises";
import { prisma, rawPrisma } from "../src/lib/db";
import { DEMO_USER } from "../src/lib/demoUser";
import { runAsUser } from "../src/lib/userContext";
import { hashPassword } from "../src/lib/password";
import { processUpload } from "../src/lib/invoices";
import { createCompanyFromInvoice } from "../src/lib/companies";
import { syncInvoiceArticles } from "../src/lib/articles";
import { recalculateSavings } from "../src/lib/savings";
import { setBudget, shareExpense } from "../src/lib/household";
import { claimFromInvoice, updateClaim } from "../src/lib/premium";
import { buildDoc, SEED_TEMPLATES } from "../src/lib/extraction/mockExtractor";
import { categorize } from "../src/lib/domain/categorize";
import { formatCents } from "../src/lib/domain/validation";
import { categoryColor } from "../src/lib/ui";
import { loadPurchaseHistory } from "./history";
import { loadExpenses, pricePoints } from "../src/lib/expenses";
import { DEMO_FRIEND_STORES } from "../src/lib/domain/friends";
import { invoicePdf } from "./samplePdf";

/** Comercios que se dejan sin dar de alta. */
const LEAVE_UNKNOWN = ["Moda Urbana Independencia", "Farmacia Plaza San Francisco"];
/** Comercios cuyos productos se dan de alta (el resto quedan como «nuevos»). */
const WITH_PRODUCTS = ["SuperAhorro Delicias", "FrescoMarket Actur", "Estación de Servicio Cierzo", "StreamFlix Iberia S.L.", "MóvilNet Telecom S.L."];

const BUDGETS: Record<string, number> = {
  Supermercado: 25000,
  Restaurantes: 6000,
  Transporte: 7000,
  Hogar: 6000,
  Suscripciones: 7000,
  Ropa: 5000,
  Ocio: 4000,
  Salud: 4000,
};

async function main() {
  // Solo se borran y recargan los datos del usuario de demostración: las demás cuentas no se tocan.
  const demo = { email: DEMO_USER.email, name: DEMO_USER.name, passwordHash: await hashPassword(DEMO_USER.password), emailVerified: new Date() };
  await rawPrisma.user.upsert({ where: { id: DEMO_USER.id }, create: { id: DEMO_USER.id, ...demo }, update: demo });
  for (const inv of await prisma.invoice.findMany({ select: { storedPath: true } })) {
    if (!inv.storedPath) continue;
    await rm(inv.storedPath, { force: true });
    await rm(`${inv.storedPath}.preview.png`, { force: true });
  }
  await prisma.goalContribution.deleteMany();
  await prisma.income.deleteMany();
  await prisma.friendPrice.deleteMany();
  await prisma.friend.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.claim.deleteMany();
  await prisma.warranty.deleteMany();
  await prisma.subscriptionCancel.deleteMany();
  await prisma.savingsSnapshot.deleteMany();
  await prisma.expenseShare.deleteMany();
  await prisma.invoiceLine.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.article.deleteMany();
  await prisma.company.deleteMany();
  await prisma.person.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.account.deleteMany();

  const yo = await prisma.person.create({ data: { userId: DEMO_USER.id,  name: "Yo", color: "#0B8574", isMe: true } });
  const ana = await prisma.person.create({ data: { userId: DEMO_USER.id,  name: "Ana", color: "#E07A5F" } });
  const pablo = await prisma.person.create({ data: { userId: DEMO_USER.id,  name: "Pablo", color: "#5B8DEF" } });

  // Cuentas antes de cargar gastos: cada ticket se asigna según cómo se pagó.
  await prisma.account.create({ data: { userId: DEMO_USER.id,  name: "Tarjeta del día a día", kind: "TARJETA", last4: "4821", color: "#0B8574", isDefault: true } });
  const nomina = await prisma.account.create({ data: { userId: DEMO_USER.id,  name: "Cuenta nómina", kind: "CUENTA", last4: "0937", color: "#5B8DEF" } });
  const credit = await prisma.account.create({ data: { userId: DEMO_USER.id,  name: "Tarjeta de crédito", kind: "CREDITO", last4: "1177", color: "#8E6BD1" } });
  const cash = await prisma.account.create({ data: { userId: DEMO_USER.id,  name: "Efectivo", kind: "EFECTIVO", color: "#D9A21B" } });

  // Un año de histórico, con sus repartos.
  const history = await loadPurchaseHistory();
  for (const { id, spec } of history) {
    if (!spec.share) continue;
    const people = spec.share === "piso" ? [yo.id, ana.id, pablo.id] : [yo.id, ana.id];
    await shareExpense(id, spec.paidBy === "ana" ? ana.id : yo.id, { personIds: people });
  }

  // Diciembre de 2026: se sube como lo haría el usuario (el lector los reconoce por el nombre).
  const ids: Record<string, string> = {};
  for (const t of SEED_TEMPLATES) {
    const data = buildDoc(t);
    const pdf = invoicePdf(data, categoryColor(categorize(data.supplierName, data.lineDescriptions)));
    const { invoice } = await processUpload({ name: `${t.key}-${t.date}.pdf`, mimeType: "application/pdf", bytes: pdf });
    ids[t.key] = invoice.id;
    console.log(`${invoice.status.padEnd(13)} ${invoice.supplierName}`);
  }
  // El mismo ticket de SuperAhorro, subido otra vez (otro fichero, mismos datos): duplicado.
  const again = SEED_TEMPLATES.find((t) => t.key === "superahorro")!;
  const copy = Buffer.concat([Buffer.from(invoicePdf(buildDoc(again))), Buffer.from("\n% copia\n")]);
  const { invoice: dup } = await processUpload({ name: "superahorro-copia.pdf", mimeType: "application/pdf", bytes: new Uint8Array(copy) });
  console.log(`${dup.status.padEnd(13)} ${dup.supplierName} (copia)`);

  await shareExpense(ids.superahorro, yo.id, { personIds: [yo.id, ana.id] });
  await shareExpense(ids.taberna, ana.id, { personIds: [yo.id, ana.id] });
  await shareExpense(ids.luzaragon, yo.id, { personIds: [yo.id, ana.id, pablo.id] });

  // Comercios y productos dados de alta (salvo los que se dejan para la demo).
  const firsts = await prisma.invoice.findMany({ where: { supplierId: null }, orderBy: { issueDate: "desc" }, distinct: ["supplierKey"] });
  for (const inv of firsts) if (inv.supplierName && !LEAVE_UNKNOWN.includes(inv.supplierName)) await createCompanyFromInvoice(inv.id);
  const withProducts = await prisma.invoice.findMany({ where: { supplierName: { in: WITH_PRODUCTS } }, orderBy: { issueDate: "asc" }, select: { id: true } });
  for (const { id } of withProducts) await syncInvoiceArticles(id, { autoCreate: true });

  for (const [category, limit] of Object.entries(BUDGETS)) await setBudget(category, limit);

  // Las suscripciones digitales se pagan con la tarjeta de crédito.
  await prisma.invoice.updateMany({ where: { supplierName: { in: ["StreamFlix Iberia S.L.", "CineMax+ España S.L.", "SonicMusic Spain S.L.", "LectorPlus Digital S.L."] } }, data: { accountId: credit.id } });

  // Reclamaciones: julio en la taberna (ganada) y abril en SuperAhorro (enviada, sin respuesta).
  const byDate = (merchant: string, date: string) => history.find((h) => h.spec.merchant === merchant && h.spec.date === date)!.id;
  const won = await claimFromInvoice(byDate("taberna", "2026-07-14"), new Date("2026-07-16T10:00:00Z"));
  await updateClaim(won.id, { status: "ENVIADA" }, new Date("2026-07-16T10:00:00Z"));
  await updateClaim(won.id, { status: "GANADA", recovered: 300 }, new Date("2026-07-24T10:00:00Z"));
  const sent = await claimFromInvoice(byDate("superahorro", "2026-04-17"), new Date("2026-11-20T10:00:00Z"));
  await updateClaim(sent.id, { status: "ENVIADA" }, new Date("2026-11-20T10:00:00Z"));

  // LectorPlus: dado de baja el 20 de junio.
  const lector = await prisma.invoice.findFirstOrThrow({ where: { supplierName: "LectorPlus Digital S.L." } });
  await prisma.subscriptionCancel.create({ data: { userId: DEMO_USER.id,  merchantKey: lector.supplierKey!, merchantName: "LectorPlus Digital S.L.", monthlyAmount: 899, cancelledAt: new Date("2026-06-20T00:00:00Z") } });

  // Ingresos: nómina el día 28 de cada mes, pagas extra en junio y diciembre y algún ingreso suelto.
  const EMPLOYER = "Talleres Moncayo S.L.";
  for (let i = 0; i < 13; i++) {
    const date = new Date(Date.UTC(2025, 10 + i, 28));
    await prisma.income.create({ data: { userId: DEMO_USER.id,  date, amount: 165000, gross: 215000, withheld: 26900, kind: "NOMINA", source: EMPLOYER, recurring: true, accountId: nomina.id } });
  }
  for (const date of ["2025-12-19", "2026-06-19"])
    await prisma.income.create({ data: { userId: DEMO_USER.id,  date: new Date(`${date}T00:00:00Z`), amount: 165000, gross: 215000, withheld: 26900, kind: "EXTRA", source: EMPLOYER, accountId: nomina.id } });
  await prisma.income.create({ data: { userId: DEMO_USER.id,  date: new Date("2026-07-08T00:00:00Z"), amount: 31240, kind: "DEVOLUCION", source: "Hacienda (renta 2025)", accountId: nomina.id } });
  await prisma.income.create({ data: { userId: DEMO_USER.id,  date: new Date("2026-03-15T00:00:00Z"), amount: 12000, kind: "VENTA", source: "Bicicleta de montaña usada", accountId: nomina.id } });
  await prisma.income.create({ data: { userId: DEMO_USER.id,  date: new Date("2026-10-24T00:00:00Z"), amount: 8000, kind: "OTRO", source: "Clases particulares", accountId: cash.id, notes: "En efectivo" } });

  // Amigos: solo se guardan precios sueltos (producto, tienda, precio y fecha), nunca tickets.
  const storeKey = new Map(pricePoints(await loadExpenses()).map((p) => [p.merchantName, p.merchantKey]));
  const store = (name: string) => {
    const demo = DEMO_FRIEND_STORES.find((x) => x.name === name);
    const key = demo?.key ?? storeKey.get(name);
    if (!key) throw new Error(`No encuentro la tienda «${name}» en el histórico`);
    return { merchantKey: key, merchantName: name };
  };
  const at = (day: string) => new Date(`${day}T00:00:00Z`);
  type P = [string, string, number, string, string];
  const friends: { name: string; code: string; color: string; accepted: boolean; prices: P[] }[] = [
    {
      name: "Lucía",
      code: "NUV-LUC7-A2QX",
      color: "#E07A5F",
      accepted: true,
      prices: [
        ["Café molido natural 250 g", "ud", 245, "MercaHuerta Las Fuentes", "2026-12-12"],
        ["Aceite de oliva virgen extra 1 L", "ud", 689, "FrescoMarket Actur", "2026-12-09"],
        ["Plátanos de Canarias", "kg", 145, "MercaHuerta Las Fuentes", "2026-12-17"],
        ["Papel higiénico 12 rollos", "ud", 429, "MercaHuerta Las Fuentes", "2026-12-05"],
        ["Yogur natural pack 4", "ud", 159, "SuperAhorro Delicias", "2026-12-15"],
        ["Leche entera 1 L", "ud", 59, "MercaHuerta Las Fuentes", "2026-09-10"], // viejo: ya no cuenta
      ],
    },
    {
      name: "Marcos",
      code: "NUV-MRC4-K9TZ",
      color: "#5B8DEF",
      accepted: true,
      prices: [
        ["Gasolina sin plomo 95", "l", 143, "Gasolinera Ebro Norte", "2026-12-14"],
        ["Café molido natural 250 g", "ud", 249, "MercaHuerta Las Fuentes", "2026-12-02"],
        ["Huevos camperos docena", "ud", 199, "FrescoMarket Actur", "2026-12-11"],
        ["Arroz redondo 1 kg", "ud", 119, "SuperAhorro Delicias", "2026-12-16"],
        ["Pan de molde integral", "ud", 135, "MercaHuerta Las Fuentes", "2026-12-08"], // más caro: no sale
      ],
    },
    { name: "Irene", code: "NUV-IRN8-B3WE", color: "#8E6BD1", accepted: false, prices: [] },
  ];
  for (const f of friends)
    await prisma.friend.create({
      data: { userId: DEMO_USER.id, 
        name: f.name,
        code: f.code,
        color: f.color,
        status: f.accepted ? "AMIGO" : "PENDIENTE",
        acceptedAt: f.accepted ? at("2026-10-01") : null,
        prices: { create: f.prices.map(([name, unit, unitPrice, shop, day]) => ({ name, unit, unitPrice, ...store(shop), seenAt: at(day) })) },
      },
    });

  // Metas.
  const viaje = await prisma.goal.create({ data: { userId: DEMO_USER.id,  name: "Viaje a Lisboa", target: 90000, deadline: new Date("2027-06-30T00:00:00Z"), icon: "viaje", color: "#5B8DEF" } });
  for (const m of ["06", "07", "08", "09", "10", "11", "12"]) await prisma.goalContribution.create({ data: { goalId: viaje.id, amount: 6000, date: new Date(`2026-${m}-01T00:00:00Z`), note: "Aportación mensual" } });
  const colchon = await prisma.goal.create({ data: { userId: DEMO_USER.id,  name: "Colchón de emergencia", target: 300000, icon: "colchon", color: "#0B8574" } });
  await prisma.goalContribution.create({ data: { goalId: colchon.id, amount: 150000, date: new Date("2026-02-01T00:00:00Z"), note: "Lo que tenía ahorrado" } });
  for (const m of ["03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]) await prisma.goalContribution.create({ data: { goalId: colchon.id, amount: 10000, date: new Date(`2026-${m}-02T00:00:00Z`), note: "Aportación mensual" } });

  const savings = await recalculateSavings("seed", "al cargar los datos de ejemplo");
  console.log(
    `\n${await prisma.invoice.count()} gastos · ${await prisma.company.count()} comercios · ${await prisma.article.count()} productos · ${await prisma.warranty.count()} garantías · ${await prisma.claim.count()} reclamaciones · ${await prisma.income.count()} ingresos · ${await prisma.friend.count()} amigos · ` +
      `ahorro ${formatCents(savings.report.yearly)}/año + ${formatCents(savings.report.once)} a reclamar`,
  );
}

runAsUser(DEMO_USER.id, main)
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
