/**
 * Validación de identificadores fiscales españoles: NIF (DNI), NIE y CIF.
 */

const DNI_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";

export function normalizeTaxId(raw: string): string {
  return raw.toUpperCase().replace(/[\s.\-]/g, "").replace(/^ES/, "");
}

function isValidDni(id: string): boolean {
  const m = /^(\d{8})([A-Z])$/.exec(id);
  if (!m) return false;
  return DNI_LETTERS[Number(m[1]) % 23] === m[2];
}

function isValidNie(id: string): boolean {
  const m = /^([XYZ])(\d{7})([A-Z])$/.exec(id);
  if (!m) return false;
  const prefix = { X: "0", Y: "1", Z: "2" }[m[1] as "X" | "Y" | "Z"];
  return DNI_LETTERS[Number(prefix + m[2]) % 23] === m[3];
}

function isValidCif(id: string): boolean {
  const m = /^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/.exec(id);
  if (!m) return false;
  const [, letter, digits, control] = m;
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(digits[i]);
    if (i % 2 === 0) {
      const doubled = d * 2;
      sum += Math.floor(doubled / 10) + (doubled % 10);
    } else {
      sum += d;
    }
  }
  const controlDigit = (10 - (sum % 10)) % 10;
  const controlLetter = "JABCDEFGHI"[controlDigit];
  // Algunas entidades usan letra, otras dígito, otras cualquiera de los dos.
  if ("KPQRSNW".includes(letter)) return control === controlLetter;
  if ("ABEH".includes(letter)) return control === String(controlDigit);
  return control === String(controlDigit) || control === controlLetter;
}

export function isValidSpanishTaxId(raw: string): boolean {
  const id = normalizeTaxId(raw);
  return isValidDni(id) || isValidNie(id) || isValidCif(id);
}
