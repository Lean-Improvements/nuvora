import { prisma } from "@/lib/db";
import { previewMimeType, readPreview } from "@/lib/preview";

export const runtime = "nodejs";

/** Vista previa del documento: el original, o un PNG si el navegador no sabe mostrarlo (TIFF). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await prisma.invoice.findUnique({ where: { id }, select: { storedPath: true, mimeType: true } });
  if (!inv?.storedPath) return new Response("No encontrado", { status: 404 });

  let bytes: Buffer;
  try {
    bytes = await readPreview(inv.storedPath, inv.mimeType);
  } catch (e) {
    const missing = e instanceof Error && "code" in e && e.code === "ENOENT";
    if (!missing) console.error(e);
    return new Response(missing ? "No encontrado" : "No se pudo generar la vista previa", { status: missing ? 404 : 422 });
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": previewMimeType(inv.mimeType),
      "Content-Disposition": "inline",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
