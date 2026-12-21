/**
 * Genera el PDF de un ticket o factura de prueba (una página) sin dependencias.
 * Dibuja la maqueta de docLayout.ts: Courier para tickets, Helvetica para facturas.
 */
import type { ExtractedInvoice } from "../src/lib/domain/types";
import { layoutFor, type Layout } from "./docLayout";

function esc(s: string) {
  // Caracteres de WinAnsiEncoding que no están en latin1.
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/€/g, "\x80")
    .replace(/–/g, "\x96")
    .replace(/[  ]/g, " ")
    .replace(/³/g, "3")
    .replace(/[^\x00-\xff]/g, "?");
}

/** Ancho aproximado del texto (para alinear a la derecha o al centro sin métricas de fuente). */
function width(s: string, size: number, mono: boolean): number {
  return s.length * size * (mono ? 0.6 : 0.5);
}

function toPdf(layout: Layout): Uint8Array {
  const H = layout.height;
  const ops: string[] = [];
  for (const p of layout.prims) {
    if (p.t === "rect") {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(p.fill.slice(i, i + 2), 16) / 255);
      ops.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${p.x} ${H - p.y - p.h} ${p.w} ${p.h} re f`);
    } else if (p.t === "line") {
      ops.push(`${p.dashed ? "[2 2] 0 d" : "[] 0 d"} 0.6 G 0.6 w ${p.x1} ${H - p.y1} m ${p.x2} ${H - p.y2} l S`);
    } else {
      const mono = !!p.mono || layout.kind === "ticket";
      const font = mono ? (p.bold ? "F4" : "F3") : p.bold ? "F2" : "F1";
      const w = width(p.s, p.size, mono);
      const x = p.align === "end" ? p.x - w : p.align === "middle" ? p.x - w / 2 : p.x;
      ops.push(p.muted ? "0.34 0.41 0.4 rg" : "0.12 0.15 0.14 rg");
      ops.push(`BT /${font} ${p.size} Tf ${x.toFixed(1)} ${(H - p.y).toFixed(1)} Td (${esc(p.s)}) Tj ET`);
    }
  }
  return buildPdf(ops, layout.width, H);
}

export function invoicePdf(inv: ExtractedInvoice, accent?: string): Uint8Array {
  return toPdf(layoutFor(inv, accent));
}

/** PDF de una página con Helvetica y Courier (normal y negrita) a partir de operaciones de dibujo. */
export function buildPdf(ops: string[], w = 595, h = 842): Uint8Array {
  const content = Buffer.from(ops.join("\n"), "latin1");
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${Math.ceil(h)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R /F4 7 0 R >> >> /Contents 8 0 R >>`,
    font("Helvetica"),
    font("Helvetica-Bold"),
    font("Courier"),
    font("Courier-Bold"),
  ];

  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  const offsets: number[] = [];
  let len = parts[0].length;
  const push = (b: Buffer) => {
    parts.push(b);
    len += b.length;
  };
  objects.forEach((o, i) => {
    offsets.push(len);
    push(Buffer.from(`${i + 1} 0 obj\n${o}\nendobj\n`, "latin1"));
  });
  offsets.push(len);
  push(Buffer.from(`8 0 obj\n<< /Length ${content.length} >>\nstream\n`, "latin1"));
  push(content);
  push(Buffer.from("\nendstream\nendobj\n", "latin1"));
  const xref = len;
  const n = offsets.length + 1;
  push(
    Buffer.from(
      `xref\n0 ${n}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
      "latin1",
    ),
  );
  return new Uint8Array(Buffer.concat(parts));
}
