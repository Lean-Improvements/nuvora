import type { InvoiceExtractor } from "../domain/types";
import { MockExtractor } from "./mockExtractor";

/**
 * Devuelve el extractor configurado con NUVORA_EXTRACTOR.
 * De momento solo existe "mock"; aquí se añadirán "claude", "azure", etc.
 */
export function getExtractor(): InvoiceExtractor {
  const name = process.env.NUVORA_EXTRACTOR ?? "mock";
  switch (name) {
    case "mock":
      return new MockExtractor();
    default:
      throw new Error(`Extractor desconocido: ${name}`);
  }
}
