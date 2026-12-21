/** IBAN: normalización, validación (ISO 13616, módulo 97) y formato de presentación. */

export function normalizeIban(iban: string): string {
  return iban.replace(/^IBAN/i, "").replace(/[\s.-]/g, "").toUpperCase();
}

const LENGTHS: Record<string, number> = { ES: 24, PT: 25, FR: 27, DE: 22, IT: 27, GB: 22, NL: 18, BE: 16, AD: 24 };

function mod97(digits: string): number {
  let rest = 0;
  for (const ch of digits) rest = (rest * 10 + Number(ch)) % 97;
  return rest;
}

function toDigits(s: string): string {
  return s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
}

export function isValidIban(iban: string): boolean {
  const s = normalizeIban(iban);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  const expected = LENGTHS[s.slice(0, 2)];
  if (expected && s.length !== expected) return false;
  return mod97(toDigits(s.slice(4) + s.slice(0, 4))) === 1;
}

/** «ES9121000418450200051332» → «ES91 2100 0418 4502 0005 1332». */
export function formatIban(iban: string): string {
  return normalizeIban(iban).replace(/(.{4})(?=.)/g, "$1 ");
}

/** Dígitos de control de una cuenta española (CCC): banco+oficina y número de cuenta. */
function cccControl(bank: string, branch: string, account: string): string {
  const weights = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6];
  const dc = (digits: string) => {
    const sum = digits.split("").reduce((a, d, i) => a + Number(d) * weights[i], 0);
    const v = 11 - (sum % 11);
    return v === 11 ? 0 : v === 10 ? 1 : v;
  };
  return `${dc(`00${bank}${branch}`)}${dc(account)}`;
}

/** Construye un IBAN español válido a partir de banco (4), oficina (4) y cuenta (10). */
export function spanishIban(bank: string, branch: string, account: string): string {
  const bban = `${bank}${branch}${cccControl(bank, branch, account)}${account}`;
  const check = 98 - mod97(toDigits(`${bban}ES00`));
  return `ES${String(check).padStart(2, "0")}${bban}`;
}
