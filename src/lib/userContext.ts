/**
 * Quién está usando Nuvora ahora mismo.
 *
 * - En la web, el usuario de la sesión (Auth.js).
 * - En los scripts (seed, histórico…), el que se fije con `runAsUser`.
 */
import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage<string>();

/** Ejecuta `fn` como si fuera `userId`: todo lo que lea o escriba Nuvora será suyo. */
export function runAsUser<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  return store.run(userId, fn);
}

export class NotSignedInError extends Error {
  constructor() {
    super("Tienes que entrar en tu cuenta.");
    this.name = "NotSignedInError";
  }
}

/** El usuario actual, o null si no hay nadie dentro. */
export async function currentUserIdOrNull(): Promise<string | null> {
  const forced = store.getStore();
  if (forced) return forced;
  try {
    const { auth } = await import("@/auth");
    const session = await auth();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function currentUserId(): Promise<string> {
  const id = await currentUserIdOrNull();
  if (!id) throw new NotSignedInError();
  return id;
}
