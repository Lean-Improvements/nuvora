import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { needsPreviewConversion, previewMimeType, tiffToPng } from "./preview";

describe("vista previa", () => {
  it("solo convierte TIFF", () => {
    expect(needsPreviewConversion("image/tiff")).toBe(true);
    for (const t of ["application/pdf", "image/jpeg", "image/png", "image/webp"]) {
      expect(needsPreviewConversion(t)).toBe(false);
      expect(previewMimeType(t)).toBe(t);
    }
    expect(previewMimeType("image/tiff")).toBe("image/png");
  });

  it("convierte un TIFF de varias páginas en un PNG con todas, una debajo de otra", async () => {
    const page = { width: 200, height: 280, channels: 3 as const, background: "#ffffff", pageHeight: 280 / 2 };
    const tiff = await sharp({ create: { ...page, height: 280 } } as never).tiff().toBuffer();
    expect((await sharp(tiff).metadata()).pages).toBe(2);

    const png = await tiffToPng(tiff);
    const meta = await sharp(png).metadata();
    expect(meta.format).toBe("png");
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(280);
  });

  it("falla si el fichero no es un TIFF válido", async () => {
    await expect(tiffToPng(new Uint8Array([0x49, 0x49, 0x2a, 0x00, 1, 2, 3]))).rejects.toThrow();
  });
});
