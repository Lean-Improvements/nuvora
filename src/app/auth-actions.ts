"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { registerUser, RegistrationError, type RegisterErrors } from "@/lib/users";

export interface AuthFormState {
  message?: string;
  errors?: RegisterErrors;
  values?: { name?: string; email?: string };
}

/** Solo rutas internas: evita que un enlace manipulado mande al usuario fuera de Nuvora. */
function safeNext(raw: FormDataEntryValue | null): string {
  const s = typeof raw === "string" ? raw : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/api/") ? s : "/";
}

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "");
  try {
    await signIn("credentials", { email, password: String(form.get("password") ?? ""), redirectTo: safeNext(form.get("next")) });
    return {};
  } catch (e) {
    if (e instanceof AuthError) return { message: "El correo o la contraseña no son correctos.", values: { email } };
    throw e; // la redirección de Next.js también llega como excepción
  }
}

export async function registerAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") };
  try {
    await registerUser(input);
  } catch (e) {
    if (e instanceof RegistrationError) return { errors: e.errors, values: { name: input.name, email: input.email } };
    throw e;
  }
  await signIn("credentials", { email: input.email, password: input.password, redirectTo: "/" });
  return {};
}

export async function googleAction(form: FormData) {
  await signIn("google", { redirectTo: safeNext(form.get("next")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/entrar" });
}
