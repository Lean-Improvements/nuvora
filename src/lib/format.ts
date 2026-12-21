import { formatCents } from "./domain/validation";

export { formatCents };

const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

export function formatDate(d: Date | null | undefined): string {
  return d ? dateFmt.format(d) : "—";
}

export function formatMoney(cents: number | null | undefined): string {
  return cents === null || cents === undefined ? "—" : formatCents(cents);
}

export function formatRate(bp: number | null | undefined): string {
  return bp === null || bp === undefined ? "—" : `${(bp / 100).toLocaleString("es-ES")} %`;
}

/** Valores para los campos del formulario de edición. */
export function centsToInput(cents: number | null): string {
  return cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",");
}

export function rateToInput(bp: number | null): string {
  return bp === null ? "" : String(bp / 100).replace(".", ",");
}

export function dateToInput(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : "";
}
