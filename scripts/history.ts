/**
 * Un año de gastos personales (de noviembre de 2025 a noviembre de 2026), para que Presupuesto,
 * Suscripciones, Productos y Ahorro tengan con qué comparar. Cada gasto lleva su PDF.
 *
 * Lo que sale de este histórico:
 * - SuperAhorro sube poco a poco leche, aceite, café… y FrescoMarket los tiene más baratos.
 * - StreamFlix sube en octubre; MóvilNet en septiembre; el seguro de hogar un 15 % al renovar.
 * - CineMax+ y StreamFlix a la vez: dos plataformas de vídeo.
 * - Dos tickets con cobros de más.
 * - Reduflación en SuperAhorro: los cereales pasan de 500 g a 450 g en julio y el detergente de 40 a 36 lavados en agosto, al mismo precio.
 * - Donativo mensual a una fundación (desgrava en la renta).
 * - LectorPlus: te das de baja en junio y te vuelven a cobrar en julio.
 * - ElectroCierzo: una cafetera de 2024 con la garantía a punto de caducar y unos auriculares con la devolución a punto de cerrarse.
 *
 * No incluye ningún comercio ni caso de las carpetas demo-facturas, samples o pruebas-manuales.
 */
import { rm } from "node:fs/promises";
import { prisma } from "../src/lib/db";
import { storeInvoice } from "../src/lib/invoices";
import { buildDoc, PRODUCTS as P, type DocSpec, type Item } from "../src/lib/extraction/mockExtractor";
import { categorize } from "../src/lib/domain/categorize";
import { categoryColor } from "../src/lib/ui";
import { invoicePdf } from "./samplePdf";

/** Prefijo de los ficheros del histórico: así se pueden borrar y volver a cargar. */
export const HISTORY_PREFIX = "historico-";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Precio que sube de forma lineal de enero (i = 0) a noviembre (i = 10). */
const rise = (from: number, to: number, i: number) => Math.round(from + ((to - from) * i) / 10);
/** Variación determinista pequeña (para cantidades y consumos). */
const wobble = (i: number, k: number, spread: number) => ((i * 37 + k * 17) % (spread * 2 + 1)) - spread;

export interface HistoryDoc extends DocSpec {
  /** Para repartir el gasto en el seed: con quién se comparte. */
  share?: "pareja" | "piso";
  paidBy?: "yo" | "ana";
}

export function historySpecs(): HistoryDoc[] {
  const out: HistoryDoc[] = [];
  // Seguro de hogar del año pasado: al renovar en noviembre de 2026 sube un 15 %.
  out.push({ merchant: "seguro", number: "VP-H-2025-28810", date: "2025-11-15", vatRate: 0, items: [["Seguro de hogar anual", 1, "ud", 24900]] });
  // Alquiler de diciembre (el resto de meses va en el bucle).
  out.push({ merchant: "alquiler", number: "ID-2612-0151", date: "2026-12-01", vatRate: 0, items: [["Alquiler de vivienda diciembre", 1, "mes", 52000]] });

  for (let i = 0; i < 11; i++) {
    const m = String(i + 1).padStart(2, "0");
    const d = (day: number) => `2026-${m}-${String(day).padStart(2, "0")}`;

    // Supermercado: dos compras al mes en SuperAhorro (que va subiendo) y una en FrescoMarket (más barato).
    for (const [k, day] of [[0, 3], [1, 17]] as const) {
      const items: Item[] = [
        [P.leche, 6, "ud", rise(79, 95, i)],
        [P.pan, 1 + (k + i) % 2, "ud", rise(129, 145, i)],
        [P.aceite, 1, "ud", rise(750, 895, i)],
        [P.huevos, 1, "ud", rise(219, 249, i)],
        [P.cafe, 1 + k, "ud", rise(279, 335, i)],
        [P.yogur, 2, "ud", rise(159, 179, i)],
        [P.platanos, 1 + (wobble(i, k, 3) + 4) / 10, "kg", rise(169, 195, i)],
      ];
      if (k === 0)
        items.push(
          [i >= 7 ? "Detergente líquido 36 lavados" : P.detergente, 1, "ud", i >= 7 ? 775 : rise(695, 775, i)],
          [P.papel, 1, "ud", rise(495, 535, i)],
          [i >= 6 ? "Cereales de avena 450 g" : "Cereales de avena 500 g", 1, "ud", 249],
        );
      if (k === 1) items.push([P.tomate, 3, "ud", rise(79, 85, i)], [P.arroz, 1, "ud", rise(139, 155, i)]);
      out.push({
        merchant: "superahorro",
        number: `T-${m}${day}-${String(100 + i * 7 + k).padStart(4, "0")}`,
        date: d(day),
        items,
        totalError: i === 3 && k === 1 ? 150 : undefined, // abril: 1,50 € de más
        share: "pareja",
        paidBy: k === 0 ? "yo" : "ana",
      });
    }
    out.push({
      merchant: "frescomarket",
      number: `FM-26-${70000 + i * 811}`,
      date: d(24),
      items: [
        [P.leche, 6, "ud", rise(79, 85, i)],
        [P.aceite, 1, "ud", rise(745, 795, i)],
        [P.cafe, 1, "ud", rise(259, 295, i)],
        [P.tomate, 3, "ud", rise(69, 75, i)],
        [P.arroz, 1, "ud", rise(129, 139, i)],
        [P.pollo, 0.8 + (wobble(i, 2, 2) + 2) / 20, "kg", rise(650, 690, i)],
      ],
    });

    // Gasolina dos veces al mes.
    for (const [k, day] of [[0, 8], [1, 22]] as const) {
      out.push({ merchant: "gasolinera", number: `E${k + 1}-${110000 + i * 613 + k}`, date: d(day), items: [["Gasolina sin plomo 95", 36 + wobble(i, k, 5), "l", 152 + ((i + k) % 5) + Math.round(i / 2)]] });
    }

    // Comer fuera: la taberna cada mes (paga Ana, a medias) y la pizzería cada dos meses.
    out.push({
      merchant: "taberna",
      number: `M${m}-${String(200 + i * 13).padStart(4, "0")}`,
      date: d(14),
      items: [["Menú del día", 2, "ud", rise(1250, 1350, i)], ["Café con leche", 2, "ud", 150 + (i > 6 ? 10 : 0)]],
      totalError: i === 6 ? 300 : undefined, // julio: 3,00 € de más
      share: "pareja",
      paidBy: "ana",
    });
    if (i % 2 === 1) out.push({ merchant: "pizzeria", number: `PB-2026-${1000 + i * 41}`, date: d(27), items: [["Pizza margarita", 1, "ud", 1100], ["Pizza barbacoa", 1, "ud", 1250], ["Refresco", 2, "ud", 250]], share: "pareja", paidBy: "ana" });
    if (i % 2 === 0) out.push({ merchant: "farmacia", date: d(11), payment: "Efectivo", items: [["Ibuprofeno 600 mg 40 comprimidos", 1, "ud", 250], ["Crema hidratante facial", i % 4 === 0 ? 1 : 0, "ud", 1295]].filter(([, q]) => q) as Item[] });

    // Recibos: alquiler de tu habitación, luz (a tres, con Pablo), móvil, plataformas, música y gimnasio.
    out.push({ merchant: "alquiler", number: `ID-26${m}-0${140 + i}`, date: d(1), vatRate: 0, items: [[`Alquiler de vivienda ${MONTHS[i]}`, 1, "mes", 52000]] });
    out.push({
      merchant: "luz",
      number: `LA-2026-${String(10000 + i * 9133).padStart(6, "0")}`,
      date: d(2),
      items: [["Término de potencia", 1, "ud", rise(1480, 1542, i)], [`Energía consumida ${MONTHS[(i + 11) % 12]}`, 230 + wobble(i, 1, 40), "kWh", rise(15, 19, i)], ["Impuesto eléctrico", 1, "ud", 300], ["Alquiler de contador", 1, "ud", 98]],
      share: "piso",
      paidBy: "yo",
    });
    out.push({ merchant: "movil", number: `MN-${m}26-${50000 + i * 17}`, date: d(1), items: [["Tarifa Ilimitada 50 GB", 1, "mes", i >= 8 ? 2900 : 2500]] });
    out.push({ merchant: "streamflix", number: `SF-ES-26${m}-${7000 + i}`, date: d(3), payment: "Tarjeta", items: [["Suscripción Premium", 1, "mes", i >= 9 ? 1399 : 1299]] });
    if (i >= 2) out.push({ merchant: "cinemax", number: `CMX-26${m}-${40000 + i}`, date: d(5), payment: "Tarjeta", items: [["Suscripción mensual", 1, "mes", 999]] });
    out.push({ merchant: "sonicmusic", number: `SM-26${m}0${200 + i}`, date: d(2), payment: "Tarjeta", items: [["Plan individual", 1, "mes", 1099]] });
    out.push({ merchant: "gym", number: `GF-${m}26-${900 + i}`, date: d(1), items: [["Cuota mensual", 1, "mes", 3990]] });
    out.push({ merchant: "fundacion", number: `FES-26${m}-${3100 + i}`, date: d(5), vatRate: 0, items: [["Cuota de socio mensual (donativo)", 1, "mes", 1000]] });
    // LectorPlus de enero a junio; te das de baja el 20 de junio y aun así cobra el 3 de julio.
    if (i <= 6) out.push({ merchant: "lectorplus", number: `LP-26${m}-${8800 + i}`, date: d(3), payment: "Tarjeta", items: [["Suscripción ebooks ilimitados", 1, "mes", 899]] });
    if ([2, 5, 8].includes(i)) out.push({ merchant: "ropa", number: `MU-0${500 + i * 11}`, date: d(20), items: [["Camiseta básica algodón", 2, "ud", 1995], ["Calcetines pack 3", 1, "ud", 899]] });
  }
  // ElectroCierzo: la cafetera de enero de 2024 (garantía hasta enero de 2027) y los auriculares de noviembre (devolución hasta el 18 de diciembre).
  out.push({ merchant: "electro", number: "EC-24-000318", date: "2024-01-20", items: [["Cafetera espresso automática", 1, "ud", 14990]] });
  out.push({ merchant: "electro", number: "EC-26-003982", date: "2026-11-18", items: [["Auriculares inalámbricos con cancelación de ruido", 1, "ud", 8990]] });
  out.push({ merchant: "fundacion", number: "FES-2611-3111", date: "2026-11-05", vatRate: 0, items: [["Cuota de socio mensual (donativo)", 1, "mes", 1000]] });
  return out;
}

/** Borra el histórico anterior (si lo hay) y lo vuelve a cargar. Devuelve los gastos creados con su reparto. */
export async function loadPurchaseHistory(log: (s: string) => void = console.log): Promise<{ id: string; spec: HistoryDoc }[]> {
  const old = await prisma.invoice.findMany({ where: { fileName: { startsWith: HISTORY_PREFIX } }, select: { id: true, storedPath: true } });
  for (const o of old) if (o.storedPath) await rm(o.storedPath, { force: true });
  if (old.length) {
    await prisma.invoice.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
    log(`Histórico anterior borrado (${old.length} gastos).`);
  }

  const created: { id: string; spec: HistoryDoc }[] = [];
  for (const spec of historySpecs()) {
    const data = buildDoc(spec);
    const accent = categoryColor(categorize(data.supplierName, data.lineDescriptions));
    const file = { name: `${HISTORY_PREFIX}${spec.merchant}-${spec.date}.pdf`, mimeType: "application/pdf", bytes: invoicePdf(data, accent) };
    const { invoice } = await storeInvoice(file, data, "mock");
    created.push({ id: invoice.id, spec });
  }
  log(`Histórico cargado: ${created.length} gastos de noviembre de 2025 a noviembre de 2026.`);
  return created;
}
