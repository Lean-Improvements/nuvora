"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { recalculateSavingsSafely } from "@/lib/savings";
import { CATEGORIES, DOC_TYPES } from "@/lib/domain/types";
import { deleteInvoice, dismissDuplicate, dismissMerchantPrompt, markReviewed, updateInvoiceData } from "@/lib/invoices";
import { createCompanyFromInvoice } from "@/lib/companies";
import { syncInvoiceArticles } from "@/lib/articles";
import { shareExpense, unshareExpense } from "@/lib/household";

export interface ActionState {
  ok: boolean;
  message: string;
  /** Valores enviados, para no perderlos si hay un error (React vacía el formulario tras enviarlo). */
  values?: Record<string, string>;
}

/** "1.234,56" o "1234.56" → céntimos. Vacío → null. */
function parseMoney(v: string): number | null {
  const s = v.trim().replace(/\s|€/g, "");
  if (!s) return null;
  // Formato español: «1.500,40», «1500,40» o «1.500» (miles). Sin coma, «1500.40» también vale.
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s;
  const n = Number(normalized);
  if (!Number.isFinite(n)) throw new Error(`Importe no válido: «${v}»`);
  return Math.round(n * 100);
}

/** "21" o "21,5" → puntos básicos. */
function parseRate(v: string): number | null {
  const s = v.trim().replace("%", "").replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error(`Tipo no válido: «${v}»`);
  return Math.round(n * 100);
}

const text = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : s));

const schema = z.object({
  docType: z.enum(DOC_TYPES),
  supplierName: text,
  supplierTaxId: text,
  invoiceNumber: text,
  issueDate: z
    .string()
    .trim()
    .transform((s) => (s ? new Date(`${s}T00:00:00Z`) : null))
    .refine((d) => d === null || !Number.isNaN(d.getTime()), "Fecha no válida"),
  baseAmount: z.string().transform(parseMoney),
  vatRate: z.string().transform(parseRate),
  vatAmount: z.string().transform(parseMoney),
  totalAmount: z.string().transform(parseMoney),
  category: z.enum(CATEGORIES),
  paymentMethod: text,
});

function revalidateAll() {
  revalidatePath("/", "layout");
}

/** Recalcula el ahorro tras un cambio en un gasto: «tras corregir el ticket de SuperAhorro Delicias». */
async function recalculateFor(id: string, what: string) {
  const inv = await prisma.invoice.findUnique({ where: { id }, select: { docType: true, supplierName: true } });
  const doc = inv?.docType === "FACTURA" ? "la factura" : "el ticket";
  await recalculateSavingsSafely("invoice", `${what} ${doc}${inv?.supplierName ? ` de ${inv.supplierName}` : ""}`);
}

export async function saveInvoiceAction(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const raw = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(form.get(k) ?? "")]));
  try {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Datos no válidos.", values: raw };
    const inv = await updateInvoiceData(id, parsed.data);
    await recalculateFor(id, "tras corregir");
    revalidateAll();
    return { ok: true, message: inv.status === "OK" ? "Datos guardados. Todo correcto." : "Datos guardados, pero aún hay algo que no cuadra." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudieron guardar los datos.", values: raw };
  }
}

async function run(id: string, fn: () => Promise<unknown>, what = "tras cambiar"): Promise<ActionState> {
  try {
    const r = await fn();
    await recalculateFor(id, what);
    revalidateAll();
    return { ok: true, message: typeof r === "string" ? r : "" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo completar la acción." };
  }
}

export async function markReviewedAction(id: string): Promise<ActionState> {
  return run(id, async () => ((await markReviewed(id)).status === "OK" ? "Marcado como revisado." : "Aún hay errores: corrígelos en los datos."), "tras revisar");
}

export async function dismissDuplicateAction(id: string): Promise<ActionState> {
  return run(id, () => dismissDuplicate(id), "tras quitar el aviso de duplicado de");
}

/** Borra el gasto y vuelve al listado. */
export async function deleteInvoiceAction(id: string): Promise<ActionState> {
  try {
    const inv = await prisma.invoice.findUniqueOrThrow({ where: { id }, select: { supplierName: true } });
    await deleteInvoice(id);
    await recalculateSavingsSafely("invoice", `tras borrar un gasto${inv.supplierName ? ` de ${inv.supplierName}` : ""}`);
    revalidateAll();
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo borrar." };
  }
  redirect("/gastos?borrado=1");
}

/** Da de alta el comercio con los datos leídos del ticket o factura. */
export async function createMerchantFromInvoiceAction(id: string): Promise<ActionState> {
  return run(
    id,
    async () => {
      const r = await createCompanyFromInvoice(id);
      return r.created ? `${r.company.name} dado de alta.` : `${r.company.name} ya existía: vinculado.`;
    },
    "tras dar de alta el comercio de",
  );
}

export async function dismissMerchantPromptAction(id: string): Promise<ActionState> {
  return run(id, () => dismissMerchantPrompt(id));
}

/** Da de alta los productos del gasto que no existan y vincula el resto. */
export async function createArticlesFromInvoiceAction(id: string): Promise<ActionState> {
  return run(
    id,
    async () => {
      const r = await syncInvoiceArticles(id, { autoCreate: true });
      return r.created === 1 ? "1 producto dado de alta." : `${r.created} productos dados de alta.`;
    },
    "tras dar de alta los productos de",
  );
}

/** Reparte el gasto: a partes iguales entre las personas marcadas, o con importes a mano. */
export async function shareExpenseAction(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    const paidBy = String(form.get("paidBy") ?? "");
    const personIds = form.getAll("person").map(String);
    const mode = String(form.get("mode") ?? "equal");
    if (!paidBy) return { ok: false, message: "Elige quién pagó." };
    if (mode === "custom") {
      const amounts = personIds.map((personId) => ({ personId, amount: parseMoney(String(form.get(`amount-${personId}`) ?? "")) ?? 0 }));
      await shareExpense(id, paidBy, { amounts });
    } else {
      await shareExpense(id, paidBy, { personIds });
    }
    revalidateAll();
    return { ok: true, message: personIds.length ? "Reparto guardado." : "Ya no es compartido." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo guardar el reparto." };
  }
}

export async function unshareExpenseAction(id: string): Promise<ActionState> {
  try {
    await unshareExpense(id);
    revalidateAll();
    return { ok: true, message: "Ya no es compartido." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo." };
  }
}
