/**
 * Gastos compartidos: quién pagó, cuánto le toca a cada uno, el saldo de cada persona y las
 * transferencias mínimas para quedar en paz. Función pura.
 */

export interface SharedExpense {
  id: string;
  total: number; // céntimos
  paidBy: string; // id de persona
  shares: { personId: string; amount: number }[];
}

/** Reparte a partes iguales; los céntimos que sobran van a los primeros. */
export function splitEqually(total: number, personIds: string[]): { personId: string; amount: number }[] {
  if (personIds.length === 0) return [];
  const base = Math.floor(total / personIds.length);
  const rest = total - base * personIds.length;
  return personIds.map((personId, i) => ({ personId, amount: base + (i < rest ? 1 : 0) }));
}

export function validateShares(total: number, shares: { amount: number }[]): string | null {
  if (shares.length === 0) return "Elige al menos una persona.";
  if (shares.some((s) => !Number.isInteger(s.amount) || s.amount < 0)) return "Las partes no pueden ser negativas.";
  const sum = shares.reduce((s, x) => s + x.amount, 0);
  if (sum !== total) return `Las partes suman ${(sum / 100).toFixed(2).replace(".", ",")} € y el gasto es de ${(total / 100).toFixed(2).replace(".", ",")} €.`;
  return null;
}

export interface Balance {
  personId: string;
  paid: number;
  owes: number;
  /** Positivo: le deben dinero. Negativo: debe dinero. */
  net: number;
}

export function balances(expenses: SharedExpense[], personIds: string[]): Balance[] {
  const map = new Map(personIds.map((id) => [id, { personId: id, paid: 0, owes: 0, net: 0 }]));
  const get = (id: string) => {
    if (!map.has(id)) map.set(id, { personId: id, paid: 0, owes: 0, net: 0 });
    return map.get(id)!;
  };
  for (const e of expenses) {
    if (e.shares.length === 0) continue;
    get(e.paidBy).paid += e.total;
    for (const s of e.shares) get(s.personId).owes += s.amount;
  }
  for (const b of map.values()) b.net = b.paid - b.owes;
  return [...map.values()];
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

/**
 * Transferencias para saldar las cuentas: el que más debe paga al que más le deben, y así
 * sucesivamente. Da como mucho n − 1 transferencias.
 */
export function settle(bals: Balance[]): Transfer[] {
  const debtors = bals.filter((b) => b.net < 0).map((b) => ({ id: b.personId, left: -b.net })).sort((a, b) => b.left - a.left);
  const creditors = bals.filter((b) => b.net > 0).map((b) => ({ id: b.personId, left: b.net })).sort((a, b) => b.left - a.left);
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].left, creditors[j].left);
    if (amount > 0) out.push({ from: debtors[i].id, to: creditors[j].id, amount });
    debtors[i].left -= amount;
    creditors[j].left -= amount;
    if (debtors[i].left === 0) i++;
    if (creditors[j].left === 0) j++;
  }
  return out;
}
