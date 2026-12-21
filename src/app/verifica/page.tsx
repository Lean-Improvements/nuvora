import type { Metadata } from "next";
import Link from "next/link";
import { ResendForm } from "@/components/AuthForms";
import { AuthShell } from "@/components/AuthShell";
import { smtpConfigured } from "@/lib/mail";

export const metadata: Metadata = { title: "Confirma tu correo" };

export default async function CheckEmailPage({ searchParams }: { searchParams: Promise<{ correo?: string }> }) {
  const { correo } = await searchParams;
  const devOutbox = !smtpConfigured() && process.env.NODE_ENV !== "production";
  return (
    <AuthShell title="Revisa tu correo" sub="Te hemos enviado un enlace para confirmar que el correo es tuyo. Ábrelo y después entra en tu cuenta.">
      {correo && (
        <p className="auth-sent">
          Enviado a <b>{correo}</b>. El enlace caduca en 24 horas.
        </p>
      )}
      {devOutbox && (
        <p className="auth-demo dev">
          <b>Modo desarrollo: no hay servidor de correo</b>
          <span>El correo se ha guardado en storage/correos y su enlace aparece en la consola del servidor. Para enviarlos de verdad, configura SMTP (ver README).</span>
        </p>
      )}
      <p className="auth-sub">¿No te llega? Mira en la carpeta de spam o pide otro enlace:</p>
      <ResendForm email={correo} />
      <p className="auth-alt">
        <Link href="/entrar">Volver a entrar</Link>
      </p>
    </AuthShell>
  );
}
