"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  addWarrantyAction,
  allocateSavingsAction,
  cancelSubscriptionAction,
  claimAfterCancelAction,
  claimCancelAction,
  claimFromInvoiceAction,
  claimFromWarrantyAction,
  deleteAccountAction,
  deleteClaimAction,
  deleteGoalAction,
  deleteWarrantyAction,
  deleteIncomeAction,
  removeFriendAction,
  setShareMineAction,
  simulateAcceptAction,
  receiveExpectedAction,
  setInvoiceAccountAction,
  undoCancelSubscriptionAction,
  warrantyStatusAction,
  type Result,
} from "@/app/premium-actions";
import { WARRANTY_KINDS } from "@/lib/domain/warranties";
import { CheckIcon, CopyIcon, MailIcon, PiggyIcon, ShieldIcon, XIcon } from "./Icons";

function useRun() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const router = useRouter();
  const run = (fn: () => Promise<Result | undefined>) =>
    start(async () => {
      const r = await fn();
      if (r) setMsg(r);
      router.refresh();
    });
  return { pending, msg, run };
}

function Btn({
  fn,
  children,
  className = "btn sm",
  confirm,
  busy,
}: {
  fn: () => Promise<Result | undefined>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
  busy?: string;
}) {
  const { pending, msg, run } = useRun();
  return (
    <span className="decision">
      <button
        type="button"
        className={className}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          run(fn);
        }}
      >
        {pending && busy ? busy : children}
      </button>
      {msg && !msg.ok && <span className="msg err">{msg.message}</span>}
    </span>
  );
}

export const ClaimInvoiceButton = ({ invoiceId, label = "Reclamar" }: { invoiceId: string; label?: string }) => (
  <Btn fn={() => claimFromInvoiceAction(invoiceId)} className="btn sm mark" busy="Preparando…">
    <MailIcon /> {label}
  </Btn>
);

export const ClaimWarrantyButton = ({ warrantyId }: { warrantyId: string }) => (
  <Btn fn={() => claimFromWarrantyAction(warrantyId)} className="btn ghost sm" busy="Preparando…">
    <MailIcon /> Reclamar reparación
  </Btn>
);

export const ClaimCancelButton = ({ merchantKey }: { merchantKey: string }) => (
  <Btn fn={() => claimCancelAction(merchantKey)} className="btn ghost sm" busy="Preparando…">
    <MailIcon /> Pedir la baja
  </Btn>
);

export const ClaimAfterCancelButton = ({ merchantKey }: { merchantKey: string }) => (
  <Btn fn={() => claimAfterCancelAction(merchantKey)} className="btn sm mark" busy="Preparando…">
    <MailIcon /> Reclamar lo cobrado
  </Btn>
);

export const CancelSubscriptionButton = ({ merchantKey, name }: { merchantKey: string; name: string }) => (
  <Btn fn={() => cancelSubscriptionAction(merchantKey)} className="btn ghost sm" confirm={`¿Ya te has dado de baja de ${name}? Nuvora lo apuntará y te avisará si te vuelven a cobrar.`}>
    <CheckIcon /> Ya me he dado de baja
  </Btn>
);

export const UndoCancelButton = ({ merchantKey }: { merchantKey: string }) => (
  <Btn fn={() => undoCancelSubscriptionAction(merchantKey)} className="btn ghost sm">
    Deshacer la baja
  </Btn>
);

export const WarrantyStatusButton = ({ id, status, label }: { id: string; status: "ACTIVE" | "RETURNED" | "DISMISSED"; label: string }) => (
  <Btn fn={() => warrantyStatusAction(id, status)} className="btn ghost sm">
    {label}
  </Btn>
);

export const DeleteWarrantyButton = ({ id }: { id: string }) => (
  <Btn fn={() => deleteWarrantyAction(id)} className="icon-btn" confirm="¿Quitar este producto de Garantías?">
    <XIcon />
  </Btn>
);

export const AllocateButton = ({ goalId, amount }: { goalId: string; amount: string }) => (
  <Btn fn={() => allocateSavingsAction(goalId)} className="btn sm mark" busy="Apartando…">
    <PiggyIcon /> Apartar {amount}
  </Btn>
);

export const DeleteGoalButton = ({ goalId, name }: { goalId: string; name: string }) => (
  <Btn fn={() => deleteGoalAction(goalId)} className="btn danger sm" confirm={`¿Borrar la meta «${name}» y sus aportaciones?`}>
    Borrar meta
  </Btn>
);

export const DeleteClaimButton = ({ id }: { id: string }) => (
  <Btn fn={() => deleteClaimAction(id)} className="btn danger sm" confirm="¿Borrar esta reclamación?">
    Borrar
  </Btn>
);

export const DeleteAccountButton = ({ id, name }: { id: string; name: string }) => (
  <Btn fn={() => deleteAccountAction(id)} className="btn danger sm" confirm={`¿Borrar «${name}»? Sus gastos se quedan, sin cuenta asignada.`}>
    Borrar
  </Btn>
);

/** Añadir a Garantías un producto de un ticket que Nuvora no siguió solo. */
export function TrackWarrantyButton({ invoiceId, lineId }: { invoiceId: string; lineId: string }) {
  const { pending, msg, run } = useRun();
  const [kind, setKind] = useState<string>("electrónica");
  return (
    <span className="decision track">
      <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo de producto">
        {WARRANTY_KINDS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
      <button type="button" className="btn ghost sm" disabled={pending} onClick={() => run(() => addWarrantyAction(invoiceId, lineId, kind))}>
        <ShieldIcon /> Seguir garantía
      </button>
      {msg && !msg.ok && <span className="msg err">{msg.message}</span>}
    </span>
  );
}

/** Selector de la cuenta con la que se pagó un gasto. */
export function AccountPicker({ invoiceId, value, accounts }: { invoiceId: string; value: string | null; accounts: { id: string; name: string; last4: string | null }[] }) {
  const { pending, msg, run } = useRun();
  return (
    <span className="decision">
      <select
        className="account-picker"
        defaultValue={value ?? ""}
        disabled={pending}
        aria-label="Cuenta con la que pagaste"
        onChange={(e) => {
          const v = e.target.value;
          run(() => setInvoiceAccountAction(invoiceId, v || null));
        }}
      >
        <option value="">Sin cuenta</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
            {a.last4 ? ` ·· ${a.last4}` : ""}
          </option>
        ))}
      </select>
      {msg && <span className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.message}</span>}
    </span>
  );
}

export function CopyButton({ text, label = "Copiar el escrito" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
    >
      {done ? <CheckIcon /> : <CopyIcon />} {done ? "Copiado" : label}
    </button>
  );
}

export const ReceiveExpectedButton = ({ incomeKey }: { incomeKey: string }) => (
  <Btn fn={() => receiveExpectedAction(incomeKey)} className="btn sm" busy="Apuntando…">
    <CheckIcon /> Ya lo he cobrado
  </Btn>
);

export const DeleteIncomeButton = ({ id }: { id: string }) => (
  <Btn fn={() => deleteIncomeAction(id)} className="btn danger sm" confirm="¿Borrar este ingreso?">
    Borrar
  </Btn>
);

export const SimulateAcceptButton = ({ id }: { id: string }) => (
  <Btn fn={() => simulateAcceptAction(id)} className="btn sm" busy="Aceptando…">
    <CheckIcon /> Simular que acepta (demo)
  </Btn>
);

export const ShareMineButton = ({ id, share }: { id: string; share: boolean }) => (
  <Btn fn={() => setShareMineAction(id, !share)} className="btn ghost sm">
    {share ? "Pausar compartir" : "Volver a compartir"}
  </Btn>
);

export const RemoveFriendButton = ({ id, name }: { id: string; name: string }) => (
  <Btn fn={() => removeFriendAction(id)} className="btn danger sm" confirm={`¿Dejar de ser amigos de ${name}? Se borrarán sus precios y dejará de recibir los tuyos.`}>
    Quitar
  </Btn>
);
