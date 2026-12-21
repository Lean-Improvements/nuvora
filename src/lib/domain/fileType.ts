/**
 * Detecta el formato real de un fichero por su firma (primeros bytes).
 * No nos fiamos del tipo que manda el navegador: según el sistema, .webp o .tiff
 * pueden llegar como «application/octet-stream» o vacíos, y un .txt renombrado a .pdf
 * no debe colarse.
 */
export type AcceptedMimeType = "application/pdf" | "image/jpeg" | "image/png" | "image/tiff" | "image/webp";

const ascii = (bytes: Uint8Array, start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));

export function detectMimeType(bytes: Uint8Array): AcceptedMimeType | null {
  if (bytes.length < 12) return null;
  // Algunos generadores dejan espacios o un BOM antes de %PDF; el estándar admite basura en los primeros 1024 bytes.
  if (ascii(bytes, 0, Math.min(bytes.length, 1024)).includes("%PDF-")) return "application/pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(bytes, 1, 4) === "PNG") return "image/png";
  if ((bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) || (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)) {
    return "image/tiff";
  }
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "image/webp";
  return null;
}
