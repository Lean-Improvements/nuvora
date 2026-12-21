"use client";

import { useActionState } from "react";
import { saveInvoiceAction, type ActionState } from "@/app/actions";
import { CATEGORIES, DOC_TYPE_LABELS, DOC_TYPES, PAYMENT_METHODS } from "@/lib/domain/types";
import { centsToInput, dateToInput, rateToInput } from "@/lib/format";

interface Values {
  docType: string;
  supplierName: string | null;
  supplierTaxId: string | null;
  invoiceNumber: string | null;
  issueDate: Date | null;
  baseAmount: number | null;
  vatRate: number | null;
  vatAmount: number | null;
  totalAmount: number | null;
  category: string;
  paymentMethod: string | null;
}

const initial: ActionState = { ok: true, message: "" };

/** Datos leídos del ticket o factura, editables. Guardar cuenta como revisión. */
export function InvoiceForm({ id, values, issueFields }: { id: string; values: Values; issueFields: string[] }) {
  const [state, action, pending] = useActionState(saveInvoiceAction.bind(null, id), initial);
  // Tras un error se muestran los valores enviados; si no, los guardados.
  const sv = state.values;
  const v = (k: string, saved: string) => (sv ? (sv[k] ?? "") : saved);
  const cls = (field: string, extra = "") => [extra, issueFields.includes(field) ? "has-issue" : ""].filter(Boolean).join(" ");
  const payments = values.paymentMethod && !(PAYMENT_METHODS as readonly string[]).includes(values.paymentMethod) ? [values.paymentMethod, ...PAYMENT_METHODS] : PAYMENT_METHODS;

  return (
    <form key={sv ? JSON.stringify(sv) : "saved"} action={action} className="form">
      <fieldset disabled={pending} style={{ display: "contents" }}>
        <div className="form-group">Dónde y cuándo</div>
        <div className="field">
          <label htmlFor="supplierName">Comercio</label>
          <input id="supplierName" name="supplierName" defaultValue={v("supplierName", values.supplierName ?? "")} className={cls("supplierName")} />
        </div>
        <div className="field">
          <label htmlFor="supplierTaxId">NIF/CIF (opcional)</label>
          <input id="supplierTaxId" name="supplierTaxId" defaultValue={v("supplierTaxId", values.supplierTaxId ?? "")} className={cls("supplierTaxId", "mono")} />
        </div>
        <div className="field">
          <label htmlFor="issueDate">Fecha</label>
          <input id="issueDate" name="issueDate" type="date" defaultValue={v("issueDate", dateToInput(values.issueDate))} className={cls("issueDate")} />
        </div>
        <div className="field">
          <label htmlFor="invoiceNumber">Nº de ticket o factura</label>
          <input id="invoiceNumber" name="invoiceNumber" defaultValue={v("invoiceNumber", values.invoiceNumber ?? "")} className="mono" />
        </div>
        <div className="field">
          <label htmlFor="docType">Documento</label>
          <select id="docType" name="docType" defaultValue={v("docType", values.docType)}>
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {DOC_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="category">Categoría</label>
          <select id="category" name="category" defaultValue={v("category", values.category)}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="form-group">Importe</div>
        <div className="field total">
          <label htmlFor="totalAmount">Total pagado (€)</label>
          <input id="totalAmount" name="totalAmount" inputMode="decimal" defaultValue={v("totalAmount", centsToInput(values.totalAmount))} className={cls("totalAmount", "num-input")} />
        </div>
        <div className="field">
          <label htmlFor="paymentMethod">Forma de pago</label>
          <select id="paymentMethod" name="paymentMethod" defaultValue={v("paymentMethod", values.paymentMethod ?? "")}>
            <option value="">Sin indicar</option>
            {payments.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <details className="field full vat-details" open={values.baseAmount != null || issueFields.includes("vatAmount")}>
          <summary>Desglose de IVA (si el documento lo trae)</summary>
          <div className="form">
            <div className="field">
              <label htmlFor="baseAmount">Base (€)</label>
              <input id="baseAmount" name="baseAmount" inputMode="decimal" defaultValue={v("baseAmount", centsToInput(values.baseAmount))} className={cls("baseAmount", "num-input")} />
            </div>
            <div className="field">
              <label htmlFor="vatRate">IVA (%)</label>
              <input id="vatRate" name="vatRate" inputMode="decimal" defaultValue={v("vatRate", rateToInput(values.vatRate))} className={cls("vatRate", "num-input")} />
            </div>
            <div className="field">
              <label htmlFor="vatAmount">Cuota de IVA (€)</label>
              <input id="vatAmount" name="vatAmount" inputMode="decimal" defaultValue={v("vatAmount", centsToInput(values.vatAmount))} className={cls("vatAmount", "num-input")} />
            </div>
          </div>
        </details>
        <div className="form-actions">
          <button className="btn ghost" type="submit">
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
          {state.message && <span className={`msg ${state.ok ? "ok" : "err"}`}>{state.message}</span>}
        </div>
      </fieldset>
    </form>
  );
}
