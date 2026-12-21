"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addContribution,
  addWarranty,
  allocateSavings,
  cancelSubscription,
  claimAfterCancel,
  claimCancel,
  claimFromInvoice,
  claimFromWarranty,
  createGoal,
  deleteAccount,
  deleteAllData,
  deleteClaim,
  deleteGoal,
  deleteWarranty,
  saveAccount,
  setInvoiceAccount,
  undoCancelSubscription,
  updateClaim,
  updateWarranty,
} from "@/lib/premium";
import { STORAGE_DIR } from "@/lib/invoices";
import { deleteIncome, receiveExpected, saveIncome } from "@/lib/income";
import { addFriend, removeFriend, setShareMine, simulateAccept } from "@/lib/friends";
import { recalculateSavingsSafely } from "@/lib/savings";
import { CLAIM_STATUSES, type ClaimStatus } from "@/lib/domain/claims";
import { WARRANTY_KINDS, type WarrantyKind } from "@/lib/domain/warranties";
import { ACCOUNT_KINDS, GOAL_ICONS } from "@/lib/domain/goals";

export interface Result {
  ok: boolean;
  message: string;
  values?: Record<string, string>;
}

const str = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
};

function money(v: string): number | null {
  const s = v.replace(/\s|€/g, "");
  if (!s) return null;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s);
  if (!Number.isFinite(n)) throw new Error(`Importe no válido: «${v}»`);
  return Math.round(n * 100);
}

const values = (form: FormData) => Object.fromEntries([...form.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$"))) as Record<string, string>;

async function wrap(fn: () => Promise<unknown>, message: string, form?: FormData): Promise<Result> {
  try {
    await fn();
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo guardar.", values: form ? values(form) : undefined };
  }
}

// ── Cuentas ──

export async function setInvoiceAccountAction(invoiceId: string, accountId: string | null): Promise<Result> {
  return wrap(() => setInvoiceAccount(invoiceId, accountId || null), "Cuenta guardada.");
}

export async function saveAccountAction(id: string | null, _prev: Result, form: FormData): Promise<Result> {
  const kind = str(form, "kind");
  return wrap(
    async () => {
      if (!(ACCOUNT_KINDS as readonly string[]).includes(kind)) throw new Error("Elige el tipo de cuenta.");
      await saveAccount({ id: id ?? undefined, name: str(form, "name"), kind, last4: str(form, "last4") || null, isDefault: form.get("isDefault") === "on" });
    },
    id ? "Cuenta guardada." : "Cuenta añadida.",
    form,
  );
}

export async function deleteAccountAction(id: string): Promise<Result> {
  return wrap(() => deleteAccount(id), "Cuenta borrada. Sus gastos quedan sin cuenta.");
}

// ── Garantías ──

export async function addWarrantyAction(invoiceId: string, lineId: string, kind: string): Promise<Result> {
  return wrap(async () => {
    if (!(WARRANTY_KINDS as string[]).includes(kind)) throw new Error("Tipo de producto no válido.");
    await addWarranty(invoiceId, lineId, kind as WarrantyKind);
  }, "Añadido a Garantías.");
}

export async function warrantyStatusAction(id: string, status: "ACTIVE" | "RETURNED" | "DISMISSED"): Promise<Result> {
  return wrap(() => updateWarranty(id, { status }), status === "RETURNED" ? "Marcado como devuelto." : status === "DISMISSED" ? "Ya no se sigue." : "Se vuelve a seguir.");
}

export async function deleteWarrantyAction(id: string): Promise<Result> {
  return wrap(() => deleteWarranty(id), "Quitado de Garantías.");
}

// ── Reclamaciones: se prepara el escrito y se abre ──

async function openClaim(fn: () => Promise<{ id: string }>): Promise<Result> {
  let id: string;
  try {
    id = (await fn()).id;
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo preparar la reclamación." };
  }
  revalidatePath("/", "layout");
  redirect(`/reclamaciones/${id}`);
}

export async function claimFromInvoiceAction(invoiceId: string): Promise<Result> {
  return openClaim(() => claimFromInvoice(invoiceId));
}
export async function claimFromWarrantyAction(warrantyId: string): Promise<Result> {
  return openClaim(() => claimFromWarranty(warrantyId));
}
export async function claimCancelAction(merchantKey: string): Promise<Result> {
  return openClaim(() => claimCancel(merchantKey));
}
export async function claimAfterCancelAction(merchantKey: string): Promise<Result> {
  return openClaim(() => claimAfterCancel(merchantKey));
}

export async function updateClaimAction(id: string, _prev: Result, form: FormData): Promise<Result> {
  const status = str(form, "status") as ClaimStatus;
  return wrap(
    async () => {
      if (status && !CLAIM_STATUSES.includes(status)) throw new Error("Estado no válido.");
      await updateClaim(id, { status: status || undefined, recovered: form.has("recovered") ? money(str(form, "recovered")) : undefined, body: form.has("body") ? str(form, "body") : undefined });
    },
    status === "GANADA" ? "¡Reclamación ganada! Suma a tu ahorro conseguido." : "Guardado.",
    form,
  );
}

export async function deleteClaimAction(id: string): Promise<Result> {
  try {
    await deleteClaim(id);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo borrar." };
  }
  revalidatePath("/", "layout");
  redirect("/reclamaciones");
}

// ── Suscripciones ──

export async function cancelSubscriptionAction(merchantKey: string): Promise<Result> {
  return wrap(() => cancelSubscription(merchantKey, new Date()), "Marcada como dada de baja. Te avisaremos si te vuelven a cobrar.");
}

export async function undoCancelSubscriptionAction(merchantKey: string): Promise<Result> {
  return wrap(() => undoCancelSubscription(merchantKey), "Vuelve a estar activa.");
}

// ── Metas ──

export async function createGoalAction(_prev: Result, form: FormData): Promise<Result> {
  return wrap(
    async () => {
      const name = str(form, "name");
      const target = money(str(form, "target"));
      const icon = str(form, "icon") || "meta";
      const deadline = str(form, "deadline");
      if (!name) throw new Error("Ponle nombre a la meta.");
      if (!target || target <= 0) throw new Error("¿Cuánto quieres ahorrar?");
      if (!(GOAL_ICONS as readonly string[]).includes(icon)) throw new Error("Tipo de meta no válido.");
      await createGoal({ name, target, icon, deadline: deadline ? new Date(`${deadline}T00:00:00Z`) : null });
    },
    "Meta creada.",
    form,
  );
}

export async function contributeAction(goalId: string, _prev: Result, form: FormData): Promise<Result> {
  return wrap(
    async () => {
      const amount = money(str(form, "amount"));
      if (!amount) throw new Error("Escribe un importe.");
      await addContribution(goalId, form.get("withdraw") === "1" ? -amount : amount, str(form, "note") || null);
    },
    "Guardado.",
    form,
  );
}

export async function allocateSavingsAction(goalId: string): Promise<Result> {
  return wrap(() => allocateSavings(goalId), "Apartado en tu meta.");
}

export async function deleteGoalAction(goalId: string): Promise<Result> {
  return wrap(() => deleteGoal(goalId), "Meta borrada.");
}

// ── Ingresos ──

const optMoney = (form: FormData, k: string) => money(str(form, k));

export async function saveIncomeAction(id: string | null, _prev: Result, form: FormData): Promise<Result> {
  return wrap(
    async () => {
      const date = str(form, "date");
      await saveIncome(id, {
        date: new Date(`${date}T00:00:00Z`),
        amount: optMoney(form, "amount") ?? 0,
        gross: optMoney(form, "gross"),
        withheld: optMoney(form, "withheld"),
        kind: str(form, "kind"),
        source: str(form, "source"),
        recurring: form.get("recurring") === "on",
        accountId: str(form, "accountId") || null,
        notes: str(form, "notes") || null,
      });
    },
    id ? "Ingreso guardado." : "Ingreso apuntado.",
    form,
  );
}

export async function deleteIncomeAction(id: string): Promise<Result> {
  return wrap(() => deleteIncome(id), "Ingreso borrado.");
}

export async function receiveExpectedAction(key: string): Promise<Result> {
  return wrap(() => receiveExpected(key), "Apuntado. Si el importe cambió, edítalo en la lista.");
}

// ── Amigos ──

export async function addFriendAction(_prev: Result, form: FormData): Promise<Result> {
  return wrap(() => addFriend(str(form, "name"), str(form, "code")), "Invitación enviada. Cuando acepte, Nuvora cruzará vuestros precios.", form);
}

export async function simulateAcceptAction(id: string): Promise<Result> {
  return wrap(() => simulateAccept(id), "Ha aceptado (demo). Ya se cruzan vuestros precios.");
}

export async function setShareMineAction(id: string, share: boolean): Promise<Result> {
  return wrap(() => setShareMine(id, share), share ? "Vuelves a compartir tus precios." : "Has pausado compartir tus precios con esta persona.");
}

export async function removeFriendAction(id: string): Promise<Result> {
  return wrap(() => removeFriend(id), "Ya no sois amigos en Nuvora. Sus precios se han borrado.");
}

// ── Privacidad ──

export async function deleteAllDataAction(_prev: Result, form: FormData): Promise<Result> {
  if (str(form, "confirm").toUpperCase() !== "BORRAR") return { ok: false, message: "Escribe BORRAR para confirmar." };
  const r = await wrap(() => deleteAllData(STORAGE_DIR), "Todos tus datos se han borrado.");
  if (r.ok) await recalculateSavingsSafely("manual", "tras borrar todos los datos");
  return r;
}
