"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { contributeAction, createGoalAction, deleteAllDataAction, saveAccountAction, saveIncomeAction, addFriendAction, updateClaimAction, type Result } from "@/app/premium-actions";
import { INCOME_KIND_LABELS, INCOME_KINDS } from "@/lib/domain/income";
import { ACCOUNT_KIND_LABELS, ACCOUNT_KINDS, GOAL_ICON_LABELS, GOAL_ICONS } from "@/lib/domain/goals";
import { CLAIM_STATUS_LABELS, CLAIM_STATUSES, type ClaimStatus } from "@/lib/domain/claims";
import { PlusIcon } from "./Icons";

const initial: Result = { ok: true, message: "" };

/** React 19 vacía el formulario al terminar una acción: se envía a mano para conservar lo escrito si hay errores. */
function useForm(action: (prev: Result, form: FormData) => Promise<Result>) {
  const [state, run, pending] = useActionState(action, initial);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const data = new FormData(form, submitter);
    startTransition(async () => {
      run(data);
    });
  };
  return { state, onSubmit, pending };
}

function Msg({ state }: { state: Result }) {
  if (!state.message) return null;
  return (
    <p className={`msg ${state.ok ? "ok" : "err"}`} role={state.ok ? "status" : "alert"}>
      {state.message}
    </p>
  );
}

export function AccountForm({ account }: { account?: { id: string; name: string; kind: string; last4: string | null; isDefault: boolean } }) {
  const { state, onSubmit, pending } = useForm(saveAccountAction.bind(null, account?.id ?? null));
  const v = state.values;
  return (
    <form className="inline-form" onSubmit={onSubmit}>
      <label>
        <span>Nombre</span>
        <input name="name" required defaultValue={v?.name ?? account?.name ?? ""} placeholder="Tarjeta del banco" />
      </label>
      <label>
        <span>Tipo</span>
        <select name="kind" defaultValue={v?.kind ?? account?.kind ?? "TARJETA"}>
          {ACCOUNT_KINDS.map((k) => (
            <option key={k} value={k}>
              {ACCOUNT_KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="narrow">
        <span>Últimos 4</span>
        <input name="last4" inputMode="numeric" maxLength={4} defaultValue={v?.last4 ?? account?.last4 ?? ""} placeholder="1234" />
      </label>
      <label className="check">
        <input type="checkbox" name="isDefault" defaultChecked={account?.isDefault ?? false} /> La que más uso
      </label>
      <button className="btn sm" disabled={pending}>
        {account ? "Guardar" : (
          <>
            <PlusIcon /> Añadir
          </>
        )}
      </button>
      <Msg state={state} />
    </form>
  );
}

export function GoalForm() {
  const { state, onSubmit, pending } = useForm(createGoalAction);
  const v = state.values;
  return (
    <form className="stack-form" onSubmit={onSubmit}>
      <label>
        <span>¿Para qué ahorras?</span>
        <input name="name" required defaultValue={v?.name ?? ""} placeholder="Viaje a Oporto" />
      </label>
      <div className="row2">
        <label>
          <span>Cuánto necesitas</span>
          <input name="target" required inputMode="decimal" defaultValue={v?.target ?? ""} placeholder="600" />
        </label>
        <label>
          <span>Para cuándo (opcional)</span>
          <input name="deadline" type="date" defaultValue={v?.deadline ?? ""} />
        </label>
      </div>
      <label>
        <span>Tipo</span>
        <select name="icon" defaultValue={v?.icon ?? "viaje"}>
          {GOAL_ICONS.map((k) => (
            <option key={k} value={k}>
              {GOAL_ICON_LABELS[k]}
            </option>
          ))}
        </select>
      </label>
      <button className="btn" disabled={pending}>
        <PlusIcon /> Crear meta
      </button>
      <Msg state={state} />
    </form>
  );
}

export function ContributeForm({ goalId }: { goalId: string }) {
  const { state, onSubmit, pending } = useForm(contributeAction.bind(null, goalId));
  return (
    <form className="inline-form contribute" onSubmit={onSubmit}>
      <input name="amount" inputMode="decimal" placeholder="Importe" aria-label="Importe" required defaultValue={state.values?.amount ?? ""} />
      <button className="btn sm" name="withdraw" value="0" disabled={pending}>
        Añadir
      </button>
      <button className="btn ghost sm" name="withdraw" value="1" disabled={pending}>
        Sacar
      </button>
      <Msg state={state} />
    </form>
  );
}

export function ClaimStatusForm({ id, status, recovered }: { id: string; status: ClaimStatus; recovered: string }) {
  const { state, onSubmit, pending } = useForm(updateClaimAction.bind(null, id));
  const [s, setS] = useState<ClaimStatus>(status);
  return (
    <form className="stack-form" onSubmit={onSubmit}>
      <fieldset className="seg" aria-label="Estado">
        {CLAIM_STATUSES.map((k) => (
          <label key={k} className={s === k ? "on" : undefined}>
            <input type="radio" name="status" value={k} checked={s === k} onChange={() => setS(k)} />
            {CLAIM_STATUS_LABELS[k]}
          </label>
        ))}
      </fieldset>
      {s === "GANADA" && (
        <label>
          <span>¿Cuánto te han devuelto?</span>
          <input name="recovered" inputMode="decimal" defaultValue={state.values?.recovered ?? recovered} />
        </label>
      )}
      <button className="btn sm" disabled={pending}>
        Guardar estado
      </button>
      <Msg state={state} />
    </form>
  );
}

export function ClaimBodyForm({ id, body }: { id: string; body: string }) {
  const { state, onSubmit, pending } = useForm(updateClaimAction.bind(null, id));
  return (
    <form className="stack-form" onSubmit={onSubmit}>
      <textarea name="body" className="letter" defaultValue={state.values?.body ?? body} rows={18} aria-label="Texto de la reclamación" />
      <div className="row-actions">
        <button className="btn ghost sm" disabled={pending}>
          Guardar cambios del texto
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}

export function DeleteAllForm() {
  const { state, onSubmit, pending } = useForm(deleteAllDataAction);
  return (
    <form className="inline-form" onSubmit={onSubmit}>
      <label>
        <span>Escribe BORRAR para confirmar</span>
        <input name="confirm" autoComplete="off" placeholder="BORRAR" />
      </label>
      <button className="btn danger solid sm" disabled={pending}>
        Borrar todos mis datos
      </button>
      <Msg state={state} />
    </form>
  );
}

export interface IncomeFormValues {
  id: string;
  date: string;
  amount: string;
  gross: string;
  withheld: string;
  kind: string;
  source: string;
  recurring: boolean;
  accountId: string | null;
  notes: string;
}

/** Apuntar o editar un ingreso. El bruto y la retención solo se piden en nóminas y pagas extra. */
export function IncomeForm({ income, accounts, defaultAccountId, today }: { income?: IncomeFormValues; accounts: { id: string; name: string; last4: string | null }[]; defaultAccountId: string | null; today: string }) {
  const { state, onSubmit, pending } = useForm(saveIncomeAction.bind(null, income?.id ?? null));
  const v = state.values;
  const [kind, setKind] = useState(v?.kind ?? income?.kind ?? "NOMINA");
  const work = kind === "NOMINA" || kind === "EXTRA";
  const ref = useRef<HTMLFormElement>(null);
  // Al apuntar uno nuevo, el formulario se vacía para el siguiente.
  useEffect(() => {
    if (state.ok && !income) {
      ref.current?.reset();
      setKind("NOMINA");
    }
  }, [state, income]);
  return (
    <form ref={ref} className="stack-form" onSubmit={onSubmit}>
      <div className="row2">
        <label>
          <span>Tipo</span>
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            {INCOME_KINDS.map((k) => (
              <option key={k} value={k}>
                {INCOME_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Fecha</span>
          <input name="date" type="date" required defaultValue={v?.date ?? income?.date ?? today} />
        </label>
      </div>
      <label>
        <span>{kind === "NOMINA" || kind === "EXTRA" ? "Empresa" : kind === "DEVOLUCION" ? "Quién te lo devuelve" : "De quién"}</span>
        <input name="source" required defaultValue={v?.source ?? income?.source ?? ""} placeholder={work ? "Tu empresa" : "Hacienda, el inquilino, un comprador…"} />
      </label>
      <label>
        <span>Lo que te ha entrado (neto)</span>
        <input name="amount" required inputMode="decimal" defaultValue={v?.amount ?? income?.amount ?? ""} placeholder="1.850,00" />
      </label>
      {work && (
        <div className="row2">
          <label>
            <span>Bruto (opcional)</span>
            <input name="gross" inputMode="decimal" defaultValue={v?.gross ?? income?.gross ?? ""} placeholder="Para la renta" />
          </label>
          <label>
            <span>Retención IRPF (opcional)</span>
            <input name="withheld" inputMode="decimal" defaultValue={v?.withheld ?? income?.withheld ?? ""} />
          </label>
        </div>
      )}
      <label>
        <span>Cuenta en la que entra</span>
        <select name="accountId" defaultValue={v?.accountId ?? income?.accountId ?? defaultAccountId ?? ""}>
          <option value="">Sin cuenta</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
              {a.last4 ? ` ·· ${a.last4}` : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="check-row">
        <input key={income ? "fijo" : kind} type="checkbox" name="recurring" defaultChecked={income ? income.recurring : v ? v.recurring === "on" : kind === "NOMINA" || kind === "ALQUILER"} /> Se repite cada mes (Nuvora esperará el siguiente)
      </label>
      <button className="btn" disabled={pending}>
        {income ? "Guardar" : (
          <>
            <PlusIcon /> Apuntar ingreso
          </>
        )}
      </button>
      <Msg state={state} />
    </form>
  );
}

/** Añadir un amigo con su código de Nuvora. */
export function AddFriendForm() {
  const { state, onSubmit, pending } = useForm(addFriendAction);
  const v = state.values;
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} className="stack-form" onSubmit={onSubmit}>
      <label>
        <span>Nombre</span>
        <input name="name" required defaultValue={v?.name ?? ""} placeholder="Cómo lo llamas tú" />
      </label>
      <label>
        <span>Su código de amigo</span>
        <input name="code" required defaultValue={v?.code ?? ""} placeholder="NUV-XXXX-XXXX" autoCapitalize="characters" spellCheck={false} />
      </label>
      <button className="btn" disabled={pending}>
        <PlusIcon /> Invitar
      </button>
      <Msg state={state} />
    </form>
  );
}
