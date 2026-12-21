"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addPersonAction, removePersonAction, setBudgetAction, type FormState } from "@/app/catalog-actions";
import { CheckIcon, PlusIcon, XIcon } from "./Icons";

const initial: FormState = { ok: true, message: "", errors: {} };

/** Límite mensual de una categoría, editable en línea. Vacío lo quita. */
export function BudgetLimitForm({ category, limit }: { category: string; limit: number | null }) {
  const [state, action, pending] = useActionState(setBudgetAction.bind(null, category), initial);
  const value = state.values?.limit ?? (limit != null ? String(limit / 100).replace(".", ",") : "");
  return (
    <form key={`${limit}-${state.values ? JSON.stringify(state.values) : ""}`} action={action} className="limit-form">
      <label className="sr-only" htmlFor={`limit-${category}`}>
        Límite mensual de {category}
      </label>
      <input
        id={`limit-${category}`}
        name="limit"
        inputMode="decimal"
        className={`num-input${state.errors.limit ? " has-issue" : ""}`}
        defaultValue={value}
        placeholder="Sin límite"
        aria-invalid={state.errors.limit ? true : undefined}
      />
      <span className="eur">€</span>
      <button className="btn ghost sm" type="submit" disabled={pending} aria-label={`Guardar límite de ${category}`}>
        <CheckIcon />
      </button>
      {state.message && !state.ok && <span className="msg err">{state.message}</span>}
    </form>
  );
}

export function AddPersonForm() {
  const [state, action, pending] = useActionState(addPersonAction, initial);
  return (
    <form key={state.ok ? state.message : "error"} action={action} className="add-person">
      <label className="sr-only" htmlFor="person-name">
        Nombre
      </label>
      <input id="person-name" name="name" placeholder="Nombre (p. ej. Ana)" defaultValue={state.values?.name ?? ""} autoComplete="off" />
      <button className="btn sm" type="submit" disabled={pending}>
        <PlusIcon /> Añadir
      </button>
      {state.message && <span className={`msg ${state.ok ? "ok" : "err"}`}>{state.message}</span>}
    </form>
  );
}

export function RemovePersonButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  return (
    <>
      <button
        type="button"
        className="btn ghost sm icon-only"
        disabled={pending}
        aria-label={`Quitar a ${name}`}
        title={`Quitar a ${name}`}
        onClick={() =>
          start(async () => {
            const r = await removePersonAction(id);
            setMsg(r.ok ? null : r.message);
            router.refresh();
          })
        }
      >
        <XIcon />
      </button>
      {msg && <span className="msg err">{msg}</span>}
    </>
  );
}
