"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { normalizeEmail, registerUser, RegistrationError, resendVerification, sendVerification, type RegisterErrors } from "@/lib/users";

export interface AuthFormState {
  message?: string;
  /** El correo aún no está confirmado: se ofrece reenviar el enlace. */
  unverified?: boolean;
  errors?: RegisterErrors;
  values?: { name?: string; email?: string };
}

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "");
  try {
    await signIn("credentials", { email, password: String(form.get("password") ?? ""), redirectTo: "/" });
    return {};
  } catch (e) {
    if (e instanceof AuthError) {
      if ((e as { code?: string }).code === "sin-verificar") {
        return { unverified: true, message: "Aún no has confirmado tu correo. Abre el enlace que te enviamos.", values: { email } };
      }
      return { message: "El correo o la contraseña no son correctos.", values: { email } };
    }
    throw e; // la redirección de Next.js también llega como excepción
  }
}

export async function registerAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") };
  let user;
  try {
    user = await registerUser(input);
  } catch (e) {
    if (e instanceof RegistrationError) return { errors: e.errors, values: { name: input.name, email: input.email } };
    throw e;
  }
  await sendVerification(user, await baseUrl());
  redirect(`/verifica?correo=${encodeURIComponent(user.email)}`);
}

/** Dirección de la app para los enlaces de los correos: AUTH_URL si está, si no la de la petición. */
async function baseUrl(): Promise<string> {
  if (process.env.AUTH_URL) return new URL(process.env.AUTH_URL).origin;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function resendVerificationAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  await resendVerification(email, await baseUrl());
  return { message: "Si la cuenta existe y está sin confirmar, te hemos enviado un enlace nuevo.", values: { email } };
}

/** Al entrar, siempre a Inicio. */
export async function googleAction() {
  await signIn("google", { redirectTo: "/" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/entrar" });
}
