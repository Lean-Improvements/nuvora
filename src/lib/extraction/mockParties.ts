import { createHash } from "node:crypto";
import { spanishIban } from "../domain/iban";
import type { PartyDetails } from "../domain/party";
import { isValidSpanishTaxId } from "../domain/taxId";

/**
 * Comercios ficticios para los datos de ejemplo. Ninguno es una marca real: los tickets
 * generados no deben poder confundirse con documentos de empresas existentes.
 * Datos deterministas: el mismo comercio siempre tiene la misma dirección y teléfono.
 */

/** CIF válido a partir de su letra y 7 cifras (calcula el dígito de control). */
export function validCif(letter: string, digits: string): string {
  for (const c of "0123456789ABCDEFGHIJ") if (isValidSpanishTaxId(`${letter}${digits}${c}`)) return `${letter}${digits}${c}`;
  throw new Error(`Sin dígito de control para ${letter}${digits}`);
}

export interface Merchant {
  name: string;
  /** Muchos tickets no traen NIF: entonces el comercio se reconoce por su nombre. */
  taxId: string | null;
  /** Las compañías de recibos cobran por domiciliación: su factura lleva IBAN. */
  bills?: boolean;
  /** Envía factura (por email) aunque se pague con tarjeta: suscripciones digitales. */
  invoices?: boolean;
  address?: string;
  postalCode?: string;
  phone?: string;
  email?: string | null;
  web?: string;
}

export const MERCHANTS = {
  superahorro: { name: "SuperAhorro Delicias", taxId: validCif("B", "5010101"), address: "Avenida de Madrid, 112", postalCode: "50017", web: "superahorro.example" },
  frescomarket: { name: "FrescoMarket Actur", taxId: validCif("B", "5020202"), address: "Calle Pablo Ruiz Picasso, 40", postalCode: "50018", web: "frescomarket.example" },
  gasolinera: { name: "Estación de Servicio Cierzo", taxId: validCif("B", "5030303"), address: "Carretera de Logroño, km 3", postalCode: "50011" },
  farmacia: { name: "Farmacia Plaza San Francisco", taxId: null, address: "Plaza San Francisco, 9", postalCode: "50009" },
  taberna: { name: "Taberna El Cierzo", taxId: validCif("B", "5040404"), address: "Calle Estébanes, 6", postalCode: "50003" },
  pizzeria: { name: "Pizzería Bella Ebro", taxId: validCif("B", "5014141"), address: "Paseo de la Ribera, 21", postalCode: "50014" },
  asador: { name: "Asador La Romareda", taxId: validCif("B", "5015151"), address: "Calle Asín y Palacios, 15", postalCode: "50009" },
  luz: { name: "Luz Aragón Energía S.A.", taxId: validCif("A", "5050505"), bills: true, address: "Paseo de la Constitución, 30", postalCode: "50008", web: "luzaragon.example" },
  alquiler: { name: "Inmuebles Delicias Gestión S.L.", taxId: validCif("B", "5019292"), bills: true, address: "Avenida de Navarra, 61", postalCode: "50010" },
  aguas: { name: "Aguas del Ebro Servicios S.A.", taxId: validCif("A", "5016161"), bills: true, address: "Vía Hispanidad, 20", postalCode: "50009", web: "aguasebro.example" },
  movil: { name: "MóvilNet Telecom S.L.", taxId: validCif("B", "5060606"), bills: true, address: "Calle Bilbao, 2", postalCode: "50004", web: "movilnet.example" },
  streamflix: { name: "StreamFlix Iberia S.L.", taxId: validCif("B", "5070707"), invoices: true, web: "streamflix.example" },
  cinemax: { name: "CineMax+ España S.L.", taxId: validCif("B", "5080808"), invoices: true, web: "cinemaxplus.example" },
  sonicmusic: { name: "SonicMusic Spain S.L.", taxId: validCif("B", "5090909"), invoices: true, web: "sonicmusic.example" },
  gym: { name: "GymFit Romareda S.L.", taxId: validCif("B", "5011111"), bills: true, address: "Calle Duquesa Villahermosa, 40", postalCode: "50009" },
  seguro: { name: "VidaPlus Seguros S.A.", taxId: validCif("A", "5012121"), bills: true, web: "vidaplus.example" },
  ropa: { name: "Moda Urbana Independencia", taxId: validCif("B", "5013131"), address: "Paseo de la Independencia, 24", postalCode: "50004" },
  cine: { name: "Cines Palafox Ocio S.L.", taxId: validCif("B", "5017171"), address: "Paseo de la Independencia, 12", postalCode: "50004" },
  parking: { name: "Parking Plaza Aragón", taxId: validCif("B", "5018181"), address: "Plaza de Aragón, s/n", postalCode: "50004" },
  libreria: { name: "Librería Gaudí", taxId: validCif("B", "5019191"), address: "Calle Gil de Jasa, 7", postalCode: "50006" },
  electro: { name: "ElectroCierzo", taxId: validCif("B", "5021212"), address: "Avenida de Navarra, 80", postalCode: "50010", web: "electrocierzo.example" },
  fundacion: { name: "Fundación Ebro Solidario", taxId: validCif("G", "5022323"), bills: true, address: "Calle Predicadores, 18", postalCode: "50003", web: "ebrosolidario.example" },
  lectorplus: { name: "LectorPlus Digital S.L.", taxId: validCif("B", "5023434"), invoices: true, web: "lectorplus.example" },
} satisfies Record<string, Merchant>;

export type MerchantId = keyof typeof MERCHANTS;

/** Titular de las facturas de suministros (ficticio). */
export const HOLDER = { name: "Alex García López", address: "Calle Ejemplo, 1, 3.º B · 50017 Zaragoza" };

const BANKS = ["2100", "0049", "0182", "2085", "0081", "3191"];

/** Datos de contacto del comercio tal como aparecen en su ticket o factura. */
export function merchantDetails(m: Merchant, overrides: Partial<PartyDetails> = {}): PartyDetails {
  const h = createHash("sha256").update(m.taxId ?? m.name).digest();
  return {
    address: m.address ?? null,
    postalCode: m.postalCode ?? null,
    city: m.address ? "Zaragoza" : null,
    email: m.email ?? (m.web ? `clientes@${m.web}` : null),
    phone: m.phone ?? `976 ${String((h.readUInt16BE(0) % 900) + 100)} ${String((h.readUInt16BE(2) % 900) + 100)}`,
    // Solo las facturas domiciliadas muestran el IBAN de la compañía.
    iban: m.bills ? spanishIban(BANKS[h[4] % BANKS.length], String((h.readUInt16BE(5) % 9000) + 1000), String(h.readUInt32BE(7)).padStart(10, "0").slice(-10)) : null,
    ...overrides,
  };
}
