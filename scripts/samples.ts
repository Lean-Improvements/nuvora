/**
 * Genera tickets y facturas de prueba en distintos formatos: `npm run samples`.
 * Solo escribe ficheros: no toca la app.
 *
 * - demo-facturas/      Para enseñar en una demo, en un orden pensado (ver su LEEME.md).
 * - samples/            Un ejemplo por formato (PDF, JPG, PNG, TIFF, WebP).
 * - pruebas-manuales/   Un caso por comprobación, con lista para marcar.
 *
 * Ninguno se carga con el seed: tras `npm run seed` no están en la app.
 * El lector simulado reconoce cada documento por la palabra clave de su nombre
 * (compra-semanal, repostaje, caso-iva-mal…), así que no cambies esa parte del nombre.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildDoc, TEMPLATES } from "../src/lib/extraction/mockExtractor";
import { categorize } from "../src/lib/domain/categorize";
import { categoryColor } from "../src/lib/ui";
import { invoicePdf } from "./samplePdf";
import { invoiceImage, type ImageFormat, type ImageStyle } from "./sampleImage";

interface Sample {
  key: string;
  file: string;
  format: "pdf" | ImageFormat;
  style?: ImageStyle;
  expect: string;
}

interface SampleSet {
  dir: string;
  title: string;
  intro: string;
  samples: Sample[];
  rejected?: { file: string; content: string; expect: string }[];
}

const SETS: SampleSet[] = [
  {
    dir: "demo-facturas",
    title: "Tickets y facturas para la demo",
    intro:
      "Ninguno está en la app (tras `npm run seed`). Orden sugerido: de arriba abajo; la copia del repostaje, después del original. Formatos variados: PDF, fotos de móvil, escaneo, PNG y WebP.",
    samples: [
      { key: "compra-semanal", file: "compra-semanal-foto.jpg", format: "jpg", style: "photo", expect: "Correcto · Supermercado. El aceite y el café vuelven a subir: Ahorro y Productos lo reflejan" },
      { key: "oferta-fresco", file: "oferta-fresco.pdf", format: "pdf", expect: "Correcto · los mismos productos más baratos en FrescoMarket: míralo en Ahorrar → Precios" },
      { key: "asador", file: "asador-cena.png", format: "png", style: "digital", expect: "Revisar: los platos suman 53,50 € y cobraron 57,00 €. Comercio nuevo. Aparece en Ahorro como cobro de más: dale a «Reclamar» y Nuvora escribe la reclamación" },
      { key: "pizzeria", file: "pizzeria-viernes.webp", format: "webp", style: "photo", expect: "Correcto · Restaurantes. Compártelo con Ana desde su ficha y mira Compartidos" },
      { key: "aguas", file: "aguas-recibo-trimestral.pdf", format: "pdf", expect: "Correcto · factura de Hogar con IVA del 10 %. Comercio nuevo: dalo de alta con un clic" },
      { key: "palafox", file: "palafox-cine.jpg", format: "jpg", style: "photo", expect: "Correcto · Ocio. Sube el gasto de Ocio en Presupuesto" },
      { key: "botiquin", file: "botiquin-escaneo.tiff", format: "tiff", style: "scan", expect: "Correcto · Salud. Escaneo TIFF: se ve en la vista previa. Ticket sin NIF: el comercio se reconoce por el nombre" },
      { key: "material-escolar", file: "material-escolar-libreria.png", format: "png", style: "digital", expect: "Correcto · Educación, factura simplificada con IVA del 21 %. Comercio nuevo" },
      { key: "aspiradora", file: "aspiradora-sin-cable.pdf", format: "pdf", expect: "Correcto · Tecnología. Se añade solo a Papeles → Garantías: 30 días para devolverla y garantía hasta 2029" },
      { key: "repostaje", file: "repostaje-diciembre.pdf", format: "pdf", expect: "Correcto · Transporte (gasolina)" },
      { key: "repostaje", file: "repostaje-diciembre-foto.jpg", format: "jpg", style: "photo", expect: "Duplicado: el mismo repostaje en foto. Súbelo después del PDF" },
    ],
  },
  {
    dir: "samples",
    title: "Ejemplos por formato",
    intro: "Un documento por formato admitido. Súbelos desde «Subir».",
    samples: [
      { key: "muestra-super", file: "muestra-super.pdf", format: "pdf", expect: "Correcto · Supermercado" },
      { key: "muestra-parking", file: "muestra-parking.png", format: "png", style: "digital", expect: "Correcto · Transporte" },
      { key: "muestra-luz", file: "muestra-luz-octubre.jpg", format: "jpg", style: "photo", expect: "Correcto · Hogar (factura de luz)" },
      { key: "muestra-ropa", file: "muestra-ropa.webp", format: "webp", style: "digital", expect: "Correcto · Ropa" },
      { key: "muestra-escaneo", file: "muestra-escaneo.tiff", format: "tiff", style: "scan", expect: "Revisar · lectura de baja confianza (escaneo)" },
    ],
    rejected: [{ file: "no-es-un-ticket.txt", content: "Este fichero no es un ticket: Nuvora debe rechazarlo por formato.\n", expect: "Rechazado: formato no admitido" }],
  },
  {
    dir: "pruebas-manuales",
    title: "Prueba manual",
    intro: "Un caso por comprobación. Ninguno está en la app (tras `npm run seed`): súbelos y marca cada uno.",
    samples: [
      { key: "caso-correcto", file: "caso-correcto.pdf", format: "pdf", expect: "Correcto: los productos suman el total" },
      { key: "caso-cobro-de-mas", file: "caso-cobro-de-mas.jpg", format: "jpg", style: "photo", expect: "Revisar: te cobraron 5,00 € de más. Sale en Ahorro como cobro de más" },
      { key: "caso-iva-mal", file: "caso-iva-mal.pdf", format: "pdf", expect: "Revisar: el IVA de la factura de MóvilNet no corresponde a la base" },
      { key: "caso-nif-mal", file: "caso-nif-mal.png", format: "png", style: "digital", expect: "Revisar (aviso): NIF no válido. «Está bien así» lo da por bueno" },
      { key: "caso-fecha-futura", file: "caso-fecha-futura.webp", format: "webp", style: "digital", expect: "Revisar (aviso): fecha posterior a hoy" },
      { key: "caso-sin-nif", file: "caso-sin-nif.jpg", format: "jpg", style: "photo", expect: "Correcto: ticket sin NIF; el comercio se reconoce por el nombre (Farmacia Plaza San Francisco)" },
      { key: "caso-borroso", file: "caso-borroso.tiff", format: "tiff", style: "scan", expect: "Revisar (aviso): lectura de baja confianza" },
    ],
    rejected: [{ file: "ticket-falso.pdf", content: "Texto plano con extensión .pdf: Nuvora debe rechazarlo.\n", expect: "Rechazado: no es un PDF aunque lo diga la extensión" }],
  },
];

function formatLabel(s: Sample) {
  if (s.format === "pdf") return "PDF";
  const kind = s.style === "photo" ? "foto de móvil" : s.style === "scan" ? "escaneo" : "imagen";
  return `${s.format.toUpperCase()} (${kind})`;
}

async function writeSet(set: SampleSet) {
  const out = path.join(process.cwd(), set.dir);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  console.log(`\n${set.dir}/`);

  const lines = [`# ${set.title}`, "", set.intro, "", "| ✓ | Fichero | Formato | Qué debería pasar |", "| --- | --- | --- | --- |"];
  for (const s of set.samples) {
    const t = TEMPLATES.find((x) => x.key === s.key);
    if (!t) throw new Error(`No existe la plantilla ${s.key}`);
    // El lector simulado usa la primera clave contenida en el nombre: debe ser solo la suya.
    const keys = TEMPLATES.filter((x) => s.file.toLowerCase().includes(x.key)).map((x) => x.key);
    if (keys.length !== 1) throw new Error(`«${s.file}» contiene las claves ${keys.join(", ")}; debe contener solo «${s.key}».`);

    const inv = buildDoc(t);
    const accent = categoryColor(categorize(inv.supplierName, inv.lineDescriptions));
    const bytes = s.format === "pdf" ? invoicePdf(inv, accent) : await invoiceImage(inv, accent, s.style ?? "digital", s.format);
    await writeFile(path.join(out, s.file), bytes);
    lines.push(`| ☐ | \`${s.file}\` | ${formatLabel(s)} | ${s.expect} |`);
    console.log(`  ${s.file.padEnd(36)} ${(bytes.length / 1024).toFixed(0).padStart(5)} KB  ${s.expect}`);
  }
  for (const r of set.rejected ?? []) {
    await writeFile(path.join(out, r.file), r.content);
    lines.push(`| ☐ | \`${r.file}\` | Texto | ${r.expect} |`);
    console.log(`  ${r.file.padEnd(36)}        ${r.expect}`);
  }
  lines.push("", "Subir dos veces el mismo fichero da un duplicado. Para volver a empezar: `npm run seed`.", "");
  await writeFile(path.join(out, "LEEME.md"), lines.join("\n"));
}

async function main() {
  for (const set of SETS) await writeSet(set);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
