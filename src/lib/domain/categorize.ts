import type { Category } from "./types";

/** Palabra completa aunque lleve tildes (\b de JavaScript trata «ó» como separador). */
const w = (s: string) => `(?<![\\p{L}\\d])(?:${s})(?![\\p{L}\\d])`;
const re = (...parts: string[]) => new RegExp(parts.join("|"), "iu");

/**
 * Reglas por palabra clave para gastos personales. La primera que coincide gana.
 * El orden importa: «gasolinera» antes que «gas» (hogar), «seguro» antes que «salud»…
 */
const RULES: [Category, RegExp][] = [
  ["Donativos", re("fundaci[oó]n", w("ong"), "donativo", "donaci[oó]n", "cuota de socio", "solidari")],
  ["Tecnología", re("electro", "inform[aá]tica", "tecnolog", "auriculares", "port[aá]til", "smartphone", "tablet", "televisor", "smartwatch", "consola", "aspiradora", "cafetera", "electrodom[eé]stico")],
  ["Suscripciones", re("streamflix", "cinemax", "sonicmusic", "suscripci[oó]n", "netflix", "spotify", "plataforma", w("gym"), "gymfit", "gimnasio", "fitness")],
  ["Telefonía e internet", re("m[oó]vil", "telef[oó]n", "fibra", "internet", "tarifa de datos", "movilnet", "telecom")],
  ["Seguros", re("seguro", "p[oó]liza", "aseguradora")],
  ["Transporte", re("gasolin", "gas[oó]leo", "di[eé]sel", "combustible", "parking", "aparcamiento", w("taxi"), "autob[uú]s", "tranv[ií]a", "renfe", "peaje", w("metro"), "bicicleta p[uú]blica", "repostaje", "estaci[oó]n de servicio")],
  ["Hogar", re(w("luz"), "electricidad", "energ[ií]a", w("gas natural"), w("aguas?"), "saneamiento", "alquiler", "comunidad de propietarios", "kwh", "calefacci[oó]n", "ferreter", "bricolaje", "menaje")],
  ["Salud", re("farmacia", "parafarmacia", "dentist", "dental", "[oó]ptica", "m[eé]dic", "fisioterap", "ibuprofeno", "paracetamol", "cl[ií]nica")],
  ["Restaurantes", re("restaurante", "cafeter[ií]a", w("bar"), "men[uú] del d[ií]a", "tapas", "pizzer", "burger", "asador", "taberna", "comida para llevar")],
  ["Supermercado", re("supermercado", w("s[uú]per"), "superahorro", "hipermercado", "mercado", "market", "alimentaci[oó]n", "frutas", "verduras", "carnicer", "pescader", "panader")],
  ["Ropa", re("ropa", "moda", "zapat", "camiseta", "pantal[oó]n", "textil", "calzado")],
  ["Educación", re("colegio", "academia", "librer[ií]a", "libro", "curso", "matr[ií]cula", "escuela", "material escolar")],
  ["Ocio", re(w("cines?"), "teatro", "concierto", "museo", "entradas", "videojuego", "juguete", "parque de atracciones")],
];

function match(text: string): Category | null {
  for (const [category, r] of RULES) if (r.test(text)) return category;
  return null;
}

/**
 * Clasifica primero por el nombre del comercio y, si no basta, por los productos. Así el
 * «café con leche» de una cafetería no la convierte en supermercado por la palabra «leche».
 */
export function categorize(supplierName: string | null, lineDescriptions: string[] = []): Category {
  return match(supplierName ?? "") ?? match(lineDescriptions.join(" ")) ?? "Otros";
}
