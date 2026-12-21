import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { DUPLICATE_REASON_LABELS, findDuplicate } from "@/lib/domain/duplicates";
import { DOC_TYPE_LABELS, type DocType } from "@/lib/domain/types";
import { formatCents, formatDate, formatMoney, formatRate } from "@/lib/format";
import { parseIssues } from "@/lib/invoices";
import { people } from "@/lib/household";
import { needsPreviewConversion } from "@/lib/preview";
import { StatusChip } from "@/components/StatusChip";
import { InvoiceForm } from "@/components/InvoiceForm";
import { MerchantPanel, ProductLines } from "@/components/ExpenseParts";
import { DeleteInvoiceButton, DismissDuplicateButton, MarkReviewedButton, ShareForm } from "@/components/InvoiceCatalog";
import { Avatar, CategoryTag } from "@/components/Supplier";
import { AccountPicker, ClaimInvoiceButton, ClaimWarrantyButton, TrackWarrantyButton } from "@/components/PremiumButtons";
import { warrantyStatus, MIN_TRACKED_AMOUNT } from "@/lib/domain/warranties";
import { AlertIcon, ArrowLeftIcon, CardIcon, MailIcon, ShieldIcon, CheckCircleIcon, CopyIcon, DownloadIcon, ExternalIcon, FileIcon, UsersIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inv, ps, accs] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        duplicateOf: true,
        supplier: true,
        shares: true,
        lines: { orderBy: { position: "asc" }, include: { article: { select: { id: true, name: true } } } },
        warranties: true,
        claims: { select: { id: true, sourceKey: true, status: true } },
      },
    }),
    people(),
    prisma.account.findMany({ orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
  ]);
  if (!inv) notFound();

  const issues = parseIssues(inv);
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.length - errors.length;
  const fileUrl = `/api/invoices/${inv.id}/file`;
  // Los TIFF se ven como PNG convertido en el servidor (pueden tener varias páginas, por eso se desplaza).
  const previewUrl = `/api/invoices/${inv.id}/preview`;
  const converted = needsPreviewConversion(inv.mimeType);
  const isImage = inv.mimeType.startsWith("image/");
  const dupReason = inv.duplicateOf ? findDuplicate(inv, [inv.duplicateOf])?.reason : undefined;
  const confidence = inv.confidence != null ? Math.round(inv.confidence * 100) : null;
  const linesTotal = inv.lines.length ? inv.lines.reduce((s, l) => s + l.amount, 0) : null;
  const linesMismatch = issues.some((i) => i.code === "LINES_MISMATCH") && linesTotal != null && inv.totalAmount != null;
  const totalMismatch = issues.some((i) => i.code === "TOTAL_MISMATCH") && inv.baseAmount != null && inv.vatAmount != null && inv.totalAmount != null;
  const docLabel = DOC_TYPE_LABELS[inv.docType as DocType] ?? "Ticket";
  const me = ps.find((p) => p.isMe)!;
  const myShare = inv.shares.length ? (inv.shares.find((s) => s.personId === me.id)?.amount ?? 0) : null;
  const payer = ps.find((p) => p.id === inv.paidById);
  const claim = inv.claims.find((c) => c.sourceKey === `error-${inv.id}`);
  const overcharged = (linesMismatch && inv.totalAmount! - linesTotal! > 2) || (totalMismatch && inv.totalAmount! - (inv.baseAmount! + inv.vatAmount!) > 2);
  const trackable = inv.lines.filter((l) => l.amount >= MIN_TRACKED_AMOUNT && !inv.warranties.some((w) => w.lineId === l.id));
  const now = new Date();

  return (
    <>
      <Link href="/gastos" className="back">
        <ArrowLeftIcon /> Gastos
      </Link>

      <div className="detail-head fade-in">
        <Avatar name={inv.supplierName} category={inv.category} size={56} />
        <div className="who">
          <h1>{inv.supplierName ?? inv.fileName}</h1>
          <p className="sub">
            <span className="doc-type">{docLabel}</span>
            <span>{formatDate(inv.issueDate)}</span>
            {inv.invoiceNumber && <span className="mono">{inv.invoiceNumber}</span>}
            <CategoryTag category={inv.category} />
            {inv.paymentMethod && <span>{inv.paymentMethod}</span>}
          </p>
          <p className="sub acc-line">
            <CardIcon /> <AccountPicker invoiceId={inv.id} value={inv.accountId} accounts={accs.map((a) => ({ id: a.id, name: a.name, last4: a.last4 }))} />
          </p>
        </div>
        <div className="amount">
          <b>{formatMoney(inv.totalAmount)}</b>
          {myShare != null && (
            <span className="my-share">
              Tu parte: <b>{formatMoney(myShare)}</b>
              {payer && !payer.isMe && <> · pagó {payer.name}</>}
            </span>
          )}
          <StatusChip status={inv.status} large />
        </div>
      </div>

      <div className="detail">
        <section className="card preview" aria-label="Documento original">
          <div className="preview-head">
            <span className="dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="fname">{inv.fileName}</span>
            {converted && (
              <a href={fileUrl} download={inv.fileName} title="Descargar el TIFF original">
                Original <DownloadIcon />
              </a>
            )}
            <a href={previewUrl} target="_blank" rel="noreferrer">
              Abrir <ExternalIcon />
            </a>
          </div>
          <div className={`preview-body${converted ? " scroll" : ""}`}>
            {!inv.storedPath ? (
              <p className="no-file muted">El documento original no está disponible.</p>
            ) : isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt={`${docLabel} de ${inv.supplierName ?? inv.fileName}`} />
            ) : inv.mimeType === "application/pdf" ? (
              <iframe src={`${fileUrl}#toolbar=0&navpanes=0&view=FitH`} title={`${docLabel} ${inv.fileName}`} />
            ) : (
              <p className="no-file muted">
                <FileIcon width={40} height={40} />
                <br />
                Este formato no se puede previsualizar. Usa «Abrir».
              </p>
            )}
          </div>
        </section>

        <div className="side-col">
          {inv.status === "DUPLICATE" && inv.duplicateOf && (
            <div className="dup-box">
              <div className="t">
                <CopyIcon />
                <div>
                  <h3>Lo tenías ya: posible duplicado</h3>
                  <span style={{ fontSize: "0.86rem" }}>{dupReason ? DUPLICATE_REASON_LABELS[dupReason] : "Coincide con otro gasto"}. No cuenta en tus gastos.</span>
                </div>
              </div>
              <div className="dups">
                <div className="dup">
                  <b>Este</b>
                  {formatMoney(inv.totalAmount)} · {formatDate(inv.issueDate)}
                  <div className="via">subido {formatDate(inv.createdAt)}</div>
                </div>
                <span className="vs" aria-label="coincide con">
                  =
                </span>
                <Link className="dup" href={`/gastos/${inv.duplicateOf.id}`}>
                  <b>El que ya tenías ↗</b>
                  {formatMoney(inv.duplicateOf.totalAmount)} · {formatDate(inv.duplicateOf.issueDate)}
                  <div className="via">subido {formatDate(inv.duplicateOf.createdAt)}</div>
                </Link>
              </div>
              <div className="decision">
                <DeleteInvoiceButton invoiceId={inv.id} duplicate />
                <DismissDuplicateButton invoiceId={inv.id} />
              </div>
            </div>
          )}

          <section className="card card-pad" aria-labelledby="checks-title">
            <div className="card-head">
              <h2 id="checks-title">Comprobaciones</h2>
              {issues.length > 0 && (
                <span className="hint">
                  {errors.length} {errors.length === 1 ? "error" : "errores"} · {warnings} {warnings === 1 ? "aviso" : "avisos"}
                </span>
              )}
            </div>
            {issues.length === 0 ? (
              <p className="ok-box">
                <CheckCircleIcon /> Todo cuadra: {inv.lines.length ? "los productos suman el total" : "el importe es coherente"}.
              </p>
            ) : (
              <ul className="issues">
                {issues.map((i, n) => (
                  <li key={n} className={`issue ${i.severity}`}>
                    <AlertIcon />
                    <span>
                      <b>{i.severity === "error" ? "Error" : "Aviso"}</b>
                      {i.message}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {linesMismatch && (
              <div className="calc" aria-label="Productos frente a total">
                <div className="r">
                  <span>Suma de los productos</span>
                  <span>{formatMoney(linesTotal)}</span>
                </div>
                <div className="r">
                  <span>Te cobraron</span>
                  <span className="strike">{formatMoney(inv.totalAmount)}</span>
                </div>
                <div className="r sum">
                  <span>Diferencia</span>
                  <span className="diff">{formatCents(inv.totalAmount! - linesTotal!, true)}</span>
                </div>
              </div>
            )}
            {totalMismatch && !linesMismatch && (
              <div className="calc" aria-label="Cálculo del total">
                <div className="r">
                  <span>Base</span>
                  <span>{formatMoney(inv.baseAmount)}</span>
                </div>
                <div className="r">
                  <span>+ IVA {formatRate(inv.vatRate)}</span>
                  <span>{formatMoney(inv.vatAmount)}</span>
                </div>
                <div className="r sum">
                  <span>Total correcto</span>
                  <span>{formatMoney(inv.baseAmount! + inv.vatAmount!)}</span>
                </div>
                <div className="r">
                  <span>El documento dice</span>
                  <span className="strike">{formatMoney(inv.totalAmount)}</span>
                </div>
              </div>
            )}
            {overcharged && (
              <div className="decision claim-cta">
                {claim ? (
                  <Link className="btn sm mark" href={`/reclamaciones/${claim.id}`}>
                    <MailIcon /> Ver la reclamación
                  </Link>
                ) : (
                  <ClaimInvoiceButton invoiceId={inv.id} label="Reclamar el cobro de más" />
                )}
                <span className="hint">Nuvora te escribe la reclamación con los datos del ticket.</span>
              </div>
            )}
            {inv.status === "NEEDS_REVIEW" &&
              (errors.length > 0 ? (
                <p className="help">Si la lectura se equivocó, corrige los datos y guarda. Si el comercio se equivocó, guarda el ticket para reclamar: lo verás en Ahorro.</p>
              ) : (
                <div className="decision" style={{ marginTop: 12 }}>
                  <MarkReviewedButton invoiceId={inv.id} />
                  <span className="hint">Solo hay avisos: si los datos están bien, dalo por bueno.</span>
                </div>
              ))}
          </section>

          {(inv.warranties.length > 0 || trackable.length > 0) && (
            <section className="card card-pad" aria-labelledby="war-title">
              <div className="card-head">
                <h2 id="war-title">
                  <ShieldIcon className="h-ico" /> Garantía y devolución
                </h2>
                <Link href="/garantias" className="hint">
                  Ver todas
                </Link>
              </div>
              <ul className="warranty-mini">
                {inv.warranties.map((w) => {
                  const st = warrantyStatus(w, now);
                  return (
                    <li key={w.id}>
                      <span className="what">
                        <b>{w.productName}</b>
                        <span>
                          {w.returnUntil && <>Devolver hasta el {formatDate(w.returnUntil)}{st.returnState === "cerrada" ? " (cerrado)" : ""}. </>}
                          {w.warrantyUntil && <>Garantía hasta el {formatDate(w.warrantyUntil)}{st.warrantyState === "caducada" ? " (caducada)" : ""}.</>}
                        </span>
                      </span>
                      {st.active && (st.warrantyState === "vigente" || st.warrantyState === "pronto") && <ClaimWarrantyButton warrantyId={w.id} />}
                    </li>
                  );
                })}
                {trackable.map((l) => (
                  <li key={l.id}>
                    <span className="what">
                      <b>{l.description}</b>
                      <span>{formatMoney(l.amount)} · sin seguimiento</span>
                    </span>
                    <TrackWarrantyButton invoiceId={inv.id} lineId={l.id} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card card-pad" aria-labelledby="share-title">
            <div className="card-head">
              <h2 id="share-title">
                <UsersIcon className="h-ico" /> Compartir gasto
              </h2>
              <Link href="/compartidos" className="hint">
                Ver saldos
              </Link>
            </div>
            {ps.length < 2 ? (
              <p className="muted">
                Para repartir gastos, añade antes a las personas con las que los compartes en <Link href="/compartidos">Compartidos</Link>.
              </p>
            ) : (
              <ShareForm
                invoiceId={inv.id}
                total={inv.totalAmount ?? 0}
                people={ps.map((p) => ({ id: p.id, name: p.name, color: p.color, isMe: p.isMe }))}
                paidById={inv.paidById}
                shares={inv.shares.map((s) => ({ personId: s.personId, amount: s.amount }))}
              />
            )}
          </section>

          <MerchantPanel inv={inv} />

          <section className="card card-pad" aria-labelledby="data-title">
            <div className="card-head">
              <h2 id="data-title">Datos leídos</h2>
              <span className="hint">Puedes corregir cualquier campo</span>
            </div>
            <InvoiceForm
              id={inv.id}
              issueFields={errors.map((i) => i.field ?? "")}
              values={{
                docType: inv.docType,
                supplierName: inv.supplierName,
                supplierTaxId: inv.supplierTaxId,
                invoiceNumber: inv.invoiceNumber,
                issueDate: inv.issueDate,
                baseAmount: inv.baseAmount,
                vatRate: inv.vatRate,
                vatAmount: inv.vatAmount,
                totalAmount: inv.totalAmount,
                category: inv.category,
                paymentMethod: inv.paymentMethod,
              }}
            />
            <dl className="meta">
              <dt>Subido</dt>
              <dd>{formatDate(inv.createdAt)}</dd>
              <dt>Lectura</dt>
              <dd>
                {inv.extractor === "mock" ? "Simulada (modo de prueba)" : inv.extractor}
                {confidence != null && (
                  <>
                    {` · confianza ${confidence} %`}
                    <div className={`meter${confidence < 80 ? " low" : ""}`}>
                      <span style={{ width: `${confidence}%` }} />
                    </div>
                  </>
                )}
              </dd>
              {inv.reviewedAt && (
                <>
                  <dt>Revisado</dt>
                  <dd>{formatDate(inv.reviewedAt)}</dd>
                </>
              )}
            </dl>
            {inv.status !== "DUPLICATE" && (
              <div className="danger-zone">
                <DeleteInvoiceButton invoiceId={inv.id} />
              </div>
            )}
          </section>
        </div>
      </div>

      <ProductLines invoiceId={inv.id} lines={inv.lines} total={inv.totalAmount} />
    </>
  );
}
