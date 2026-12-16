import { and, eq, inArray } from 'drizzle-orm';
import type { CustomerEnquiryCreate } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { calculateQuotationLines, generateReferenceNumber } from './quotation-calculation.js';
import { products, productVariants, quotationItems, quotationRequests } from './schema.js';

export { generateReferenceNumber };
export { findQuotationById, listQuotations, updateQuotationStatus } from './quotation-queries.js';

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

function buildQuotationInsertValues(
  shopId: string,
  input: CustomerEnquiryCreate,
  cleanKey: string | null,
  subtotalPaise: number,
  discountTotalPaise: number,
  options?: SubmitQuotationOptions,
) {
  return {
    shopId,
    referenceNumber: generateReferenceNumber(),
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail?.trim() || null,
    customerPhone: input.customerPhone?.trim() || null,
    customerNotes: input.customerNotes?.trim() || null,
    guestSessionId: options?.guestSessionId ?? null,
    status: 'submitted',
    idempotencyKey: cleanKey,
    subtotalPaise,
    discountTotalPaise,
    grandTotalPaise: subtotalPaise,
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

    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const productRows = await tx
      .select()
      .from(products)
      .where(
        and(
          eq(products.shopId, shopId),
          inArray(products.id, productIds),
          eq(products.status, 'published'),
        ),
      );
    const productMap = new Map(productRows.map((p) => [p.id, p]));

    const variantIds = input.items.map((i) => i.variantId).filter(Boolean) as string[];
    const variantRows =
      variantIds.length > 0
        ? await tx
            .select()
            .from(productVariants)
            .where(and(eq(productVariants.shopId, shopId), inArray(productVariants.id, variantIds)))
        : [];
    const variantMap = new Map(variantRows.map((v) => [v.id, v]));

    const calculatedLines = calculateQuotationLines(input.items, productMap, variantMap);
    const subtotalPaise = calculatedLines.reduce((acc, l) => acc + l.lineTotalPaise, 0);
    const discountTotalPaise = calculatedLines.reduce(
      (acc, l) => acc + l.discountAmountPaise * l.quantity,
      0,
    );

    const [created] = await tx
      .insert(quotationRequests)
      .values(
        buildQuotationInsertValues(
          shopId,
          input,
          cleanKey,
          subtotalPaise,
          discountTotalPaise,
          options,
        ),
      )
      .onConflictDoNothing()
      .returning();

    if (!created) {
      const concurrent = await resolveIdempotentReplay(tx, shopId, cleanKey);
      if (concurrent) return concurrent;
      throw new Error('Concurrent quotation submission failed to resolve existing record');
    }

    await tx
      .insert(quotationItems)
      .values(calculatedLines.map((line) => ({ ...line, quotationId: created.id })));
    return { quotation: created, isReplay: false };
  };

  if ('transaction' in db && typeof db.transaction === 'function') {
    return db.transaction((tx) => execute(tx as DbExecutor));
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
