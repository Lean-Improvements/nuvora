"use server";

import { revalidatePath } from "next/cache";
import { recalculateSavings } from "@/lib/savings";

export interface RecalcResult {
  ok: boolean;
  message: string;
}

/** Botón «Recalcular» de la sección Ahorro. */
export async function recalculateSavingsAction(): Promise<RecalcResult> {
  try {
    const s = await recalculateSavings("manual", "recalculado a mano");
    revalidatePath("/ahorro");
    revalidatePath("/");
    const d = s.delta;
    const changed = d && (d.yearly !== 0 || d.once !== 0);
    return { ok: true, message: changed ? "Recalculado: hay cambios." : "Recalculado: sin cambios desde el cálculo anterior." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No se pudo recalcular." };
  }
}
