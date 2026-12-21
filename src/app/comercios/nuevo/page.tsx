import Link from "next/link";
import { prisma } from "@/lib/db";
import { draftFromInvoice } from "@/lib/companies";
import { formatIban } from "@/lib/domain/iban";
import { CompanyForm, type CompanyFormValues } from "@/components/CatalogForms";
import { ArrowLeftIcon, SparkIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

const EMPTY: CompanyFormValues = {
  name: null,
  taxId: null,
  address: null,
  postalCode: null,
  city: null,
  email: null,
  phone: null,
  iban: null,
  defaultCategory: null,
  notes: null,
};

export default async function NewMerchantPage({ searchParams }: { searchParams: Promise<{ gasto?: string }> }) {
  const { gasto } = await searchParams;
  const invoice = gasto ? await prisma.invoice.findUnique({ where: { id: gasto } }) : null;
  const values: CompanyFormValues = invoice ? draftFromInvoice(invoice) : { ...EMPTY };
  if (values.iban) values.iban = formatIban(values.iban);

  return (
    <>
      <Link href="/comercios" className="back">
        <ArrowLeftIcon /> Comercios
      </Link>
      <div className="page-head">
        <div>
          <span className="eyebrow">Nuevo comercio</span>
          <h1>{invoice ? `Dar de alta ${values.name ?? "el comercio"}` : "Nuevo comercio"}</h1>
        </div>
      </div>

      {invoice && (
        <p className="autofill fade-in">
          <SparkIcon />
          <span>
            Datos rellenados automáticamente a partir del{" "}
            <Link href={`/gastos/${invoice.id}`}>{invoice.docType === "FACTURA" ? "recibo" : "ticket"}</Link>. Revísalos y guarda.
          </span>
        </p>
      )}

      <section className="card card-pad narrow">
        <CompanyForm id={null} values={values} source={invoice ? "invoice" : "manual"} submitLabel="Dar de alta" />
      </section>
    </>
  );
}
