/**
 * Genera un ticket o factura de prueba como imagen (PNG, JPG, TIFF o WebP) con sharp.
 * Dibuja en SVG la misma maqueta que samplePdf.ts (docLayout.ts) y la rasteriza.
 *
 * Estilos:
 * - "digital": el documento tal cual, como un PDF exportado a imagen.
 * - "photo": foto de móvil sobre una mesa, algo girado y con sombra.
 * - "scan": escaneo en escala de grises, ligeramente torcido.
 */
import sharp from "sharp";
import type { ExtractedInvoice } from "../src/lib/domain/types";
import { layoutFor, type Layout } from "./docLayout";

export type ImageStyle = "digital" | "photo" | "scan";
export type ImageFormat = "png" | "jpg" | "tiff" | "webp";

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function pageSvg(layout: Layout): string {
  const paper = layout.kind === "ticket" ? "#FDFCF8" : "#FFFFFF";
  const out: string[] = [`<rect width="${layout.width}" height="${layout.height}" fill="${paper}"/>`];
  for (const p of layout.prims) {
    if (p.t === "rect") out.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.fill}"/>`);
    else if (p.t === "line") out.push(`<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="#9AA5A2" stroke-width="0.7"${p.dashed ? ' stroke-dasharray="2 2"' : ""}/>`);
    else {
      const mono = p.mono || layout.kind === "ticket";
      const family = mono ? "'Courier New', Courier, monospace" : "Arial, Helvetica, sans-serif";
      out.push(
        `<text x="${p.x}" y="${p.y}" font-family="${family}" font-size="${p.size}" font-weight="${p.bold ? 700 : 400}" text-anchor="${p.align ?? "start"}" fill="${p.color ?? (p.muted ? "#566865" : "#1F2624")}">${xml(p.s)}</text>`,
      );
    }
  }
  return out.join("\n");
}

function sceneSvg(layout: Layout, style: ImageStyle): string {
  const page = pageSvg(layout);
  const { width: W, height: H } = layout;
  // Los tickets son pequeños: se dibujan a más resolución.
  const k = layout.kind === "ticket" ? 3.2 : 2;
  if (style === "digital") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * k}" height="${H * k}" viewBox="0 0 ${W} ${H}">${page}</svg>`;
  }
  if (style === "scan") {
    const sw = W + 30;
    const sh = H + 30;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${sw * k}" height="${sh * k}" viewBox="0 0 ${sw} ${sh}">
      <rect width="${sw}" height="${sh}" fill="#D6D6D2"/>
      <g transform="translate(15 15) rotate(0.9 ${W / 2} ${H / 2})">${page}</g>
    </svg>`;
  }
  // Foto de móvil: mesa de madera, papel girado y con sombra.
  const margin = layout.kind === "ticket" ? 70 : 80;
  const sw = W + margin * 2;
  const sh = H + margin * 2;
  const angle = layout.kind === "ticket" ? -4 : -3;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sw * k}" height="${sh * k}" viewBox="0 0 ${sw} ${sh}">
    <defs>
      <linearGradient id="desk" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#8A6A4F"/><stop offset="0.5" stop-color="#7A5C43"/><stop offset="1" stop-color="#5E4533"/>
      </linearGradient>
      <radialGradient id="light" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.16"/><stop offset="1" stop-color="#000000" stop-opacity="0.25"/>
      </radialGradient>
      <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="8"/></filter>
    </defs>
    <rect width="${sw}" height="${sh}" fill="url(#desk)"/>
    ${Array.from({ length: Math.ceil(sh / 60) }, (_, i) => `<path d="M0 ${30 + i * 60} C ${sw / 3} ${15 + i * 60}, ${(sw * 2) / 3} ${55 + i * 60}, ${sw} ${35 + i * 60}" stroke="#000" stroke-opacity="0.06" stroke-width="1.5" fill="none"/>`).join("")}
    <g transform="translate(${margin} ${margin}) rotate(${angle} ${W / 2} ${H / 2})">
      <rect x="6" y="12" width="${W}" height="${H}" fill="#000" opacity="0.45" filter="url(#shadow)"/>
      ${page}
    </g>
    <rect width="${sw}" height="${sh}" fill="url(#light)"/>
  </svg>`;
}

export async function invoiceImage(inv: ExtractedInvoice, accent: string, style: ImageStyle, format: ImageFormat): Promise<Buffer> {
  let img = sharp(Buffer.from(sceneSvg(layoutFor(inv, accent), style)), { density: 72 });
  if (style === "scan") img = img.grayscale();
  switch (format) {
    case "png":
      return img.png().toBuffer();
    case "jpg":
      return img.jpeg({ quality: 84 }).toBuffer();
    case "webp":
      return img.webp({ quality: 86 }).toBuffer();
    case "tiff":
      return img.tiff({ compression: "lzw" }).toBuffer();
  }
}
