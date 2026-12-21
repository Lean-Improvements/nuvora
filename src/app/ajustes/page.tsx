import Link from "next/link";
import { prisma } from "@/lib/db";
import { getExtractor } from "@/lib/extraction";
import { DeleteAllForm } from "@/components/PremiumForms";
import { DownloadIcon, LockIcon, ShieldIcon, UsersIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacidad y datos" };

export default async function SettingsPage() {
  const [invoices, people] = await Promise.all([prisma.invoice.count(), prisma.person.count()]);
  const simulated = getExtractor().name === "mock";
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Privacidad y datos</span>
          <h1>Tus datos son tuyos</h1>
          <p className="sub">Nuvora no vende tus datos ni enseña anuncios. No necesita entrar en tu banco: solo lee los tickets que tú subes.</p>
        </div>
      </div>

      <div className="privacy-grid">
        <section className="card card-pad">
          <span className="ico tone-accent">
            <LockIcon />
          </span>
          <h2>Dónde están</h2>
          <p className="muted">
            Tus {invoices} tickets y sus datos se guardan en este equipo.{" "}
            {simulated ? "La lectura de tickets está simulada: no se envía nada fuera." : "Para leer un ticket se envía la imagen al servicio de lectura configurado, y nada más."}
          </p>
        </section>
        <section className="card card-pad">
          <span className="ico tone-accent">
            <ShieldIcon />
          </span>
          <h2>Sin acceso a tu banco</h2>
          <p className="muted">Nuvora no pide claves de tu banco ni números completos de tarjeta. De cada cuenta solo guarda un nombre y, si quieres, los últimos 4 dígitos.</p>
        </section>
        <section className="card card-pad">
          <span className="ico tone-accent">
            <UsersIcon />
          </span>
          <h2>Personas</h2>
          <p className="muted">
            Compartes gastos con {Math.max(0, people - 1)} {people - 1 === 1 ? "persona" : "personas"}. Solo ven lo que tú marcas como compartido.
          </p>
          <Link className="btn ghost sm" href="/compartidos">
            Gestionar
          </Link>
        </section>
      </div>

      <section className="card card-pad" aria-labelledby="export-title">
        <h2 id="export-title">Llévate tus datos</h2>
        <p className="muted">Descarga todo (gastos, comercios, productos, cuentas, garantías, reclamaciones y metas) en un archivo JSON que puedes abrir con cualquier programa.</p>
        <div className="row-actions">
          <a className="btn" href="/api/export">
            <DownloadIcon /> Descargar mis datos
          </a>
          <a className="btn ghost" href="/api/invoices/export">
            <DownloadIcon /> Gastos en CSV
          </a>
        </div>
      </section>

      <section className="card card-pad danger-zone" aria-labelledby="delete-title">
        <h2 id="delete-title">Borrar todo</h2>
        <p className="muted">Borra para siempre todos tus tickets, archivos, cuentas, metas y reclamaciones. No se puede deshacer: descarga antes tus datos si los quieres conservar.</p>
        <DeleteAllForm />
      </section>
    </>
  );
}
