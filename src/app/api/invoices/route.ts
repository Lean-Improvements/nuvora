import { NextResponse } from "next/server";
import { MAX_FILE_BYTES, processUpload } from "@/lib/invoices";
import { detectMimeType } from "@/lib/domain/fileType";
import { recalculateSavingsSafely } from "@/lib/savings";

export const runtime = "nodejs";

/** Sube una o varias facturas (campo multipart «files») y las procesa. */
export async function POST(req: Request) {
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) {
    return NextResponse.json({ error: "No se ha recibido ningún fichero." }, { status: 400 });
  }

  // Casilla «Dar de alta automáticamente las empresas y artículos nuevos» de la pantalla de subida.
  const autoCreate = form.get("autoCreate") === "1";
  const results = [];
  for (const f of files) {
    if (f.size > MAX_FILE_BYTES) {
      results.push({ fileName: f.name, error: "El fichero supera los 15 MB." });
      continue;
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    // El formato se decide por el contenido, no por el tipo que declara el navegador.
    const mimeType = detectMimeType(bytes);
    if (!mimeType) {
      results.push({ fileName: f.name, error: "Formato no admitido. Sube un PDF o una imagen (JPG, PNG, TIFF, WebP)." });
      continue;
    }
    try {
      const { invoice: inv, unknownMerchant, createdMerchant, articles } = await processUpload({ name: f.name, mimeType, bytes }, { autoCreate });
      results.push({
        fileName: f.name,
        id: inv.id,
        status: inv.status,
        docType: inv.docType,
        supplierName: inv.supplierName,
        totalAmount: inv.totalAmount,
        category: inv.category,
        unknownMerchant,
        createdMerchant,
        articles,
      });
    } catch (e) {
      console.error(e);
      results.push({ fileName: f.name, error: "No se pudo procesar el fichero." });
    }
  }
  // Cada gasto nuevo puede cambiar el ahorro: se recalcula una vez por subida.
  const added = results.filter((r): r is typeof r & { supplierName?: string | null } => "id" in r && !!r.id);
  if (added.length) {
    const names = [...new Set(added.map((r) => r.supplierName).filter(Boolean))].slice(0, 3).join(", ");
    await recalculateSavingsSafely("upload", `tras subir ${added.length === 1 ? "1 gasto" : `${added.length} gastos`}${names ? ` (${names})` : ""}`);
  }
  return NextResponse.json({ results });
}
