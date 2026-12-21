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
