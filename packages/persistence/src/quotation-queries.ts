import { and, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import {
  canTransitionQuotation,
  nullToUndefined,
  omitUndefined,
  type AdminQuotationDetail,
  type AdminQuotationItemsResolve,
  type AdminQuotationListQuery,
  type CompanyProfile,
  type QuotationDeliveryStatus,
  type QuotationRevisionDto,
  type QuotationStatus,
} from '@palnadu/contracts';
import { getCompanyProfile } from './company-settings.js';
import type { DbExecutor } from './client.js';
import {
  listQuotationRevisions,
  recordQuotationRevision,
  resolveQuotationItems,
  serializeQuotationItem,
} from './quotation-revisions.js';
import { quotationItems, quotationRequests } from './schema.js';

export function toQuotationDetail(
  quotation: typeof quotationRequests.$inferSelect,
  itemRows: (typeof quotationItems.$inferSelect)[],
  revisions?: QuotationRevisionDto[],
): AdminQuotationDetail {
  return omitUndefined({
    id: quotation.id,
    referenceNumber: quotation.referenceNumber,
    customerName: quotation.customerName,
    customerEmail: quotation.customerEmail,
    customerPhone: quotation.customerPhone,
    customerAddress: quotation.customerAddress ?? null,
    customerNotes: quotation.customerNotes,
    status: quotation.status as QuotationStatus,
    revisionNumber: quotation.revisionNumber ?? 0,
    expectedResponseText: quotation.expectedResponseText ?? null,
    deliveryStatus: (quotation.deliveryStatus ?? 'not_applicable') as QuotationDeliveryStatus,
    deliveryProviderId: quotation.deliveryProviderId ?? null,
    deliveryError: quotation.deliveryError ?? null,
    deliveryAttempts: quotation.deliveryAttempts ?? 0,
    lastDeliveryAttemptAt: quotation.lastDeliveryAttemptAt?.toISOString() ?? null,
    subtotalPaise: quotation.subtotalPaise,
    discountTotalPaise: quotation.discountTotalPaise,
    grandTotalPaise: quotation.grandTotalPaise,
    items: itemRows.map(serializeQuotationItem),
    revisions: nullToUndefined(revisions),
    companySnapshot: (quotation.companySnapshot as CompanyProfile | null) ?? null,
    createdAt: quotation.createdAt.toISOString(),
    updatedAt: quotation.updatedAt.toISOString(),
  }) as AdminQuotationDetail;
}

export async function findQuotationById(
  db: DbExecutor,
  shopId: string,
  id: string,
): Promise<AdminQuotationDetail | null> {
  const [quotation] = await db
    .select()
    .from(quotationRequests)
    .where(and(eq(quotationRequests.id, id), eq(quotationRequests.shopId, shopId)))
    .limit(1);
  if (!quotation) return null;

  const [itemRows, revisions] = await Promise.all([
    db
      .select()
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, id))
      .orderBy(quotationItems.createdAt),
    listQuotationRevisions(db, shopId, id),
  ]);

  return toQuotationDetail(quotation, itemRows, revisions);
}

export async function listQuotations(
  db: DbExecutor,
  shopId: string,
  query: AdminQuotationListQuery,
): Promise<{ items: AdminQuotationDetail[]; total: number }> {
  const { limit, offset, q, status } = query;
  const conditions = [eq(quotationRequests.shopId, shopId)];

  if (status) conditions.push(eq(quotationRequests.status, status));
  if (q) {
    const term = `%${q.trim()}%`;
    const search = or(
      ilike(quotationRequests.referenceNumber, term),
      ilike(quotationRequests.customerName, term),
      ilike(quotationRequests.customerPhone, term),
      ilike(quotationRequests.customerEmail, term),
    );
    if (search) conditions.push(search);
  }

  const filter = and(...conditions);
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

  const itemsByQ = new Map<string, (typeof quotationItems.$inferSelect)[]>();
  for (const item of allItems) {
    const list = itemsByQ.get(item.quotationId);
    if (list) list.push(item);
    else itemsByQ.set(item.quotationId, [item]);
  }

  return {
    items: requestRows.map((row) => toQuotationDetail(row, itemsByQ.get(row.id) ?? [])),
    total,
  };
}

export async function updateQuotationStatus(
  db: DbExecutor,
  shopId: string,
  id: string,
  status: QuotationStatus,
): Promise<AdminQuotationDetail | null> {
  const [current] = await db
    .select()
    .from(quotationRequests)
    .where(and(eq(quotationRequests.id, id), eq(quotationRequests.shopId, shopId)))
    .limit(1);
  if (!current) return null;

  if (current.status === status) return findQuotationById(db, shopId, id);
  if (!canTransitionQuotation(current.status as QuotationStatus, status)) {
    throw Object.assign(new Error('Quotation status transition is not allowed'), {
      statusCode: 409,
      code: 'INVALID_QUOTATION_TRANSITION',
    });
  }

  let snapshot = current.companySnapshot;
  let revisionNumber = current.revisionNumber;
  if (status === 'issued') {
    if (!snapshot) snapshot = await getCompanyProfile(db, shopId);
    revisionNumber = Math.max(1, current.revisionNumber);
  }

  const [updated] = await db
    .update(quotationRequests)
    .set({ status, revisionNumber, companySnapshot: snapshot, updatedAt: new Date() })
    .where(
      and(
        eq(quotationRequests.id, id),
        eq(quotationRequests.shopId, shopId),
        eq(quotationRequests.status, current.status),
      ),
    )
    .returning();

  if (!updated) {
    throw Object.assign(new Error('Quotation changed concurrently'), {
      statusCode: 409,
      code: 'QUOTATION_CONFLICT',
    });
  }

  if (status === 'issued') {
    const itemRows = await db
      .select()
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, id))
      .orderBy(quotationItems.createdAt);
    await recordQuotationRevision(db, updated, itemRows);
  }

  return findQuotationById(db, shopId, id);
}

export async function updatePendingQuotationItems(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: AdminQuotationItemsResolve,
): Promise<AdminQuotationDetail | null> {
  return resolveQuotationItems(db, shopId, id, input, toQuotationDetail);
}
