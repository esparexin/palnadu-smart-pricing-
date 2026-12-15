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

export async function submitQuotationEnquiry(
  db: DbExecutor,
  input: CustomerEnquiryCreate,
): Promise<QuotationEnquirySubmissionResult> {
  const execute = async (tx: DbExecutor): Promise<QuotationEnquirySubmissionResult> => {
    const cleanIdempotencyKey = input.idempotencyKey?.trim() || null;
    if (cleanIdempotencyKey) {
      const [existing] = await tx
        .select()
        .from(quotationRequests)
        .where(eq(quotationRequests.idempotencyKey, cleanIdempotencyKey))
        .limit(1);

      if (existing) {
        return { quotation: existing, isReplay: true };
      }
    }

    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const productRows = await tx
      .select()
      .from(products)
      .where(and(inArray(products.id, productIds), eq(products.status, 'published')));

    const productMap = new Map(productRows.map((p) => [p.id, p]));

    const variantIds = input.items.map((i) => i.variantId).filter(Boolean) as string[];
    const variantRows =
      variantIds.length > 0
        ? await tx.select().from(productVariants).where(inArray(productVariants.id, variantIds))
        : [];
    const variantMap = new Map(variantRows.map((v) => [v.id, v]));

    const calculatedLines = calculateQuotationLines(input.items, productMap, variantMap);

    const subtotalPaise = calculatedLines.reduce((acc, l) => acc + l.lineTotalPaise, 0);
    const discountTotalPaise = calculatedLines.reduce(
      (acc, l) => acc + l.discountAmountPaise * l.quantity,
      0,
    );
    // Authoritative financial rule: discountTotalPaise is informational only, NEVER deducted again
    const grandTotalPaise = subtotalPaise;

    const [created] = await tx
      .insert(quotationRequests)
      .values({
        referenceNumber: generateReferenceNumber(),
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail?.trim() || null,
        customerPhone: input.customerPhone?.trim() || null,
        customerNotes: input.customerNotes?.trim() || null,
        status: 'submitted',
        idempotencyKey: cleanIdempotencyKey,
        subtotalPaise,
        discountTotalPaise,
        grandTotalPaise,
      })
      .onConflictDoNothing()
      .returning();

    if (!created) {
      if (cleanIdempotencyKey) {
        const [existing] = await tx
          .select()
          .from(quotationRequests)
          .where(eq(quotationRequests.idempotencyKey, cleanIdempotencyKey))
          .limit(1);

        if (existing) return { quotation: existing, isReplay: true };
      }
      throw new Error('Concurrent quotation submission failed to resolve existing record');
    }

    await tx.insert(quotationItems).values(
      calculatedLines.map((line) => ({
        ...line,
        quotationId: created.id,
      })),
    );

    return { quotation: created, isReplay: false };
  };

  if ('transaction' in db && typeof db.transaction === 'function') {
    return await db.transaction((tx) => execute(tx as DbExecutor));
  }

  return await execute(db);
}

export async function createQuotationEnquiry(
  db: DbExecutor,
  input: CustomerEnquiryCreate,
): Promise<typeof quotationRequests.$inferSelect> {
  const { quotation } = await submitQuotationEnquiry(db, input);
  return quotation;
}
