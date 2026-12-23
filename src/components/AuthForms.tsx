"use client";

import Link from "next/link";
import { useActionState } from "react";
import { googleAction, loginAction, registerAction, resendVerificationAction, type AuthFormState } from "@/app/auth-actions";

const initial: AuthFormState = {};

export function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}

export function GoogleButton({ label }: { label: string }) {
  return (
    <form action={googleAction}>
      <button className="btn ghost lg auth-google">
        <GoogleLogo /> {label}
      </button>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);
  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email ?? ""} />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state.message && (
        <p className="msg err" role="alert">
          {state.message}
        </p>
      )}
      {state.unverified && state.values?.email && <ResendLink email={state.values.email} />}
      <button className="btn lg" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <p className="auth-alt">
        ¿Aún no tienes cuenta? <Link href="/registro">Crea una</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initial);
  const e = state.errors ?? {};
  return (
    <form action={action} className="auth-form" noValidate>
      <div className="field">
        <label htmlFor="name">Nombre</label>
        <input id="name" name="name" autoComplete="name" required defaultValue={state.values?.name ?? ""} aria-invalid={Boolean(e.name)} aria-describedby={e.name ? "name-err" : undefined} />
        {e.name && <span id="name-err" className="msg err">{e.name}</span>}
      </div>
      <div className="field">
        <label htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email ?? ""} aria-invalid={Boolean(e.email)} aria-describedby={e.email ? "email-err" : undefined} />
        {e.email && <span id="email-err" className="msg err">{e.email}</span>}
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} aria-invalid={Boolean(e.password)} aria-describedby="password-hint" />
        <span id="password-hint" className={e.password ? "msg err" : "auth-hint"}>{e.password ?? "Al menos 8 caracteres."}</span>
      </div>
      <button className="btn lg" disabled={pending}>
        {pending ? "Creando tu cuenta…" : "Crear cuenta"}
      </button>
      <p className="auth-alt">
        ¿Ya tienes cuenta? <Link href="/entrar">Entra</Link>
      </p>
    </form>
  );
}

/** «Reenviar el enlace»: no dice si el correo existe; siempre responde lo mismo. */
export function ResendForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} className="auth-form">
      <div className="field">
        <label htmlFor="resend-email">Correo</label>
        <input id="resend-email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email ?? email ?? ""} />
      </div>
      {state.message && (
        <p className="msg ok" role="status">
          {state.message}
        </p>
      )}
      <button className="btn ghost lg" disabled={pending}>
        {pending ? "Enviando…" : "Reenviar el enlace"}
      </button>
    </form>
  );
}

function ResendLink({ email }: { email: string }) {
  return (
    <p className="auth-alt">
      ¿No te ha llegado? <Link href={`/verifica?correo=${encodeURIComponent(email)}`}>Reenviar el enlace</Link>
    </p>
  );
}
