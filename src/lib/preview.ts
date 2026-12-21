import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

/**
 * Vista previa del documento de una factura.
 *
 * PDF, JPG, PNG y WebP se muestran tal cual en el navegador. TIFF no (solo Safari lo
 * abre), así que se convierte a PNG: todas las páginas, una debajo de otra. La conversión
 * se guarda junto al original (`<id>.preview.png`) y solo se hace la primera vez.
 */

/** Formatos que el navegador no muestra y hay que convertir. */
export function needsPreviewConversion(mimeType: string): boolean {
  return mimeType === "image/tiff";
}

/** Tipo con el que se sirve la vista previa. */
export function previewMimeType(mimeType: string): string {
  return needsPreviewConversion(mimeType) ? "image/png" : mimeType;
}

/** Convierte un TIFF (de una o varias páginas) a un PNG apto para el navegador. */
export async function tiffToPng(bytes: Uint8Array): Promise<Buffer> {
  return sharp(bytes, { pages: -1, limitInputPixels: 200_000_000 })
    .resize({ width: 1600, withoutEnlargement: true })
    .png({ compressionLevel: 8 })
    .toBuffer();
}

/** Bytes de la vista previa a partir del fichero guardado. */
export async function readPreview(storedPath: string, mimeType: string): Promise<Buffer> {
  if (!needsPreviewConversion(mimeType)) return readFile(storedPath);

  const cached = `${storedPath}.preview.png`;
  try {
    return await readFile(cached);
  } catch {
    const png = await tiffToPng(await readFile(storedPath));
    await writeFile(cached, png).catch(() => {}); // si no se puede guardar, se convierte otra vez la próxima
    return png;
  }
}
