/**
 * Envío de correos.
 *
 * - Con SMTP_HOST en .env, se envían de verdad (nodemailer).
 * - Sin SMTP, en desarrollo se guardan en storage/correos (un .html por correo) y el enlace sale en la consola.
 *   Así se puede probar el registro sin servidor de correo. En producción sin SMTP, falla.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";

export const OUTBOX_DIR = path.join(process.cwd(), "storage", "correos");

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

/** Dónde ha ido el correo: «smtp» o la ruta del fichero en el buzón local. */
export async function sendMail(mail: Mail): Promise<{ via: "smtp" } | { via: "buzon"; file: string }> {
  if (smtpConfigured()) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" } : undefined,
    });
    await transport.sendMail({ from: process.env.MAIL_FROM ?? process.env.SMTP_USER, ...mail });
    return { via: "smtp" };
  }
  if (process.env.NODE_ENV === "production") throw new Error("No hay servidor de correo configurado (SMTP_HOST).");
  await mkdir(OUTBOX_DIR, { recursive: true });
  const file = path.join(OUTBOX_DIR, `${new Date().toISOString().replace(/[:.]/g, "-")}.html`);
  await writeFile(file, `<!-- Para: ${mail.to} · Asunto: ${mail.subject} -->\n${mail.html}`, "utf8");
  console.log(`\n[correo] Sin SMTP: guardado en ${file}\n[correo] Para: ${mail.to}\n${mail.text}\n`);
  return { via: "buzon", file };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function verificationMail(to: string, name: string, link: string): Mail {
  const first = name.split(" ")[0] || name;
  return {
    to,
    subject: "Confirma tu correo para activar tu cuenta de Nuvora",
    text: `Hola, ${first}:\n\nPara activar tu cuenta de Nuvora, abre este enlace:\n${link}\n\nCaduca en 24 horas. Si no has creado tú la cuenta, ignora este correo.\n`,
    html: `<!doctype html><html lang="es"><body style="margin:0;background:#0c1614;font-family:Arial,sans-serif;color:#e6efec">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#13211e;border:1px solid #25362f;border-radius:16px">
<tr><td style="padding:28px">
<p style="margin:0 0 18px;font-size:22px;font-weight:800">Nuvora</p>
<p style="margin:0 0 12px;font-size:16px">Hola, ${esc(first)}:</p>
<p style="margin:0 0 22px;font-size:15px;line-height:1.5;color:#c4d3cf">Para activar tu cuenta, confirma que este correo es tuyo.</p>
<p style="margin:0 0 22px"><a href="${esc(link)}" style="display:inline-block;background:#3cc7b1;color:#06201b;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:12px">Confirmar mi correo</a></p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#9bb0ab">El enlace caduca en 24 horas. Si no has creado tú la cuenta, ignora este correo.</p>
</td></tr></table></td></tr></table></body></html>`,
  };
}
