import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { analyzeSavings, type SavingsReport } from "./domain/savings";
import { loadExpenses, savingsInputs } from "./expenses";

/** Carga los gastos y sus productos y pasa el asesor de ahorro. */
export async function savingsReport(now = new Date()): Promise<SavingsReport> {
  const { invoices, lines } = savingsInputs(await loadExpenses());
  return analyzeSavings(invoices, lines, now);
}

export type SavingsTrigger = "upload" | "invoice" | "catalog" | "manual" | "seed" | "first";

export interface SavedSavings {
  id: string;
  calculatedAt: Date;
  trigger: SavingsTrigger;
  reason: string;
  report: SavingsReport;
  /** Cambio respecto al cálculo anterior (céntimos), o null si es el primero. */
  delta: { yearly: number; once: number } | null;
}

/** Cálculos que se guardan; los más antiguos se borran. */
const KEEP_SNAPSHOTS = 50;

function parseReport(json: string): SavingsReport {
  const r = JSON.parse(json) as SavingsReport;
  return { ...r, windowFrom: new Date(r.windowFrom), windowTo: new Date(r.windowTo) };
}

async function withDelta(s: { id: string; createdAt: Date; trigger: string; reason: string; report: string; yearly: number; once: number }): Promise<SavedSavings> {
  const prev = await prisma.savingsSnapshot.findFirst({ where: { createdAt: { lt: s.createdAt } }, orderBy: { createdAt: "desc" } });
  return {
    id: s.id,
    calculatedAt: s.createdAt,
    trigger: s.trigger as SavingsTrigger,
    reason: s.reason,
    report: parseReport(s.report),
    delta: prev ? { yearly: s.yearly - prev.yearly, once: s.once - prev.once } : null,
  };
}

/**
 * Vuelve a pasar el asesor y guarda el resultado con su fecha y el motivo.
 * Se llama al subir facturas, al cambiarlas, al tocar empresas o artículos y con «Recalcular».
 */
export async function recalculateSavings(trigger: SavingsTrigger, reason: string): Promise<SavedSavings> {
  const report = await savingsReport();
  const snap = await prisma.savingsSnapshot.create({
    data: { userId: await currentUserId(), 
      trigger,
      reason,
      yearly: report.yearly,
      once: report.once,
      opportunities: report.opportunities.length,
      report: JSON.stringify(report),
    },
  });
  const old = await prisma.savingsSnapshot.findMany({ orderBy: { createdAt: "desc" }, skip: KEEP_SNAPSHOTS, select: { id: true } });
  if (old.length) await prisma.savingsSnapshot.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
  return withDelta(snap);
}

/** Último cálculo guardado; si aún no hay ninguno, lo calcula. */
export async function latestSavings(): Promise<SavedSavings> {
  const last = await prisma.savingsSnapshot.findFirst({ orderBy: { createdAt: "desc" } });
  return last ? withDelta(last) : recalculateSavings("first", "primer cálculo");
}

/** Solo la marca del último cálculo, para que la página abierta sepa si hay uno nuevo. */
export async function latestSavingsStamp(): Promise<{ id: string; calculatedAt: string } | null> {
  const last = await prisma.savingsSnapshot.findFirst({ orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true } });
  return last ? { id: last.id, calculatedAt: last.createdAt.toISOString() } : null;
}

/** Recalcula sin que un fallo del asesor rompa la operación que lo provocó. */
export async function recalculateSavingsSafely(trigger: SavingsTrigger, reason: string): Promise<void> {
  try {
    await recalculateSavings(trigger, reason);
  } catch (e) {
    console.error("No se pudo recalcular el ahorro", e);
  }
}
