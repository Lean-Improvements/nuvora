import { normalizeText } from "./article";
import { isValidIban, normalizeIban } from "./iban";
import { isValidSpanishTaxId, normalizeTaxId } from "./taxId";
import { CATEGORIES } from "./types";

/** Datos de contacto de un comercio tal como aparecen en un ticket o factura. */
export interface PartyDetails {
  address: string | null;
  postalCode: string | null;
  city: string | null;
  email: string | null;
  phone: string | null;
  iban: string | null;
}

export const EMPTY_DETAILS: PartyDetails = { address: null, postalCode: null, city: null, email: null, phone: null, iban: null };

/**
 * Clave con la que se reconoce un comercio: su NIF/CIF si es válido y, si el ticket no lo trae,
 * su nombre normalizado («SUPERAHORRO Delicias» → «n:superahorro delicias»).
 */
export function merchantKey(name: string | null | undefined, taxId: string | null | undefined): string | null {
  const t = taxId ? normalizeTaxId(taxId) : "";
  if (t && isValidSpanishTaxId(t)) return t;
  const n = name ? normalizeText(name) : "";
  return n ? `n:${n}` : t || null;
}

/** Datos editables de un comercio. */
export interface CompanyInput extends PartyDetails {
  name: string | null;
  taxId: string | null;
  defaultCategory: string | null;
  notes: string | null;
}

export type CompanyField = keyof CompanyInput;

export interface CompanyValidation {
  /** Datos normalizados (NIF e IBAN sin espacios, email en minúsculas…) y su clave. */
  data: CompanyInput & { name: string; key: string };
  errors: Partial<Record<CompanyField, string>>;
}

const clean = (v: string | null | undefined) => {
  const s = v?.trim().replace(/\s+/g, " ");
  return s ? s : null;
};

/** Normaliza y valida un comercio. Sin errores, `data` se puede guardar tal cual. */
export function validateCompany(input: Partial<CompanyInput>): CompanyValidation {
  const errors: CompanyValidation["errors"] = {};
  const name = clean(input.name);
  const taxIdRaw = clean(input.taxId);
  const taxId = taxIdRaw ? normalizeTaxId(taxIdRaw) : null;
  const email = clean(input.email)?.toLowerCase() ?? null;
  const ibanRaw = clean(input.iban);
  const iban = ibanRaw ? normalizeIban(ibanRaw) : null;
  const postalCode = clean(input.postalCode)?.replace(/\s/g, "") ?? null;
  const phone = clean(input.phone);
  const category = clean(input.defaultCategory);

  if (!name) errors.name = "Escribe el nombre del comercio.";
  // En tickets el NIF es opcional, pero si se escribe tiene que ser válido.
  if (taxId && !isValidSpanishTaxId(taxId)) errors.taxId = `«${taxIdRaw}» no es un NIF/CIF válido.`;
  if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) errors.email = "Email no válido.";
  if (iban && !isValidIban(iban)) errors.iban = "IBAN no válido: revisa los dígitos de control.";
  if (postalCode && !/^\d{5}$/.test(postalCode)) errors.postalCode = "El código postal tiene 5 cifras.";
  if (phone && !/^\+?[\d\s().-]{9,20}$/.test(phone)) errors.phone = "Teléfono no válido.";
  if (category && !(CATEGORIES as readonly string[]).includes(category)) errors.defaultCategory = "Categoría desconocida.";

  return {
    errors,
    data: {
      name: name ?? "",
      taxId,
      key: merchantKey(name, taxId && isValidSpanishTaxId(taxId) ? taxId : null) ?? "",
      address: clean(input.address),
      postalCode,
      city: clean(input.city),
      email,
      phone,
      iban,
      defaultCategory: category,
      notes: clean(input.notes),
    },
  };
}

export function parseDetails(json: string | null | undefined): PartyDetails {
  if (!json) return { ...EMPTY_DETAILS };
  try {
    return { ...EMPTY_DETAILS, ...(JSON.parse(json) as Partial<PartyDetails>) };
  } catch {
    return { ...EMPTY_DETAILS };
  }
}

/** Rellena solo los campos vacíos de `current` con los de `incoming`. Devuelve qué campos cambiaron. */
export function fillEmpty<T extends Record<string, unknown>>(current: T, incoming: Partial<T>): Partial<T> {
  const changes: Partial<T> = {};
  for (const [k, v] of Object.entries(incoming) as [keyof T, T[keyof T]][]) {
    if (v !== null && v !== undefined && v !== "" && (current[k] === null || current[k] === undefined || current[k] === "")) {
      changes[k] = v;
    }
  }
  return changes;
}
