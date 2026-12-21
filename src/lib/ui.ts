/** Utilidades de presentación compartidas por las páginas. */

export const CATEGORY_COLORS: Record<string, string> = {
  Supermercado: "#0B8574",
  Restaurantes: "#E07A5F",
  Transporte: "#5B8DEF",
  Hogar: "#D9A21B",
  "Telefonía e internet": "#3AA3C2",
  Salud: "#C8443A",
  Suscripciones: "#8E6BD1",
  Ocio: "#E05FA0",
  Ropa: "#B5838D",
  Seguros: "#4C6A92",
  Educación: "#6A994E",
  Tecnología: "#2F7F9E",
  Donativos: "#C77D2E",
  Otros: "#7A8C88",
};

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Otros;
}

const LEGAL_FORMS = /^(s\.?l\.?(p\.?)?|s\.?a\.?|s\.?l\.?u\.?|s\.?coop\.?|del?|la|los|las|el|y)$/i;

/** Iniciales del comercio sin la forma jurídica: «Taberna El Cierzo» → «TC». */
export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const words = name.split(/\s+/).filter((w) => w && !LEGAL_FORMS.test(w));
  return (words.slice(0, 2).map((w) => w[0]).join("") || name[0]).toUpperCase();
}

/** «2026-12» → «diciembre de 2026». */
export function monthName(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
}
