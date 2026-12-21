"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createArticlesFromInvoiceAction,
  deleteInvoiceAction,
  dismissDuplicateAction,
  dismissMerchantPromptAction,
  markReviewedAction,
  shareExpenseAction,
  unshareExpenseAction,
  type ActionState,
} from "@/app/actions";
import { formatMoney } from "@/lib/format";
import { CheckIcon, XIcon } from "./Icons";

/** Ejecuta una acción de servidor y refresca la página. */
function useRun() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<ActionState | null>(null);
  const router = useRouter();
  const run = (fn: () => Promise<ActionState>) =>
    start(async () => {
      setMsg(await fn());
      router.refresh();
    });
  return { pending, msg, run };
}

export function DismissMerchantButton({ invoiceId }: { invoiceId: string }) {
  const { pending, run } = useRun();
  return (
    <button type="button" className="btn ghost sm" disabled={pending} onClick={() => run(() => dismissMerchantPromptAction(invoiceId))}>
      Ahora no
    </button>
  );
}

export function CreateInvoiceArticlesButton({ invoiceId, count }: { invoiceId: string; count: number }) {
  const { pending, msg, run } = useRun();
  return (
    <span className="decision">
      <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => createArticlesFromInvoiceAction(invoiceId))}>
        {pending ? "Dando de alta…" : count === 1 ? "Dar de alta el producto nuevo" : `Dar de alta los ${count} productos nuevos`}
      </button>
      {msg && <span className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.message}</span>}
    </span>
  );
}

/** «Revisado»: da por buenos los avisos. */
export function MarkReviewedButton({ invoiceId }: { invoiceId: string }) {
  const { pending, msg, run } = useRun();
  return (
    <span className="decision">
      <button type="button" className="btn" disabled={pending} onClick={() => run(() => markReviewedAction(invoiceId))}>
        <CheckIcon /> Está bien así
      </button>
      {msg && <span className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.message}</span>}
    </span>
  );
}

export function DismissDuplicateButton({ invoiceId }: { invoiceId: string }) {
  const { pending, msg, run } = useRun();
  return (
    <>
      <button type="button" className="btn ghost" disabled={pending} onClick={() => run(() => dismissDuplicateAction(invoiceId))}>
        No es un duplicado
      </button>
      {msg && !msg.ok && <span className="msg err">{msg.message}</span>}
    </>
  );
}

/** Borrar el gasto, con confirmación en línea. */
export function DeleteInvoiceButton({ invoiceId, duplicate }: { invoiceId: string; duplicate?: boolean }) {
  const [confirm, setConfirm] = useState(false);
  const { pending, msg, run } = useRun();
  if (!confirm) {
    return (
      <button type="button" className={`btn ${duplicate ? "" : "danger "}sm`} onClick={() => setConfirm(true)}>
        <XIcon /> {duplicate ? "Borrar el duplicado" : "Borrar gasto"}
      </button>
    );
  }
  return (
    <span className="decision">
      <span className="msg err">¿Borrar este gasto y su documento? No se puede deshacer.</span>
      <button type="button" className="btn danger solid sm" disabled={pending} onClick={() => run(() => deleteInvoiceAction(invoiceId))}>
        Sí, borrar
      </button>
      <button type="button" className="btn ghost sm" onClick={() => setConfirm(false)}>
        Cancelar
      </button>
      {msg && !msg.ok && <span className="msg err">{msg.message}</span>}
    </span>
  );
}

export interface SharePerson {
  id: string;
  name: string;
  color: string;
  isMe: boolean;
}

/**
 * Reparto de un gasto: quién pagó y entre quiénes se divide, a partes iguales o con
 * importes a mano. Muestra en vivo cuánto le toca a cada uno.
 */
export function ShareForm({
  invoiceId,
  total,
  people,
  paidById,
  shares,
}: {
  invoiceId: string;
  total: number;
  people: SharePerson[];
  paidById: string | null;
  shares: { personId: string; amount: number }[];
}) {
  const me = people.find((p) => p.isMe)!;
  const [state, action, pending] = useActionState(shareExpenseAction.bind(null, invoiceId), { ok: true, message: "" });
  const [selected, setSelected] = useState<string[]>(shares.length ? shares.map((s) => s.personId) : [me.id]);
  const evenCustom = shares.length > 0 && new Set(shares.map((s) => s.amount)).size > 1 && Math.max(...shares.map((s) => s.amount)) - Math.min(...shares.map((s) => s.amount)) > 1;
  const [mode, setMode] = useState<"equal" | "custom">(evenCustom ? "custom" : "equal");
  const [amounts, setAmounts] = useState<Record<string, string>>(
    Object.fromEntries(people.map((p) => [p.id, ((shares.find((s) => s.personId === p.id)?.amount ?? 0) / 100).toFixed(2).replace(".", ",")])),
  );
  const unshare = useRun();

  const base = selected.length ? Math.floor(total / selected.length) : 0;
  const equalShare = (id: string) => (selected.includes(id) ? base + (selected.indexOf(id) < total - base * selected.length ? 1 : 0) : 0);
  const customSum = selected.reduce((s, id) => s + Math.round(Number((amounts[id] || "0").replace(/\./g, "").replace(",", ".")) * 100 || 0), 0);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <form
      className="share-form"
      onSubmit={(e) => {
        // Sin `action={…}`: React 19 vacía el formulario tras la acción y desmarcaría a las personas elegidas.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="mode" value={mode} />
      <div className="field">
        <label htmlFor="paidBy">Pagó</label>
        <select id="paidBy" name="paidBy" defaultValue={paidById ?? me.id}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.isMe ? `${p.name} (tú)` : p.name}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="share-people">
        <legend>Entre quiénes se reparte</legend>
        {people.map((p) => (
          <label key={p.id} className={`person-pick${selected.includes(p.id) ? " on" : ""}`} style={{ ["--pc" as string]: p.color }}>
            <input type="checkbox" name="person" value={p.id} checked={selected.includes(p.id)} onChange={() => toggle(p.id)} />
            <span className="dot" aria-hidden="true">
              {p.name[0]}
            </span>
            <span className="who">{p.isMe ? `${p.name} (tú)` : p.name}</span>
            {mode === "equal" ? (
              <span className="num">{selected.includes(p.id) ? formatMoney(equalShare(p.id)) : "—"}</span>
            ) : (
              <input
                className="num-input"
                name={`amount-${p.id}`}
                inputMode="decimal"
                aria-label={`Parte de ${p.name}`}
                disabled={!selected.includes(p.id)}
                value={amounts[p.id] ?? ""}
                onChange={(e) => setAmounts((a) => ({ ...a, [p.id]: e.target.value }))}
              />
            )}
          </label>
        ))}
      </fieldset>
      <div className="share-mode">
        <label>
          <input type="radio" checked={mode === "equal"} onChange={() => setMode("equal")} /> A partes iguales
        </label>
        <label>
          <input type="radio" checked={mode === "custom"} onChange={() => setMode("custom")} /> Importes a mano
        </label>
        {mode === "custom" && (
          <span className={`msg ${customSum === total ? "ok" : "err"}`}>
            Suman {formatMoney(customSum)} de {formatMoney(total)}
          </span>
        )}
      </div>
      <div className="decision">
        <button className="btn" type="submit" disabled={pending || selected.length === 0}>
          {pending ? "Guardando…" : "Guardar reparto"}
        </button>
        {shares.length > 0 && (
          <button type="button" className="btn ghost" disabled={unshare.pending} onClick={() => unshare.run(() => unshareExpenseAction(invoiceId))}>
            No compartir
          </button>
        )}
        {(state.message || unshare.msg) && (
          <span className={`msg ${(unshare.msg ?? state).ok ? "ok" : "err"}`}>{(unshare.msg ?? state).message}</span>
        )}
      </div>
    </form>
  );
}
