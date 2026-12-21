import { readFile } from "node:fs/promises";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

/** Devuelve el documento original de una factura. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await prisma.invoice.findUnique({ where: { id }, select: { storedPath: true, mimeType: true, fileName: true } });
  if (!inv?.storedPath) return new Response("No encontrado", { status: 404 });
  try {
    const bytes = await readFile(inv.storedPath);
    return new Response(bytes, {
      headers: {
        "Content-Type": inv.mimeType,
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(inv.fileName)}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
