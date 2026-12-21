import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { googleEnabled } from "@/auth.config";
import { GoogleButton, LoginForm } from "@/components/AuthForms";
import { AuthDivider, AuthShell } from "@/components/AuthShell";
import { DEMO_USER } from "@/lib/demoUser";
import { getExtractor } from "@/lib/extraction";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  AccessDenied: "Google no ha confirmado ese correo, así que no podemos dejarte entrar con él.",
  OAuthAccountNotLinked: "Ese correo ya tiene cuenta. Entra con tu contraseña.",
};

/** Solo la ruta: aunque llegue una URL completa (o de otro sitio), te devuelve dentro de Nuvora. */
function internalPath(url: string | undefined): string {
  if (!url) return "/";
  try {
    const u = new URL(url, "http://nuvora.local");
    return u.pathname.startsWith("/api/") ? "/" : `${u.pathname}${u.search}`;
  } catch {
    return "/";
  }
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  if ((await auth())?.user?.id) redirect("/");
  const { callbackUrl, error } = await searchParams;
  const next = internalPath(callbackUrl);
  const demo = getExtractor().name === "mock";
  return (
    <AuthShell title="Entra en tu Nuvora" sub="Tus tickets, tus ingresos y tu ahorro. Solo los ves tú.">
      {error && (
        <p className="msg err" role="alert">
          {ERRORS[error] ?? "No hemos podido iniciar sesión. Inténtalo de nuevo."}
        </p>
      )}
      {googleEnabled && (
        <>
          <GoogleButton next={next} label="Continuar con Google" />
          <AuthDivider />
        </>
      )}
      <LoginForm next={next} />
      {demo && (
        <p className="auth-demo">
          <b>Cuenta de demostración</b>
          <span>
            {DEMO_USER.email} · {DEMO_USER.password}
          </span>
        </p>
      )}
    </AuthShell>
  );
}
