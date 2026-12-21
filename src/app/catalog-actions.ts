"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ArticleValidationError, createAllPendingArticles, deleteArticle, updateArticle, upsertArticle } from "@/lib/articles";
import { CompanyValidationError, createCompanyFromInvoice, deleteCompany, updateCompany, upsertCompany } from "@/lib/companies";
import type { ArticleInput } from "@/lib/domain/article";
import type { CompanyInput } from "@/lib/domain/party";
import { addPerson, removePerson, setBudget } from "@/lib/household";
import { recalculateSavingsSafely } from "@/lib/savings";

/** Estado de los formularios de comercio y producto: mensaje general y errores por campo. */
export interface FormState {
  ok: boolean;
  message: string;
  errors: Record<string, string>;
  /** Lo que se envió, para no perderlo si hay errores (React vacía el formulario tras enviarlo). */
  values?: Record<string, string>;
}

function submitted(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string" && !k.startsWith("$")) out[k] = v;
  return out;
}

/** Altas y cambios de comercios o productos afectan al ahorro (agrupan productos y comercios): se recalcula. */
async function revalidateAll(reason = "tras cambiar comercios o productos") {
  await recalculateSavingsSafely("catalog", reason);
  revalidatePath("/", "layout");
}

const str = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v : null;
};

function companyInput(form: FormData): CompanyInput {
  return {
    name: str(form, "name"),
    taxId: str(form, "taxId"),
    address: str(form, "address"),
    postalCode: str(form, "postalCode"),
    city: str(form, "city"),
    email: str(form, "email"),
    phone: str(form, "phone"),
    iban: str(form, "iban"),
    defaultCategory: str(form, "defaultCategory") || null,
    notes: str(form, "notes"),
  };
}

/** Crea (id = null) o actualiza un comercio desde su formulario. */
export async function saveCompanyAction(id: string | null, source: "manual" | "invoice", _prev: FormState, form: FormData): Promise<FormState> {
  let newId: string | null = null;
  try {
    if (id) {
      await updateCompany(id, companyInput(form));
    } else {
      const r = await upsertCompany(companyInput(form), source);
      newId = r.company.id;
    }
  } catch (e) {
    if (e instanceof CompanyValidationError) return { ok: false, message: "Revisa los campos marcados.", errors: e.errors, values: submitted(form) };
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo guardar.", errors: {}, values: submitted(form) };
  }
  await revalidateAll();
  if (newId) redirect(`/comercios/${newId}?alta=1`);
  return { ok: true, message: "Datos guardados.", errors: {} };
}

export async function deleteCompanyAction(id: string): Promise<void> {
  await deleteCompany(id);
  await revalidateAll();
  redirect("/comercios");
}

/** Alta en un clic con los datos leídos del ticket. */
export async function quickCreateCompanyAction(invoiceId: string): Promise<{ ok: boolean; message: string }> {
  try {
    const r = await createCompanyFromInvoice(invoiceId);
    await revalidateAll();
    return { ok: true, message: r.created ? `${r.company.name} dado de alta.` : `${r.company.name} ya existía; vinculado.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo dar de alta." };
  }
}

/** «1.234,56» → céntimos. */
function parseMoney(v: string | null): number | null {
  const s = (v ?? "").trim().replace(/\s|€/g, "");
  if (!s) return null;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  if (!Number.isFinite(n)) throw new ArticleValidationError({ unitPrice: `Precio no válido: «${v}».` });
  return Math.round(n * 100);
}

function articleInput(form: FormData): Partial<ArticleInput> {
  return {
    code: str(form, "code"),
    name: str(form, "name"),
    unit: str(form, "unit"),
    unitPrice: parseMoney(str(form, "unitPrice")),
    category: str(form, "category") || null,
    merchantKey: str(form, "merchantKey") || null,
    notes: str(form, "notes"),
  };
}

export async function saveArticleAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  let newId: string | null = null;
  try {
    const input = articleInput(form);
    if (id) await updateArticle(id, input);
    else {
      const r = await upsertArticle(input, "manual");
      if (!r.created) return { ok: false, message: `Ya existe «${r.article.name}» en ese comercio.`, errors: { name: "Ya existe." }, values: submitted(form) };
      newId = r.article.id;
    }
  } catch (e) {
    if (e instanceof ArticleValidationError) return { ok: false, message: "Revisa los campos marcados.", errors: e.errors, values: submitted(form) };
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo guardar.", errors: {}, values: submitted(form) };
  }
  await revalidateAll();
  if (newId) redirect(`/productos/${newId}?alta=1`);
  return { ok: true, message: "Datos guardados.", errors: {} };
}

export async function deleteArticleAction(id: string): Promise<void> {
  await deleteArticle(id);
  await revalidateAll();
  redirect("/productos");
}

export async function createAllPendingArticlesAction(): Promise<{ ok: boolean; message: string }> {
  const n = await createAllPendingArticles();
  await revalidateAll();
  return { ok: true, message: n === 1 ? "1 producto dado de alta." : `${n} productos dados de alta.` };
}

// ── Presupuesto ──

/** Guarda el límite de una categoría (vacío o 0 lo quita). */
export async function setBudgetAction(category: string, _prev: FormState, form: FormData): Promise<FormState> {
  try {
    const raw = str(form, "limit") ?? "";
    const limit = raw.trim() ? parseMoney(raw) : null;
    await setBudget(category, limit);
    revalidatePath("/", "layout");
    return { ok: true, message: limit ? "Límite guardado." : "Límite quitado.", errors: {} };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo guardar.", errors: { limit: "Revisa el importe." }, values: submitted(form) };
  }
}

// ── Personas para gastos compartidos ──

export async function addPersonAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    const p = await addPerson(str(form, "name") ?? "");
    revalidatePath("/", "layout");
    return { ok: true, message: `${p.name} añadido.`, errors: {} };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo añadir.", errors: { name: "Revisa el nombre." }, values: submitted(form) };
  }
}

export async function removePersonAction(id: string): Promise<{ ok: boolean; message: string }> {
  try {
    await removePerson(id);
    revalidatePath("/", "layout");
    return { ok: true, message: "Persona quitada." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo quitar." };
  }
}
