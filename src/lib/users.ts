/**
 * Alta de usuarios. Sin filtro por usuario (rawPrisma): aquí aún no hay nadie dentro.
 */
import { rawPrisma } from "./db";
import { createHash, randomBytes } from "node:crypto";
import { sendMail, verificationMail } from "./mail";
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
  if (byEmail)
    return rawPrisma.user.update({
      where: { id: byEmail.id },
      data: {
        googleId: g.googleId,
        image: byEmail.image ?? g.image,
        emailVerified: byEmail.emailVerified ?? new Date(),
        // Si nadie había confirmado el correo, la contraseña la pudo poner cualquiera: se anula.
        passwordHash: byEmail.emailVerified ? byEmail.passwordHash : null,
      },
    });
  return rawPrisma.user.create({ data: { email, name: g.name?.trim() || email.split("@")[0], googleId: g.googleId, image: g.image, emailVerified: new Date(), people: { create: ME } } });
}

// ── Verificación del correo ─────────────────────────────

const VERIFY_HOURS = 24;
/** Entre dos correos de verificación al mismo usuario. */
const RESEND_SECONDS = 60;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Crea un enlace nuevo (anula los anteriores) y lo envía. */
export async function sendVerification(user: { id: string; email: string; name: string }, baseUrl: string) {
  const token = randomBytes(32).toString("base64url");
  await rawPrisma.emailToken.deleteMany({ where: { userId: user.id, purpose: "VERIFICAR" } });
  await rawPrisma.emailToken.create({
    data: { userId: user.id, purpose: "VERIFICAR", tokenHash: sha256(token), expires: new Date(Date.now() + VERIFY_HOURS * 3600_000) },
  });
  const link = `${baseUrl.replace(/\/$/, "")}/verificar?token=${encodeURIComponent(token)}`;
  return sendMail(verificationMail(user.email, user.name, link));
}

/**
 * Reenvía el enlace si la cuenta existe y está sin verificar.
 * No dice si el correo está registrado: la respuesta es la misma en todos los casos.
 */
export async function resendVerification(rawEmail: string, baseUrl: string): Promise<void> {
  const user = await rawPrisma.user.findUnique({ where: { email: normalizeEmail(rawEmail) } });
  if (!user || user.emailVerified) return;
  const last = await rawPrisma.emailToken.findFirst({ where: { userId: user.id, purpose: "VERIFICAR" }, orderBy: { createdAt: "desc" } });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_SECONDS * 1000) return;
  await sendVerification(user, baseUrl);
}

export type VerifyResult = "ok" | "caducado" | "invalido";

/** Comprueba el enlace del correo y, si vale, marca el correo como verificado. Cada enlace sirve una vez. */
export async function verifyEmailToken(token: string): Promise<VerifyResult> {
  if (!token) return "invalido";
  const row = await rawPrisma.emailToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.purpose !== "VERIFICAR") return "invalido";
  if (row.expires.getTime() < Date.now()) {
    await rawPrisma.emailToken.delete({ where: { id: row.id } });
    return "caducado";
  }
  await rawPrisma.$transaction([
    rawPrisma.user.update({ where: { id: row.userId }, data: { emailVerified: new Date() } }),
    rawPrisma.emailToken.deleteMany({ where: { userId: row.userId, purpose: "VERIFICAR" } }),
  ]);
  return "ok";
}
