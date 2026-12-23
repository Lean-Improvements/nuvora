import type { Article } from "@prisma/client";
import { prisma } from "./db";
import { currentUserId } from "./userContext";
import { articleMatchKey, articleNameFromLine, validateArticle, type ArticleField, type ArticleInput } from "./domain/article";
import { fillEmpty } from "./domain/party";

/** Productos que compras: se reconocen por comercio + referencia o nombre. */

export type ArticleSource = "manual" | "invoice";

export class ArticleValidationError extends Error {
  constructor(readonly errors: Partial<Record<ArticleField, string>>) {
    super(Object.values(errors)[0] ?? "Datos no válidos.");
  }
}

export interface SyncResult {
  linked: number;
  created: number;
  /** Líneas sin producto que quedan por dar de alta. */
  pending: number;
}

/**
 * Vincula las líneas de un gasto con sus productos y actualiza el último precio pagado.
 * Con `autoCreate`, da de alta los productos que no existan.
 */
export async function syncInvoiceArticles(invoiceId: string, { autoCreate }: { autoCreate: boolean }): Promise<SyncResult> {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { lines: { orderBy: { position: "asc" } } } });
  const result: SyncResult = { linked: 0, created: 0, pending: 0 };
  for (const line of inv.lines) {
    if (line.articleId) continue;
    const matchKey = articleMatchKey(inv.supplierKey, line.code, line.description);
    let article = await prisma.article.findFirst({ where: { matchKey } });
    if (!article && !autoCreate) {
      result.pending++;
      continue;
    }
    if (!article) {
      article = await prisma.article.create({
        data: { userId: await currentUserId(), 
          matchKey,
          code: line.code,
          name: articleNameFromLine(line.description),
          unit: line.unit,
          unitPrice: line.unitPrice,
          category: inv.category,
          merchantKey: inv.supplierKey,
          supplierId: inv.supplierId,
          lastPurchasedAt: inv.issueDate,
          source: "invoice",
        },
      });
      result.created++;
    } else {
      result.linked++;
      // El precio de referencia es el de la compra más reciente.
      const newer = inv.issueDate && (!article.lastPurchasedAt || inv.issueDate >= article.lastPurchasedAt);
      if (newer && line.unitPrice != null) {
        await prisma.article.update({ where: { id: article.id }, data: { unitPrice: line.unitPrice, lastPurchasedAt: inv.issueDate } });
      }
    }
    await prisma.invoiceLine.update({ where: { id: line.id }, data: { articleId: article.id } });
  }
  return result;
}

/** Da de alta los productos de todas las líneas que aún no tienen. */
export async function createAllPendingArticles(): Promise<number> {
  const invoices = await prisma.invoice.findMany({
    where: { lines: { some: { articleId: null } }, status: { not: "DUPLICATE" } },
    select: { id: true },
    orderBy: { issueDate: "asc" },
  });
  let created = 0;
  for (const { id } of invoices) created += (await syncInvoiceArticles(id, { autoCreate: true })).created;
  return created;
}

export interface ArticleUpsertResult {
  article: Article;
  created: boolean;
  filled: string[];
}

async function supplierIdFor(key: string | null): Promise<string | null> {
  if (!key) return null;
  return (await prisma.company.findFirst({ where: { key }, select: { id: true } }))?.id ?? null;
}

/** Alta de un producto. Si ya existe (mismo comercio y referencia o nombre), completa los campos vacíos. */
export async function upsertArticle(input: Partial<ArticleInput>, source: ArticleSource): Promise<ArticleUpsertResult> {
  const { data, errors } = validateArticle(input);
  if (Object.keys(errors).length) throw new ArticleValidationError(errors);
  const matchKey = articleMatchKey(data.merchantKey, data.code, data.name);
  const existing = await prisma.article.findFirst({ where: { matchKey } });
  const supplierId = await supplierIdFor(data.merchantKey);
  if (existing) {
    const changes: Record<string, unknown> = fillEmpty(existing, { ...data, supplierId });
    const article = Object.keys(changes).length ? await prisma.article.update({ where: { id: existing.id }, data: changes }) : existing;
    return { article, created: false, filled: Object.keys(changes) };
  }
  const article = await prisma.article.create({ data: { userId: await currentUserId(),  ...data, matchKey, supplierId, source } });
  return { article, created: true, filled: [] };
}

export async function updateArticle(id: string, input: Partial<ArticleInput>): Promise<Article> {
  const { data, errors } = validateArticle(input);
  if (Object.keys(errors).length) throw new ArticleValidationError(errors);
  const matchKey = articleMatchKey(data.merchantKey, data.code, data.name);
  const clash = await prisma.article.findFirst({ where: { matchKey } });
  if (clash && clash.id !== id) throw new ArticleValidationError({ name: `Ya existe «${clash.name}» en ese comercio.` });
  return prisma.article.update({ where: { id }, data: { ...data, matchKey, supplierId: await supplierIdFor(data.merchantKey) } });
}

/** Borra el producto. Las líneas de los tickets se conservan, solo dejan de estar vinculadas. */
export async function deleteArticle(id: string): Promise<void> {
  await prisma.article.delete({ where: { id } });
}

export interface PendingArticle {
  matchKey: string;
  name: string;
  unit: string;
  unitPrice: number | null;
  supplierName: string | null;
  lineCount: number;
  invoiceId: string;
}

/** Productos que aparecen en tickets y no están dados de alta. */
export async function pendingArticles(): Promise<PendingArticle[]> {
  const lines = await prisma.invoiceLine.findMany({
    where: { articleId: null, invoice: { status: { not: "DUPLICATE" } } },
    include: { invoice: { select: { id: true, supplierKey: true, supplierName: true } } },
    orderBy: { invoice: { issueDate: "desc" } },
  });
  const groups = new Map<string, PendingArticle>();
  for (const l of lines) {
    const matchKey = articleMatchKey(l.invoice.supplierKey, l.code, l.description);
    const g = groups.get(matchKey);
    if (g) g.lineCount++;
    else
      groups.set(matchKey, {
        matchKey,
        name: articleNameFromLine(l.description),
        unit: l.unit,
        unitPrice: l.unitPrice,
        supplierName: l.invoice.supplierName,
        lineCount: 1,
        invoiceId: l.invoice.id,
      });
  }
  return [...groups.values()];
}
