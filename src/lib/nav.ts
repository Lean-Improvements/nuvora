/**
 * Mapa de la app: cinco secciones con sus pestañas. Lo usan la barra superior, las pestañas
 * de cada sección, la barra inferior del móvil, el buscador y el mapa de Inicio, así todo
 * está siempre en el mismo sitio.
 */

export type SectionIcon = "home" | "receipt" | "target" | "piggy" | "folder";

export interface NavTab {
  href: string;
  label: string;
  /** Qué encuentras aquí, para el mapa de Inicio y el buscador. */
  hint: string;
  /** Palabras con las que se busca esta página. */
  keywords: string;
}

export interface NavSection {
  key: string;
  label: string;
  href: string;
  icon: SectionIcon;
  /** Una frase: para qué sirve la sección. */
  purpose: string;
  tabs: NavTab[];
}

export const SECTIONS: NavSection[] = [
  { key: "inicio", label: "Inicio", href: "/", icon: "home", purpose: "Tu mes de un vistazo y lo que toca hacer hoy.", tabs: [] },
  {
    key: "dinero",
    label: "Dinero",
    href: "/gastos",
    icon: "receipt",
    purpose: "Lo que entra y lo que sale, con tarjeta, en efectivo o desde cualquier banco.",
    tabs: [
      { href: "/gastos", label: "Gastos", hint: "Todos tus tickets y facturas, con filtros", keywords: "tickets facturas gastos movimientos listado buscar filtrar exportar csv revisar duplicados" },
      { href: "/ingresos", label: "Ingresos", hint: "Nómina, pagas extra y lo que te queda hasta el próximo cobro", keywords: "ingresos nomina sueldo salario cobrar paga extra alquiler devolucion venta me queda ahorro tasa" },
      { href: "/cuentas", label: "Cuentas", hint: "Tarjetas, bancos y efectivo en un sitio", keywords: "tarjeta banco cuenta efectivo credito debito" },
      { href: "/comercios", label: "Comercios", hint: "Dónde gastas y cuánto en cada sitio", keywords: "tiendas comercios supermercado empresas alta" },
    ],
  },
  {
    key: "planificar",
    label: "Planificar",
    href: "/presupuesto",
    icon: "target",
    purpose: "Decide cuánto gastar, qué pagas cada mes y para qué ahorras.",
    tabs: [
      { href: "/presupuesto", label: "Presupuesto", hint: "Límite mensual por categoría", keywords: "presupuesto limite categorias mes" },
      { href: "/suscripciones", label: "Suscripciones", hint: "Recibos y plataformas que se repiten", keywords: "suscripciones recibos plataformas baja cancelar gimnasio luz movil" },
      { href: "/metas", label: "Metas", hint: "Ahorra para un viaje, un colchón…", keywords: "metas objetivos ahorrar viaje hucha colchon" },
      { href: "/compartidos", label: "Compartidos", hint: "Gastos con tu pareja o tu piso", keywords: "compartidos pareja piso deben saldo bizum dividir" },
    ],
  },
  {
    key: "ahorrar",
    label: "Ahorrar",
    href: "/ahorro",
    icon: "piggy",
    purpose: "Lo que ya has ahorrado y dónde puedes ahorrar más.",
    tabs: [
      { href: "/ahorro", label: "Tu ahorro", hint: "Ahorro conseguido y consejos", keywords: "ahorro asesor consejos conseguido ahorrado" },
      { href: "/reclamaciones", label: "Reclamaciones", hint: "Recupera cobros de más en un clic", keywords: "reclamar reclamacion cobro de mas devolucion carta hoja de reclamaciones" },
      { href: "/amigos", label: "Amigos", hint: "Precios más baratos que han encontrado tus amigos, sin ver sus tickets", keywords: "amigos red compartir precios baratos ofertas invitar codigo" },
      { href: "/precios", label: "Precios", hint: "Dónde sale más barato, tu inflación y lista de la compra", keywords: "precios comparar barato inflacion ipc reduflacion lista de la compra supermercado" },
      { href: "/productos", label: "Productos", hint: "Lo que compras y su historial de precios", keywords: "productos articulos historial precio" },
    ],
  },
  {
    key: "papeles",
    label: "Papeles",
    href: "/garantias",
    icon: "folder",
    purpose: "Garantías, devoluciones y la renta, sin buscar tickets en un cajón.",
    tabs: [
      { href: "/garantias", label: "Garantías", hint: "Plazos de devolución y garantía", keywords: "garantia devolucion devolver plazo electronica reparar" },
      { href: "/renta", label: "Renta", hint: "Gastos que pueden desgravar", keywords: "renta hacienda declaracion desgravar deducciones donativos" },
      { href: "/ajustes", label: "Privacidad", hint: "Tus datos: exportar o borrar", keywords: "ajustes privacidad datos exportar borrar personas" },
    ],
  },
];

/** Sección a la que pertenece una ruta (la pestaña más específica gana). */
export function sectionFor(path: string): { section: NavSection; tab: NavTab | null } | null {
  if (path === "/") return { section: SECTIONS[0], tab: null };
  let best: { section: NavSection; tab: NavTab; len: number } | null = null;
  for (const section of SECTIONS)
    for (const tab of section.tabs)
      if ((path === tab.href || path.startsWith(`${tab.href}/`)) && (!best || tab.href.length > best.len)) best = { section, tab, len: tab.href.length };
  return best ? { section: best.section, tab: best.tab } : null;
}

/** Páginas para el buscador. */
export const SEARCH_PAGES = SECTIONS.flatMap((s) =>
  s.tabs.length === 0
    ? [{ href: s.href, label: s.label, section: "Nuvora", hint: s.purpose, keywords: "inicio resumen hoy" }]
    : s.tabs.map((t) => ({ href: t.href, label: t.label, section: s.label, hint: t.hint, keywords: t.keywords })),
).concat([{ href: "/subir", label: "Subir tickets", section: "Gastos", hint: "Foto o PDF de un ticket o factura", keywords: "subir foto escanear ticket factura pdf" }]);
