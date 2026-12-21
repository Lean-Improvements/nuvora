/** Unidades habituales en tickets y facturas. */
export const UNITS = ["ud", "kg", "g", "l", "kWh", "m³", "pack", "caja", "mes", "servicio"] as const;

/** Texto comparable: sin tildes, minúsculas y espacios simples. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Nombre del producto a partir de la línea, sin la cantidad que el ticket añade al texto.
 * «Leche entera 1 L (6)» → «Leche entera 1 L»; «Aceite de oliva (2 ud)» → «Aceite de oliva».
 */
export function articleNameFromLine(description: string): string {
  const name = description.replace(/\s*\([\d.,]+\s*[^)\d]*\)\s*$/, "").trim();
  return name || description.trim();
}

/**
 * Clave con la que se reconoce un producto: comercio + referencia, o comercio + nombre si el
 * ticket no trae referencia. Así «Leche entera 1 L (6)» y «Leche entera 1 L (4)» del mismo
 * súper son el mismo producto. `merchant` es la clave del comercio (ver merchantKey).
 */
export function articleMatchKey(merchant: string | null, code: string | null, description: string): string {
  const c = code?.trim();
  return c ? `${merchant ?? ""}|ref:${c.toUpperCase().replace(/\s+/g, "")}` : `${merchant ?? ""}|txt:${normalizeText(articleNameFromLine(description))}`;
}

/** Clave para comparar un producto entre comercios distintos: nombre normalizado + unidad. */
export function productKey(name: string, unit: string): string {
  return `${normalizeText(articleNameFromLine(name))}|${unit}`;
}

export interface ArticleInput {
  code: string | null;
  name: string | null;
  unit: string | null;
  /** Céntimos, IVA incluido. */
  unitPrice: number | null;
  category: string | null;
  /** Clave del comercio donde lo compras (ver merchantKey). */
  merchantKey: string | null;
  notes: string | null;
}

export type ArticleField = keyof ArticleInput;

export function validateArticle(input: Partial<ArticleInput>): {
  data: ArticleInput & { name: string; unit: string };
  errors: Partial<Record<ArticleField, string>>;
} {
  const clean = (v: string | null | undefined) => v?.trim().replace(/\s+/g, " ") || null;
  const errors: Partial<Record<ArticleField, string>> = {};
  const name = clean(input.name);
  const unit = clean(input.unit) ?? "ud";
  if (!name) errors.name = "Escribe el nombre del producto.";
  if (input.unitPrice != null && (!Number.isInteger(input.unitPrice) || input.unitPrice < 0)) errors.unitPrice = "El precio no puede ser negativo.";
  return {
    errors,
    data: {
      code: clean(input.code)?.toUpperCase() ?? null,
      name: name ?? "",
      unit,
      unitPrice: input.unitPrice ?? null,
      category: clean(input.category),
      merchantKey: clean(input.merchantKey),
      notes: clean(input.notes),
    },
  };
}
