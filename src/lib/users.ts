/**
 * Alta de usuarios. Sin filtro por usuario (rawPrisma): aquí aún no hay nadie dentro.
 */
import { rawPrisma } from "./db";
import { hashPassword, passwordProblem } from "./password";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** La persona «yo» de los gastos compartidos: se crea con la cuenta para que nunca haya dos. */
const ME = { name: "Yo", color: "#0B8574", isMe: true };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type RegisterErrors = Partial<Record<keyof RegisterInput, string>>;

export function validateRegistration(input: RegisterInput): RegisterErrors {
  const errors: RegisterErrors = {};
  if (!input.name.trim()) errors.name = "¿Cómo te llamas?";
  else if (input.name.trim().length > 80) errors.name = "El nombre es demasiado largo.";
  if (!EMAIL.test(normalizeEmail(input.email))) errors.email = "Escribe un correo válido.";
  const p = passwordProblem(input.password);
  if (p) errors.password = p;
  return errors;
}

export class RegistrationError extends Error {
  constructor(public errors: RegisterErrors) {
    super(Object.values(errors)[0] ?? "Revisa los datos.");
  }
}

/** Crea la cuenta. Falla si el correo ya está registrado. */
export async function registerUser(input: RegisterInput) {
  const errors = validateRegistration(input);
  if (Object.keys(errors).length) throw new RegistrationError(errors);
  const email = normalizeEmail(input.email);
  const existing = await rawPrisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new RegistrationError({
      email: existing.passwordHash ? "Ya hay una cuenta con ese correo. Entra con tu contraseña." : "Ese correo ya entra con Google. Usa «Continuar con Google».",
    });
  }
  return rawPrisma.user.create({ data: { email, name: input.name.trim(), passwordHash: await hashPassword(input.password), people: { create: ME } } });
}

/**
 * Usuario que entra con Google (correo ya verificado por Google).
 * Si ya tenía cuenta con ese correo, se le vincula Google; si no, se crea.
 */
export async function userFromGoogle(g: { googleId: string; email: string; name: string | null; image: string | null }) {
  const byGoogle = await rawPrisma.user.findUnique({ where: { googleId: g.googleId } });
  if (byGoogle) return byGoogle;
  const email = normalizeEmail(g.email);
  const byEmail = await rawPrisma.user.findUnique({ where: { email } });
  if (byEmail) return rawPrisma.user.update({ where: { id: byEmail.id }, data: { googleId: g.googleId, image: byEmail.image ?? g.image } });
  return rawPrisma.user.create({ data: { email, name: g.name?.trim() || email.split("@")[0], googleId: g.googleId, image: g.image, people: { create: ME } } });
}
