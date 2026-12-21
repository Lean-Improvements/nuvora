/**
 * Renta: junta durante el año los gastos que pueden desgravar, para tenerlos a mano en la
 * declaración. Las deducciones dependen de tu comunidad autónoma y cambian cada año: Nuvora
 * los agrupa y te dice qué revisar, no calcula la deducción. Función pura.
 */

export interface TaxExpense {
  id: string;
  date: Date;
  merchantName: string;
  category: string;
  text: string;
  amount: number;
}

export interface TaxRule {
  key: string;
  label: string;
  /** Estatal o depende de la comunidad autónoma. */
  scope: "estatal" | "autonómica";
  description: string;
  test: (e: TaxExpense) => boolean;
}

export const TAX_RULES: TaxRule[] = [
  {
    key: "donativos",
    label: "Donativos a ONG y fundaciones",
    scope: "estatal",
    description: "Desgravan en la parte estatal de la renta. La entidad debe enviar el certificado a Hacienda: comprueba que aparece en tus datos fiscales.",
    test: (e) => e.category === "Donativos" || /donativo|donaci[oó]n|cuota de socio/i.test(e.text),
  },
  {
    key: "educacion",
    label: "Material escolar, libros de texto e idiomas",
    scope: "autonómica",
    description: "Varias comunidades tienen deducciones por gastos de educación de los hijos. Revisa los requisitos de la tuya.",
    test: (e) => e.category === "Educación",
  },
  {
    key: "deporte",
    label: "Gimnasio y deporte",
    scope: "autonómica",
    description: "Algunas comunidades deducen las cuotas de gimnasios, clubes o actividades deportivas.",
    test: (e) => /gimnasio|gym|fitness|club deportivo|polideportivo/i.test(`${e.merchantName} ${e.text}`),
  },
  {
    key: "guarderia",
    label: "Guardería y escuela infantil",
    scope: "autonómica",
    description: "Hay deducciones estatales y autonómicas por gastos de guardería de hijos menores de 3 años.",
    test: (e) => /guarder[ií]a|escuela infantil/i.test(`${e.merchantName} ${e.text}`),
  },
  {
    key: "alquiler",
    label: "Alquiler de tu vivienda",
    scope: "autonómica",
    description: "Según tu comunidad, tu edad, tus ingresos y la fecha del contrato, el alquiler puede desgravar.",
    test: (e) => /alquiler de vivienda|renta mensual vivienda|mensualidad alquiler/i.test(e.text),
  },
];

export interface TaxGroup {
  rule: TaxRule;
  items: TaxExpense[];
  total: number;
}

export function taxSummary(expenses: TaxExpense[], year: number): { year: number; groups: TaxGroup[]; total: number } {
  const inYear = expenses.filter((e) => e.date.getUTCFullYear() === year);
  const groups = TAX_RULES.map((rule) => {
    const items = inYear.filter(rule.test).sort((a, b) => a.date.getTime() - b.date.getTime());
    return { rule, items, total: items.reduce((s, e) => s + e.amount, 0) };
  });
  return { year, groups, total: groups.reduce((s, g) => s + g.total, 0) };
}
