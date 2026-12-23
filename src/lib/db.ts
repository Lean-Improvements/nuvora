/**
 * Acceso a la base de datos.
 *
 * `prisma` filtra solo por el usuario actual (ver userContext.ts): cada consulta lleva su `userId`
 * y cada alta se le asigna. Así ninguna pantalla puede leer o tocar datos de otra persona,
 * aunque se olvide de filtrar.
 *
 * `rawPrisma` no filtra: úsalo solo para las cuentas de usuario (registro, entrada) y los scripts.
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { currentUserId } from "./userContext";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const rawPrisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = rawPrisma;

/** Modelos con dueño directo (columna userId). */
const OWNED = new Set<string>([
  "Invoice",
  "Company",
  "Article",
  "Person",
  "Budget",
  "SavingsSnapshot",
  "Account",
  "Claim",
  "SubscriptionCancel",
  "Goal",
  "Income",
  "Friend",
]);

/** Modelos que son de alguien a través de su padre: relación → filtro por el dueño del padre. */
const CHILD: Record<string, string> = {
  InvoiceLine: "invoice",
  ExpenseShare: "invoice",
  Warranty: "invoice",
  GoalContribution: "goal",
  FriendPrice: "friend",
};

const WHERE_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
  "upsert",
]);

type Args = Record<string, unknown> & { where?: Record<string, unknown>; data?: unknown; create?: Record<string, unknown> };

export function scopeArgs(model: string, operation: string, args: Args | undefined, userId: string): Args {
  const a: Args = { ...(args ?? {}) };
  const owned = OWNED.has(model);
  const parent = CHILD[model];
  if (!owned && !parent) return a;
  const filter = owned ? { userId } : { [parent]: { userId } };

  if (WHERE_OPS.has(operation)) a.where = { ...(a.where ?? {}), ...filter };

  if (owned) {
    if (operation === "create") a.data = { ...(a.data as object), userId };
    if (operation === "createMany" || operation === "createManyAndReturn") {
      const data = a.data as object | object[];
      a.data = Array.isArray(data) ? data.map((d) => ({ ...d, userId })) : { ...data, userId };
    }
    if (operation === "upsert") a.create = { ...(a.create ?? {}), userId };
  }
  return a;
}

/** Clave del padre en cada modelo hijo, para comprobar que es tuyo antes de colgarle algo. */
const PARENT_KEY: Record<string, { fk: string; parent: "invoice" | "goal" | "friend" }> = {
  InvoiceLine: { fk: "invoiceId", parent: "invoice" },
  ExpenseShare: { fk: "invoiceId", parent: "invoice" },
  Warranty: { fk: "invoiceId", parent: "invoice" },
  GoalContribution: { fk: "goalId", parent: "goal" },
  FriendPrice: { fk: "friendId", parent: "friend" },
};

async function checkParents(model: string, data: unknown, userId: string) {
  const { fk, parent } = PARENT_KEY[model];
  const rows = (Array.isArray(data) ? data : [data]) as Record<string, unknown>[];
  const ids = [...new Set(rows.map((r) => r?.[fk]).filter((x): x is string => typeof x === "string"))];
  if (!ids.length) return;
  const delegate = rawPrisma[parent] as unknown as { count(a: object): Promise<number> };
  const mine = await delegate.count({ where: { id: { in: ids }, userId } });
  if (mine !== ids.length) throw new Error("No puedes añadir datos a algo que no es tuyo.");
}

export const prisma = rawPrisma.$extends({
  name: "solo-tus-datos",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        if (!OWNED.has(model) && !CHILD[model]) return query(args);
        const userId = await currentUserId();
        if (CHILD[model] && (operation === "create" || operation === "createMany")) await checkParents(model, (args as Args).data, userId);
        return query(scopeArgs(model, operation, args as Args, userId) as typeof args);
      },
    },
  },
});

export type Db = typeof prisma;
export { Prisma };
