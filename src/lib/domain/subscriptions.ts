import { normalizeText } from "./article";

/**
 * Detecta cargos que se repiten (suscripciones y recibos): mismo comercio cada mes, trimestre
 * o año. Avisa si el importe ha subido, si un cargo dejó de llegar y si pagas dos servicios
 * del mismo tipo (dos plataformas de vídeo, por ejemplo). Función pura.
 */

/** Categorías en las que un cargo repetido es una suscripción o un recibo (no la compra del súper). */
export const RECURRING_CATEGORIES = ["Suscripciones", "Telefonía e internet", "Hogar", "Seguros", "Educación"];

export interface RecurringCharge {
  invoiceId: string;
  merchantKey: string;
  merchantName: string;
  merchantId: string | null;
  date: Date;
  amount: number; // céntimos
  category: string;
  /** Texto de las líneas, para saber de qué tipo es (vídeo, música…). */
  text: string;
}

export type Frequency = "mensual" | "bimestral" | "trimestral" | "anual";

export const FREQUENCY_DAYS: Record<Frequency, number> = { mensual: 30.4, bimestral: 61, trimestral: 91.3, anual: 365 };
const PER_YEAR: Record<Frequency, number> = { mensual: 12, bimestral: 6, trimestral: 4, anual: 1 };

/** Servicios que suelen solaparse: si pagas dos del mismo grupo, quizá sobra uno. */
export const OVERLAP_GROUPS: { key: string; label: string; re: RegExp }[] = [
  { key: "video", label: "plataformas de vídeo", re: /streamflix|cinemax|netflix|hbo|disney|prime video|filmin|skyshowtime|movistar plus/ },
  { key: "musica", label: "servicios de música", re: /sonicmusic|spotify|apple music|tidal|deezer|youtube music|amazon music/ },
  { key: "gimnasio", label: "gimnasios", re: /gym|gimnasio|fitness/ },
];

export interface Subscription {
  merchantKey: string;
  merchantName: string;
  merchantId: string | null;
  category: string;
  frequency: Frequency;
  charges: { invoiceId: string; date: Date; amount: number }[];
  lastAmount: number;
  firstAmount: number;
  /** Variación del último importe frente al primero (0,077 = +7,7 %). */
  change: number;
  /** El importe cambia de un cargo a otro (luz, agua): se usa la media. */
  variable: boolean;
  averageAmount: number;
  /** Coste previsto al año con el importe actual (o la media si es variable). */
  yearlyCost: number;
  lastDate: Date;
  nextDate: Date;
  /** Ya debería haber llegado el siguiente cargo y no ha llegado: ¿la cancelaste? */
  overdue: boolean;
  group: string | null;
}

function frequencyOf(days: number): Frequency | null {
  if (days >= 24 && days <= 38) return "mensual";
  if (days >= 54 && days <= 68) return "bimestral";
  if (days >= 80 && days <= 100) return "trimestral";
  if (days >= 330 && days <= 400) return "anual";
  return null;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function detectSubscriptions(charges: RecurringCharge[], now = new Date()): Subscription[] {
  const byMerchant = new Map<string, RecurringCharge[]>();
  for (const c of charges) {
    if (!RECURRING_CATEGORIES.includes(c.category)) continue;
    byMerchant.set(c.merchantKey, [...(byMerchant.get(c.merchantKey) ?? []), c]);
  }

  const out: Subscription[] = [];
  for (const [key, list] of byMerchant) {
    const cs = [...list].sort((a, b) => a.date.getTime() - b.date.getTime());
    if (cs.length < 2) continue;
    const gaps = cs.slice(1).map((c, i) => (c.date.getTime() - cs[i].date.getTime()) / 86400000);
    const frequency = frequencyOf(median(gaps));
    if (!frequency) continue;

    const amounts = cs.map((c) => c.amount);
    const avg = Math.round(amounts.reduce((s, a) => s + a, 0) / amounts.length);
    const sd = Math.sqrt(amounts.reduce((s, a) => s + (a - avg) ** 2, 0) / amounts.length);
    const variable = avg > 0 && sd / avg > 0.1;
    const last = cs[cs.length - 1];
    const first = cs[0];
    const nextDate = new Date(last.date.getTime() + FREQUENCY_DAYS[frequency] * 86400000);
    const text = normalizeText(`${last.merchantName} ${last.text}`);

    out.push({
      merchantKey: key,
      merchantName: last.merchantName,
      merchantId: cs.findLast((c) => c.merchantId)?.merchantId ?? null,
      category: last.category,
      frequency,
      charges: cs.map((c) => ({ invoiceId: c.invoiceId, date: c.date, amount: c.amount })),
      lastAmount: last.amount,
      firstAmount: first.amount,
      change: first.amount > 0 ? (last.amount - first.amount) / first.amount : 0,
      variable,
      averageAmount: avg,
      yearlyCost: Math.round((variable ? avg : last.amount) * PER_YEAR[frequency]),
      lastDate: last.date,
      nextDate,
      overdue: now.getTime() > nextDate.getTime() + FREQUENCY_DAYS[frequency] * 0.5 * 86400000,
      group: OVERLAP_GROUPS.find((g) => g.re.test(text))?.key ?? null,
    });
  }
  return out.sort((a, b) => b.yearlyCost - a.yearlyCost);
}

/** Grupos con dos o más suscripciones activas del mismo tipo. */
export function overlappingSubscriptions(subs: Subscription[]): { group: (typeof OVERLAP_GROUPS)[number]; subs: Subscription[] }[] {
  return OVERLAP_GROUPS.map((group) => ({ group, subs: subs.filter((s) => s.group === group.key && !s.overdue) })).filter((g) => g.subs.length > 1);
}
