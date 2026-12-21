import { and, eq, inArray } from 'drizzle-orm';
import type { CustomerEnquiryCreate } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { getCompanyProfile } from './company-settings.js';
import {
  calculateQuotationLines,
  generateReferenceNumber,
  sumQuotedTotals,
} from './quotation-calculation.js';
import { recordQuotationRevision } from './quotation-revisions.js';
import { products, productVariants, quotationItems, quotationRequests, shops } from './schema.js';

export { generateReferenceNumber };
export {
  findQuotationById,
  listQuotations,
  updatePendingQuotationItems,
  updateQuotationStatus,
} from './quotation-queries.js';

export interface QuotationEnquirySubmissionResult {
  quotation: typeof quotationRequests.$inferSelect;
  isReplay: boolean;
}

export interface SubmitQuotationOptions {
  guestSessionId?: string | null;
}

async function resolveIdempotentReplay(
  tx: DbExecutor,
  shopId: string,
  key: string | null,
): Promise<QuotationEnquirySubmissionResult | null> {
  if (!key) return null;
  const [existing] = await tx
    .select()
    .from(quotationRequests)
    .where(and(eq(quotationRequests.shopId, shopId), eq(quotationRequests.idempotencyKey, key)))
    .limit(1);
  return existing ? { quotation: existing, isReplay: true } : null;
}

async function loadEnquiryLookups(
  tx: DbExecutor,
  shopId: string,
  items: CustomerEnquiryCreate['items'],
) {
  const catalogueItems = items.filter(
    (i): i is Extract<CustomerEnquiryCreate['items'][number], { productId: string }> =>
      i.itemType !== 'unlisted' && 'productId' in i,
  );
  const productIds = [...new Set(catalogueItems.map((i) => i.productId))];
  const variantIds = catalogueItems.map((i) => i.variantId).filter(Boolean) as string[];

  const [productRows, variantRows, shopRows] = await Promise.all([
    productIds.length > 0
      ? tx
          .select()
          .from(products)
          .where(
            and(
              eq(products.shopId, shopId),
              inArray(products.id, productIds),
              eq(products.status, 'published'),
            ),
          )
      : Promise.resolve([]),
    variantIds.length > 0
      ? tx
          .select()
          .from(productVariants)
          .where(and(eq(productVariants.shopId, shopId), inArray(productVariants.id, variantIds)))
      : Promise.resolve([]),
    tx.select().from(shops).where(eq(shops.id, shopId)),
  ]);

  return {
    productMap: new Map(productRows.map((p) => [p.id, p])),
    variantMap: new Map(variantRows.map((v) => [v.id, v])),
    shopRow: shopRows[0] ?? null,
  };
}

function buildEnquiryInsert(params: {
  shopId: string;
  input: CustomerEnquiryCreate;
  cleanKey: string | null;
  shouldAutoIssue: boolean;
  responseTimeframe: string | null;
  companySnapshot: unknown;
  totals: { subtotalPaise: number; discountTotalPaise: number; grandTotalPaise: number };
  guestSessionId?: string | null;
}) {
  const { input, cleanKey, shouldAutoIssue, totals } = params;
  return {
    shopId: params.shopId,
    referenceNumber: generateReferenceNumber(),
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail?.trim() || null,
    customerPhone: input.customerPhone?.trim() || null,
    customerAddress: input.customerAddress ?? null,
    customerNotes: input.customerNotes?.trim() || null,
    guestSessionId: params.guestSessionId ?? null,
    status: shouldAutoIssue ? 'issued' : 'submitted',
    revisionNumber: shouldAutoIssue ? 1 : 0,
    expectedResponseText: params.responseTimeframe,
    companySnapshot: params.companySnapshot,
    idempotencyKey: cleanKey,
    ...totals,
  };
}

export async function submitQuotationEnquiry(
  db: DbExecutor,
  shopId: string,
  input: CustomerEnquiryCreate,
  options?: SubmitQuotationOptions,
): Promise<QuotationEnquirySubmissionResult> {
  const execute = async (tx: DbExecutor): Promise<QuotationEnquirySubmissionResult> => {
    const cleanKey = input.idempotencyKey?.trim() || null;
    const replay = await resolveIdempotentReplay(tx, shopId, cleanKey);
    if (replay) return replay;

    const { productMap, variantMap, shopRow } = await loadEnquiryLookups(tx, shopId, input.items);
    const calculatedLines = calculateQuotationLines(input.items, productMap, variantMap);
    const totals = sumQuotedTotals(calculatedLines);
    const shouldAutoIssue =
      Boolean(shopRow?.autoIssueQuotations) &&
      calculatedLines.some((l) => l.pricingStatus === 'quoted');
    const companySnapshot = shouldAutoIssue ? await getCompanyProfile(tx, shopId) : null;

    const [created] = await tx
      .insert(quotationRequests)
      .values(
        buildEnquiryInsert({
          shopId,
          input,
          cleanKey,
          shouldAutoIssue,
          responseTimeframe: shopRow?.responseTimeframe ?? null,
          companySnapshot,
          totals,
          guestSessionId: options?.guestSessionId,
        }),
      )
      .onConflictDoNothing()
      .returning();

    if (!created) {
      const concurrent = await resolveIdempotentReplay(tx, shopId, cleanKey);
      if (concurrent) return concurrent;
      throw new Error('Concurrent quotation submission failed to resolve existing record');
    }

    const insertedItems = await tx
      .insert(quotationItems)
      .values(calculatedLines.map((line) => ({ quotationId: created.id, ...line })))
      .returning();

    if (shouldAutoIssue) await recordQuotationRevision(tx, created, insertedItems);
    return { quotation: created, isReplay: false };
  };

  if ('transaction' in db && typeof db.transaction === 'function') {
    return db.transaction(execute);
  }
  return execute(db);
}

export async function createQuotationEnquiry(
  db: DbExecutor,
  shopId: string,
  input: CustomerEnquiryCreate,
): Promise<typeof quotationRequests.$inferSelect> {
  const { quotation } = await submitQuotationEnquiry(db, shopId, input);
  return quotation;
}
