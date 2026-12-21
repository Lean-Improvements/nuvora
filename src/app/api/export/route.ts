import { exportAll } from "@/lib/premium";

export const dynamic = "force-dynamic";

/** Todos tus datos en un JSON, para llevártelos cuando quieras. */
export async function GET() {
  const data = await exportAll();
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nuvora-mis-datos-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
