import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { googleEnabled } from "@/auth.config";
import { GoogleButton, RegisterForm } from "@/components/AuthForms";
import { AuthDivider, AuthShell } from "@/components/AuthShell";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage() {
  if ((await auth())?.user?.id) redirect("/");
  return (
    <AuthShell title="Crea tu cuenta" sub="Empiezas con tu Nuvora vacía: sube tu primer ticket y listo.">
      {googleEnabled && (
        <>
          <GoogleButton label="Registrarte con Google" />
          <AuthDivider />
        </>
      )}
      <RegisterForm />
    </AuthShell>
  );
}
