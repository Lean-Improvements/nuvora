import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/components/AuthForms";
import { AuthShell, GoogleOption } from "@/components/AuthShell";
import { DEMO_USER } from "@/lib/demoUser";
import { getExtractor } from "@/lib/extraction";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  AccessDenied: "Google no ha confirmado ese correo, así que no podemos dejarte entrar con él.",
  OAuthAccountNotLinked: "Ese correo ya tiene cuenta. Entra con tu contraseña.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await auth())?.user?.id) redirect("/");
  const { error } = await searchParams;
  const demo = getExtractor().name === "mock";
  return (
    <AuthShell title="Entra en tu Nuvora" sub="Tus tickets, tus ingresos y tu ahorro. Solo los ves tú.">
      {error && (
        <p className="msg err" role="alert">
          {ERRORS[error] ?? "No hemos podido iniciar sesión. Inténtalo de nuevo."}
        </p>
      )}
      <GoogleOption label="Continuar con Google" />
      <LoginForm />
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
