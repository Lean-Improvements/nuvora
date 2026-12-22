import { googleEnabled } from "@/auth.config";
import { GoogleButton, GoogleLogo } from "@/components/AuthForms";
import { Logo } from "@/components/Icons";

/** Marco de las páginas de entrar y registrarse: sin menús, solo la marca y la tarjeta. */
export function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="auth-page">
      <section className="card auth-card">
        <div className="auth-brand">
          <Logo />
          <span className="wordmark">Nuvora</span>
        </div>
        <h1>{title}</h1>
        <p className="auth-sub">{sub}</p>
        {children}
      </section>
    </div>
  );
}

export function AuthDivider() {
  return (
    <div className="auth-or" role="separator">
      <span>o</span>
    </div>
  );
}

/**
 * Botón de Google. Si falta configurarlo, en desarrollo se ve desactivado con lo que falta;
 * en producción no se muestra.
 */
export function GoogleOption({ label }: { label: string }) {
  if (googleEnabled) {
    return (
      <>
        <GoogleButton label={label} />
        <AuthDivider />
      </>
    );
  }
  if (process.env.NODE_ENV === "production") return null;
  return (
    <>
      <button className="btn ghost lg auth-google" disabled aria-describedby="google-off">
        <GoogleLogo /> {label}
      </button>
      <p id="google-off" className="auth-hint">
        Google aún no está configurado: añade AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET a .env y reinicia (ver README).
      </p>
      <AuthDivider />
    </>
  );
}
