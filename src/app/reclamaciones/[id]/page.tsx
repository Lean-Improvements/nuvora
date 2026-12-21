import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CLAIM_FOLLOW_UP_DAYS, CLAIM_KIND_LABELS, CLAIM_STATUS_LABELS, type ClaimKind, type ClaimStatus } from "@/lib/domain/claims";
import { centsToInput, formatDate, formatMoney } from "@/lib/format";
import { ClaimBodyForm, ClaimStatusForm } from "@/components/PremiumForms";
import { CopyButton, DeleteClaimButton } from "@/components/PremiumButtons";
import { ArrowLeftIcon, MailIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reclamación" };

const STEPS: Record<string, string[]> = {
  BAJA: ["Copia el escrito y envíalo por el canal de atención al cliente del servicio (correo o formulario).", "Guarda la confirmación de la baja.", "Márcala aquí como enviada. Si te vuelven a cobrar, Nuvora te avisará."],
  default: [
    "Copia el escrito y envíalo al comercio (correo de atención al cliente o en la tienda, pidiendo copia sellada).",
    "Adjunta la foto o el PDF del ticket: lo tienes en el gasto.",
    `Márcala como enviada. Si en ${CLAIM_FOLLOW_UP_DAYS} días no contestan, te avisamos para insistir o pedir la hoja de reclamaciones.`,
  ],
};

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.claim.findUnique({ where: { id } });
  if (!c) notFound();
  const kind = c.kind as ClaimKind;
  const status = c.status as ClaimStatus;

  return (
    <>
      <Link href="/reclamaciones" className="back">
        <ArrowLeftIcon /> Reclamaciones
      </Link>
      <div className="page-head">
        <div>
          <span className="eyebrow">{CLAIM_KIND_LABELS[kind]}</span>
          <h1>{c.merchantName}</h1>
          <p className="sub">
            {c.amount ? <>Reclamas {formatMoney(c.amount)}. </> : null}
            Preparada el {formatDate(c.createdAt)}
            {c.sentAt && <> · enviada el {formatDate(c.sentAt)}</>}
            {c.resolvedAt && <> · resuelta el {formatDate(c.resolvedAt)}</>}.
          </p>
        </div>
        <span className={`chip big claim-${status}`}>{CLAIM_STATUS_LABELS[status]}</span>
      </div>

      <div className="claim-layout">
        <section className="card card-pad" aria-labelledby="letter-title">
          <div className="card-head">
            <h2 id="letter-title">
              <MailIcon className="h-ico" /> El escrito
            </h2>
            <CopyButton text={c.body} />
          </div>
          <p className="letter-subject">
            <small>Asunto</small> {c.subject}
          </p>
          <ClaimBodyForm id={c.id} body={c.body} />
        </section>

        <aside className="claim-side">
          <section className="card card-pad">
            <h2>Cómo enviarla</h2>
            <ol className="steps">
              {(STEPS[kind] ?? STEPS.default).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            {c.invoiceId && (
              <Link className="btn ghost sm" href={`/gastos/${c.invoiceId}`}>
                Ver el ticket
              </Link>
            )}
          </section>
          <section className="card card-pad">
            <h2>Estado</h2>
            <ClaimStatusForm id={c.id} status={status} recovered={centsToInput(c.recovered ?? c.amount)} />
          </section>
          <DeleteClaimButton id={c.id} />
        </aside>
      </div>
    </>
  );
}
