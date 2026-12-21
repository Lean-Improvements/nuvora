import Link from "next/link";
import { prisma } from "@/lib/db";
import { ArticleForm } from "@/components/CatalogForms";
import { ArrowLeftIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const suppliers = await prisma.company.findMany({ orderBy: { name: "asc" }, select: { key: true, name: true } });
  return (
    <>
      <Link href="/productos" className="back">
        <ArrowLeftIcon /> Productos
      </Link>
      <div className="page-head">
        <div>
          <span className="eyebrow">Nuevo producto</span>
          <h1>Nuevo producto</h1>
          <p className="sub">
            Lo normal es que se creen solos desde tus tickets; aquí puedes añadir uno a mano.
          </p>
        </div>
      </div>
      <section className="card card-pad narrow">
        <ArticleForm
          id={null}
          suppliers={suppliers}
          submitLabel="Dar de alta"
          values={{ code: null, name: null, unit: "ud", unitPrice: "", category: null, merchantKey: null, notes: null }}
        />
      </section>
    </>
  );
}
