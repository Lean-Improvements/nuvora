import { NextResponse } from "next/server";
import { latestSavingsStamp } from "@/lib/savings";

export const dynamic = "force-dynamic";

/** Marca del último cálculo de ahorro. La página abierta la consulta para saber si hay uno nuevo. */
export async function GET() {
  return NextResponse.json(await latestSavingsStamp(), { headers: { "Cache-Control": "no-store" } });
}
