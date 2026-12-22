import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { verifyEmailToken } from "@/lib/users";

export const metadata: Metadata = { title: "Confirmar correo" };
export const dynamic = "force-dynamic";

const TEXT = {
  ok: { title: "Correo confirmado", sub: "Tu cuenta ya está activa. Entra con tu correo y tu contraseña." },
  caducado: { title: "El enlace ha caducado", sub: "Los enlaces duran 24 horas. Pide uno nuevo y ábrelo en cuanto te llegue." },
  invalido: { title: "Este enlace no vale", sub: "Puede que ya lo hayas usado o que esté incompleto. Si tu cuenta aún no está activa, pide un enlace nuevo." },
} as const;

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const result = await verifyEmailToken(token ?? "");
  const t = TEXT[result];
  return (
    <AuthShell title={t.title} sub={t.sub}>
      {result === "ok" ? (
        <Link href="/entrar" className="btn lg auth-cta">
          Entrar
        </Link>
      ) : (
        <Link href="/verifica" className="btn lg auth-cta">
          Pedir otro enlace
        </Link>
      )}
    </AuthShell>
  );
}
