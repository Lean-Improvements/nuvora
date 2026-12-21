/**
 * Reclamaciones: Nuvora prepara el escrito con los datos del ticket para que solo tengas que
 * enviarlo. Función pura: recibe los datos y devuelve asunto y texto.
 */
import { formatCents } from "./validation";

export const CLAIM_KINDS = ["COBRO_DE_MAS", "IVA", "BAJA", "COBRO_TRAS_BAJA", "GARANTIA"] as const;
export type ClaimKind = (typeof CLAIM_KINDS)[number];

export const CLAIM_KIND_LABELS: Record<ClaimKind, string> = {
  COBRO_DE_MAS: "Cobro de más",
  IVA: "IVA mal calculado",
  BAJA: "Baja de suscripción",
  COBRO_TRAS_BAJA: "Cobro tras la baja",
  GARANTIA: "Garantía",
};

export const CLAIM_STATUSES = ["BORRADOR", "ENVIADA", "GANADA", "PERDIDA"] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];
export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  BORRADOR: "Por enviar",
  ENVIADA: "Enviada",
  GANADA: "Ganada",
  PERDIDA: "Sin éxito",
};

/** Días tras los que una reclamación enviada sin respuesta merece un recordatorio. */
export const CLAIM_FOLLOW_UP_DAYS = 15;

export interface ClaimInput {
  kind: ClaimKind;
  merchantName: string;
  merchantTaxId?: string | null;
  merchantAddress?: string | null;
  holderName: string;
  holderAddress: string;
  today: Date;
  documentNumber?: string | null;
  documentDate?: Date | null;
  /** Lo que te cobraron y lo que debías pagar (cobro de más, IVA). */
  charged?: number | null;
  correct?: number | null;
  vatRate?: number | null;
  /** Producto (garantía). */
  productName?: string | null;
  /** Baja de una suscripción. */
  cancelledAt?: Date | null;
  chargesAfter?: { date: Date; amount: number }[];
}

export interface ClaimDraft {
  subject: string;
  body: string;
  /** Lo que se reclama, en céntimos (null si no se pide dinero). */
  amount: number | null;
}

const longDate = (d: Date) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);

export function claimDraft(i: ClaimInput): ClaimDraft {
  const doc = [i.documentNumber ? `n.º ${i.documentNumber}` : null, i.documentDate ? `del ${longDate(i.documentDate)}` : null].filter(Boolean).join(" ");
  const header = [i.merchantName, i.merchantTaxId ? `NIF ${i.merchantTaxId}` : null, i.merchantAddress].filter(Boolean).join("\n");
  const sign = `Un saludo,\n\n${i.holderName}\n${i.holderAddress}`;
  const deadline =
    "Si en 15 días no recibo respuesta, presentaré una hoja de reclamaciones o acudiré a los servicios de consumo de mi comunidad autónoma.";
  const diff = i.charged != null && i.correct != null ? i.charged - i.correct : null;

  let subject: string;
  let body: string;
  let amount: number | null = null;

  switch (i.kind) {
    case "COBRO_DE_MAS":
      amount = diff;
      subject = `Reclamación por cobro indebido · ticket ${doc}`.trim();
      body = [
        `El ${i.documentDate ? longDate(i.documentDate) : "día indicado"} hice una compra en su establecimiento (ticket ${i.documentNumber ?? "adjunto"}). Los productos del ticket suman ${formatCents(i.correct ?? 0)}, pero se me cobraron ${formatCents(i.charged ?? 0)}: ${formatCents(diff ?? 0)} de más.`,
        `Les pido que me devuelvan esos ${formatCents(diff ?? 0)} por el mismo medio de pago que usé. Adjunto una copia del ticket.`,
        deadline,
      ].join("\n\n");
      break;
    case "IVA":
      amount = diff;
      subject = `Solicitud de factura rectificativa · factura ${doc}`.trim();
      body = [
        `En la factura ${doc} la cuota de IVA no corresponde al ${(i.vatRate ?? 0) / 100} % de la base imponible: el total correcto es ${formatCents(i.correct ?? 0)} y se me han cobrado ${formatCents(i.charged ?? 0)}.`,
        `Les pido una factura rectificativa y la devolución de los ${formatCents(diff ?? 0)} cobrados de más.`,
        deadline,
      ].join("\n\n");
      break;
    case "BAJA":
      subject = `Solicitud de baja del servicio`;
      body = [
        `Como titular del servicio, les comunico que quiero darme de baja con efecto inmediato y que no se me realicen más cargos a partir de hoy, ${longDate(i.today)}.`,
        `Les ruego que me confirmen la baja por escrito, con la fecha en que se hace efectiva.`,
      ].join("\n\n");
      break;
    case "COBRO_TRAS_BAJA": {
      const after = i.chargesAfter ?? [];
      amount = after.reduce((s, c) => s + c.amount, 0);
      subject = `Reclamación por cargos posteriores a la baja`;
      body = [
        `El ${i.cancelledAt ? longDate(i.cancelledAt) : "día indicado"} solicité la baja del servicio. Sin embargo, después se me han cobrado ${after.map((c) => `${formatCents(c.amount)} el ${longDate(c.date)}`).join(", ")}.`,
        `Les pido la devolución de ${formatCents(amount)} y la confirmación por escrito de que la baja es efectiva.`,
        deadline,
      ].join("\n\n");
      break;
    }
    case "GARANTIA":
      subject = `Reparación en garantía · ${i.productName ?? "producto"}`;
      body = [
        `El ${i.documentDate ? longDate(i.documentDate) : "día indicado"} compré en su establecimiento ${i.productName ?? "el producto"} (ticket ${i.documentNumber ?? "adjunto"}).`,
        `El producto presenta el siguiente fallo: [describe aquí el fallo y desde cuándo ocurre].`,
        `Como está dentro del plazo de garantía legal de tres años (texto refundido de la Ley General para la Defensa de los Consumidores y Usuarios, Real Decreto Legislativo 1/2007), les pido su reparación o sustitución sin coste. Adjunto el ticket de compra.`,
      ].join("\n\n");
      break;
  }

  return { subject, body: `${header}\n\n${longDate(i.today)}\n\nAsunto: ${subject}\n\nBuenos días:\n\n${body}\n\n${sign}`, amount };
}
