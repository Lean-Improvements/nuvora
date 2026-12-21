"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createAllPendingArticlesAction,
  deleteArticleAction,
  deleteCompanyAction,
  quickCreateCompanyAction,
  saveArticleAction,
  saveCompanyAction,
  type FormState,
} from "@/app/catalog-actions";
import { CATEGORIES } from "@/lib/domain/types";
import { UNITS } from "@/lib/domain/article";
import { CheckIcon } from "./Icons";

const initial: FormState = { ok: true, message: "", errors: {} };

function Field({
  name,
  label,
  value,
  error,
  full,
  mono,
  numeric,
  type = "text",
  placeholder,
  autoComplete,
}: {
  name: string;
  label: string;
  value: string | null | undefined;
  error?: string;
  full?: boolean;
  mono?: boolean;
  numeric?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const cls = [mono ? "mono" : "", numeric ? "num-input" : "", error ? "has-issue" : ""].filter(Boolean).join(" ");
  return (
    <div className={`field${full ? " full" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={value ?? ""}
        className={cls || undefined}
        placeholder={placeholder}
        autoComplete={autoComplete ?? "off"}
        inputMode={numeric ? "decimal" : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-err` : undefined}
      />
      {error && (
        <span id={`${name}-err`} className="field-err">
          {error}
        </span>
      )}
    </div>
  );
}

export interface CompanyFormValues {
  name: string | null;
  taxId: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  email: string | null;
  phone: string | null;
  iban: string | null;
  defaultCategory: string | null;
  notes: string | null;
}

export function CompanyForm({
  id,
  values,
  source = "manual",
  submitLabel,
}: {
  id: string | null;
  values: CompanyFormValues;
  source?: "manual" | "invoice";
  submitLabel: string;
}) {
  const [state, action, pending] = useActionState(saveCompanyAction.bind(null, id, source), initial);
  const e = state.errors;
  // Tras un error se muestran los valores enviados; si no, los guardados.
  const sv = state.values;
  const v = (k: keyof CompanyFormValues) => (sv ? (sv[k] ?? "") : (values[k] as string | null));
  return (
    <form key={sv ? JSON.stringify(sv) : "saved"} action={action} className="form" noValidate>
      <div className="form-group">Identificación</div>
      <Field name="name" label="Nombre del comercio" value={v("name")} error={e.name} full autoComplete="organization" />
      <Field name="taxId" label="NIF/CIF (opcional)" value={v("taxId")} error={e.taxId} mono />

      <div className="form-group">Contacto</div>
      <Field name="address" label="Dirección" value={v("address")} error={e.address} full autoComplete="street-address" />
      <Field name="postalCode" label="Código postal" value={v("postalCode")} error={e.postalCode} mono autoComplete="postal-code" />
      <Field name="city" label="Población" value={v("city")} error={e.city} autoComplete="address-level2" />
      <Field name="email" label="Email" value={v("email")} error={e.email} type="email" autoComplete="email" />
      <Field name="phone" label="Teléfono" value={v("phone")} error={e.phone} type="tel" autoComplete="tel" />

      <div className="form-group">Recibos y clasificación</div>
      <Field name="iban" label="IBAN de la compañía (recibos domiciliados)" value={v("iban")} error={e.iban} full mono placeholder="ES00 0000 0000 0000 0000 0000" />
      <div className="field">
        <label htmlFor="defaultCategory">Categoría de sus gastos</label>
        <select id="defaultCategory" name="defaultCategory" defaultValue={v("defaultCategory") ?? ""}>
          <option value="">Automática (por palabras clave)</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <Field name="notes" label="Notas" value={v("notes")} error={e.notes} />

      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>
          <CheckIcon /> {pending ? "Guardando…" : submitLabel}
        </button>
        {state.message && <span className={`msg ${state.ok ? "ok" : "err"}`}>{state.message}</span>}
      </div>
    </form>
  );
}

export interface ArticleFormValues {
  code: string | null;
  name: string | null;
  unit: string;
  unitPrice: string;
  category: string | null;
  merchantKey: string | null;
  notes: string | null;
}

export function ArticleForm({
  id,
  values,
  suppliers,
  submitLabel,
}: {
  id: string | null;
  values: ArticleFormValues;
  suppliers: { key: string; name: string }[];
  submitLabel: string;
}) {
  const [state, action, pending] = useActionState(saveArticleAction.bind(null, id), initial);
  const e = state.errors;
  const sv = state.values;
  const v = (k: keyof ArticleFormValues) => (sv ? (sv[k] ?? "") : values[k]);
  const units = UNITS.includes(values.unit as (typeof UNITS)[number]) ? UNITS : [values.unit, ...UNITS];
  return (
    <form key={sv ? JSON.stringify(sv) : "saved"} action={action} className="form" noValidate>
      <Field name="name" label="Nombre" value={v("name")} error={e.name} full />
      <div className="field">
        <label htmlFor="merchantKey">Comercio</label>
        <select id="merchantKey" name="merchantKey" defaultValue={v("merchantKey") ?? ""}>
          <option value="">Sin comercio</option>
          {suppliers.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <Field name="code" label="Referencia (opcional)" value={v("code")} error={e.code} mono />
      <Field name="unitPrice" label="Precio (€, IVA incluido)" value={v("unitPrice")} error={e.unitPrice} numeric />
      <div className="field">
        <label htmlFor="unit">Unidad</label>
        <select id="unit" name="unit" defaultValue={v("unit") ?? "ud"}>
          {units.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="category">Categoría</label>
        <select id="category" name="category" defaultValue={v("category") ?? ""}>
          <option value="">Sin categoría</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <Field name="notes" label="Notas" value={v("notes")} error={e.notes} full />
      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>
          <CheckIcon /> {pending ? "Guardando…" : submitLabel}
        </button>
        {state.message && <span className={`msg ${state.ok ? "ok" : "err"}`}>{state.message}</span>}
      </div>
    </form>
  );
}

/** Botón de borrar con confirmación en línea. */
export function DeleteButton({ kind, id, what }: { kind: "company" | "article"; id: string; what: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  if (!confirm) {
    return (
      <button type="button" className="btn danger sm" onClick={() => setConfirm(true)}>
        Eliminar
      </button>
    );
  }
  return (
    <div className="decision">
      <span className="msg err">¿Eliminar {what}? Sus facturas se conservan.</span>
      <button
        type="button"
        className="btn danger solid sm"
        disabled={pending}
        onClick={() => start(() => (kind === "company" ? deleteCompanyAction(id) : deleteArticleAction(id)))}
      >
        Sí, eliminar
      </button>
      <button type="button" className="btn ghost sm" onClick={() => setConfirm(false)}>
        Cancelar
      </button>
    </div>
  );
}

/** «Dar de alta» en un clic con los datos leídos de la factura. */
export function QuickCreateButton({ invoiceId, disabled, label = "Dar de alta" }: { invoiceId: string; disabled?: boolean; label?: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const router = useRouter();
  if (msg?.ok) return <span className="msg ok">{msg.message}</span>;
  return (
    <>
      <button
        type="button"
        className="btn sm"
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            const r = await quickCreateCompanyAction(invoiceId);
            setMsg(r);
            router.refresh();
          })
        }
      >
        {pending ? "Dando de alta…" : label}
      </button>
      {msg && !msg.ok && <span className="msg err">{msg.message}</span>}
    </>
  );
}

export function CreateAllArticlesButton({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  return (
    <>
      <button
        type="button"
        className="btn sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await createAllPendingArticlesAction();
            setMsg(r.message);
            router.refresh();
          })
        }
      >
        {pending ? "Dando de alta…" : `Dar de alta los ${count}`}
      </button>
      {msg && <span className="msg ok">{msg}</span>}
    </>
  );
}
