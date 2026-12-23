/**
 * Vuelve a cargar solo el histórico de gastos, sin borrar lo demás: `npm run seed:historico`.
 * Sustituye el histórico anterior. Los repartos del histórico se pierden (los pone `npm run seed`).
 */
import { prisma } from "../src/lib/db";
import { DEMO_USER } from "../src/lib/demoUser";
import { runAsUser } from "../src/lib/userContext";
import { recalculateSavings } from "../src/lib/savings";
import { formatCents } from "../src/lib/domain/validation";
import { loadPurchaseHistory } from "./history";

async function main() {
  await loadPurchaseHistory();
  const s = await recalculateSavings("seed", "al cargar el histórico de gastos");
  console.log(`Ahorro: ${formatCents(s.report.yearly)} al año + ${formatCents(s.report.once)} a reclamar (${s.report.opportunities.length} oportunidades)`);
}

runAsUser(DEMO_USER.id, main)
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
