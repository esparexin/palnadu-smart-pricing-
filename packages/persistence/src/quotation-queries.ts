import { and, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import type {
  AdminQuotationDetail,
  AdminQuotationListQuery,
  CompanyProfile,
  EmailDeliveryStatus,
  QuotationDeliveryStatus,
  QuotationLineItemDto,
  QuotationStatus,
} from '@palnadu/contracts';
import { canTransitionQuotation } from '@palnadu/contracts';
import { getCompanyProfile } from './company-settings.js';
import type { DbExecutor } from './client.js';
import { quotationItems, quotationRequests } from './schema.js';

export function toQuotationDetail(
  quotation: typeof quotationRequests.$inferSelect,
  itemRows: (typeof quotationItems.$inferSelect)[],
): AdminQuotationDetail {
  const items: QuotationLineItemDto[] = itemRows.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.productName,
    productSlug: item.productSlug,
    variantId: item.variantId,
    variantModel: item.variantModel,
    sku: item.sku,
    unit: item.unit,
    quantity: item.quantity,
    mrpPaise: item.mrpPaise,
    offerPricePaise: item.offerPricePaise,
    discountType: item.discountType as QuotationLineItemDto['discountType'],
    discountValue: item.discountValue,
    discountAmountPaise: item.discountAmountPaise,
    finalUnitPricePaise: item.finalUnitPricePaise,
    lineTotalPaise: item.lineTotalPaise,
  }));

  return {
    id: quotation.id,
    referenceNumber: quotation.referenceNumber,
    customerName: quotation.customerName,
    customerEmail: quotation.customerEmail,
    customerPhone: quotation.customerPhone,
    customerNotes: quotation.customerNotes,
    status: quotation.status as QuotationStatus,
    deliveryStatus: (quotation.deliveryStatus ?? 'not_applicable') as QuotationDeliveryStatus,
    deliveryProviderId: quotation.deliveryProviderId ?? null,
    deliveryError: quotation.deliveryError ?? null,
    deliveryAttempts: quotation.deliveryAttempts ?? 0,
    lastDeliveryAttemptAt: quotation.lastDeliveryAttemptAt?.toISOString() ?? null,
    emailDeliveryStatus: (quotation.emailDeliveryStatus ?? 'not_applicable') as EmailDeliveryStatus,
    emailDeliveryError: quotation.emailDeliveryError ?? null,
    emailVerifiedAt: quotation.emailVerifiedAt?.toISOString() ?? null,
    subtotalPaise: quotation.subtotalPaise,
    discountTotalPaise: quotation.discountTotalPaise,
    grandTotalPaise: quotation.grandTotalPaise,
    items,
    companySnapshot: (quotation.companySnapshot as CompanyProfile | null) ?? null,
    createdAt: quotation.createdAt.toISOString(),
    updatedAt: quotation.updatedAt.toISOString(),
  };
}

export async function findQuotationById(
  db: DbExecutor,
  id: string,
): Promise<AdminQuotationDetail | null> {
  const [quotation] = await db
    .select()
    .from(quotationRequests)
    .where(eq(quotationRequests.id, id))
    .limit(1);
  if (!quotation) return null;

  const itemRows = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, id))
    .orderBy(quotationItems.createdAt);

  return toQuotationDetail(quotation, itemRows);
}

export async function listQuotations(
  db: DbExecutor,
  query: AdminQuotationListQuery,
): Promise<{ items: AdminQuotationDetail[]; total: number }> {
  const { limit, offset, q, status } = query;
  const conditions = [];

  if (status) conditions.push(eq(quotationRequests.status, status));
  if (q) {
    const term = `%${q.trim()}%`;
    conditions.push(
      or(
        ilike(quotationRequests.referenceNumber, term),
        ilike(quotationRequests.customerName, term),
        ilike(quotationRequests.customerPhone, term),
        ilike(quotationRequests.customerEmail, term),
      ),
    );
  }

  const filter = conditions.length > 0 ? and(...conditions) : undefined;
  const [requestRows, totalResult] = await Promise.all([
    db
      .select()
      .from(quotationRequests)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(quotationRequests.createdAt)),
    db.select({ count: count() }).from(quotationRequests).where(filter),
  ]);

  const total = totalResult[0]?.count ?? 0;
  if (requestRows.length === 0) return { items: [], total };

  const quotationIds = requestRows.map((r) => r.id);
  const allItems = await db
    .select()
    .from(quotationItems)
    .where(inArray(quotationItems.quotationId, quotationIds))
    .orderBy(quotationItems.createdAt);

  const itemsByQuotation = new Map<string, (typeof quotationItems.$inferSelect)[]>();
  for (const item of allItems) {
    const group = itemsByQuotation.get(item.quotationId);
    if (group) {
      group.push(item);
    } else {
      itemsByQuotation.set(item.quotationId, [item]);
    }
  }

  const items = requestRows.map((row) =>
    toQuotationDetail(row, itemsByQuotation.get(row.id) ?? []),
  );
  return { items, total };
}

export async function updateQuotationStatus(
  db: DbExecutor,
  id: string,
  status: QuotationStatus,
): Promise<AdminQuotationDetail | null> {
  const [current] = await db
    .select()
    .from(quotationRequests)
    .where(eq(quotationRequests.id, id))
    .limit(1);
  if (!current) return null;

  if (current.status === status) return findQuotationById(db, id);
  if (!canTransitionQuotation(current.status as QuotationStatus, status)) {
    throw Object.assign(new Error('Quotation status transition is not allowed'), {
      statusCode: 409,
      code: 'INVALID_QUOTATION_TRANSITION',
    });
  }

  let snapshot = current.companySnapshot;
  if (status === 'issued' && !snapshot) {
    snapshot = await getCompanyProfile(db);
  }

  const [updated] = await db
    .update(quotationRequests)
    .set({ status, companySnapshot: snapshot, updatedAt: new Date() })
    .where(and(eq(quotationRequests.id, id), eq(quotationRequests.status, current.status)))
    .returning();

  if (!updated)
    throw Object.assign(new Error('Quotation changed concurrently'), {
      statusCode: 409,
      code: 'QUOTATION_CONFLICT',
    });
  return findQuotationById(db, id);
}
