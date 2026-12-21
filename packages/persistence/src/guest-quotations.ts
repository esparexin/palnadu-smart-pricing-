import { and, desc, eq, inArray } from 'drizzle-orm';
import type { GuestQuotationDetail, QuotationStatus } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { normalizeGuestEmail, type GuestSessionRecord } from './guest-sessions.js';
import { toQuotationDetail } from './quotation-queries.js';
import { quotationItems, quotationRequests } from './schema.js';

export function isQuotationIssued(status: string): boolean {
  return status === 'issued' || status === 'delivered';
}

export function toGuestQuotationDetail(
  quotation: typeof quotationRequests.$inferSelect,
  itemRows: (typeof quotationItems.$inferSelect)[],
): GuestQuotationDetail {
  const issued = isQuotationIssued(quotation.status);
  return {
    id: quotation.id,
    referenceNumber: quotation.referenceNumber,
    customerName: quotation.customerName,
    customerEmail: normalizeGuestEmail(quotation.customerEmail),
    customerPhone: quotation.customerPhone ?? null,
    customerAddress: quotation.customerAddress ?? null,
    customerNotes: quotation.customerNotes ?? null,
    status: quotation.status as QuotationStatus,
    revisionNumber: quotation.revisionNumber ?? 0,
    expectedResponseText: quotation.expectedResponseText ?? null,
    requestedItems: itemRows.map((item) => ({
      id: item.id,
      productId: item.productId,
      itemType: (item.itemType ?? 'catalogue') as 'catalogue' | 'unlisted',
      pricingStatus: (item.pricingStatus ?? 'quoted') as
        'quoted' | 'price_awaited' | 'not_available',
      productName: item.productName,
      productSlug: item.productSlug,
      variantId: item.variantId,
      variantModel: item.variantModel,
      requestedSpecs: item.requestedSpecs ?? null,
      sku: item.sku,
      unit: item.unit,
      quantity: item.quantity,
    })),
    issuedDocument: issued ? toQuotationDetail(quotation, itemRows) : null,
    createdAt: quotation.createdAt.toISOString(),
    updatedAt: quotation.updatedAt.toISOString(),
  };
}

export async function listGuestQuotations(
  db: DbExecutor,
  shopId: string,
  session: GuestSessionRecord,
): Promise<GuestQuotationDetail[]> {
  if (session.shopId !== shopId) return [];
  const rows = await db
    .select()
    .from(quotationRequests)
    .where(
      and(eq(quotationRequests.shopId, shopId), eq(quotationRequests.guestSessionId, session.id)),
    )
    .orderBy(desc(quotationRequests.createdAt));

  if (rows.length === 0) return [];

  const allItems = await db
    .select()
    .from(quotationItems)
    .where(
      inArray(
        quotationItems.quotationId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(quotationItems.createdAt);

  const byQuotation = new Map<string, (typeof quotationItems.$inferSelect)[]>();
  for (const item of allItems) {
    const list = byQuotation.get(item.quotationId);
    if (list) list.push(item);
    else byQuotation.set(item.quotationId, [item]);
  }

  return rows.map((row) => toGuestQuotationDetail(row, byQuotation.get(row.id) ?? []));
}

export async function findGuestQuotationById(
  db: DbExecutor,
  shopId: string,
  session: GuestSessionRecord,
  quotationId: string,
): Promise<GuestQuotationDetail | null> {
  if (session.shopId !== shopId) return null;
  const [row] = await db
    .select()
    .from(quotationRequests)
    .where(
      and(
        eq(quotationRequests.id, quotationId),
        eq(quotationRequests.shopId, shopId),
        eq(quotationRequests.guestSessionId, session.id),
      ),
    )
    .limit(1);

  if (!row) return null;

  const itemRows = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, row.id))
    .orderBy(quotationItems.createdAt);

  return toGuestQuotationDetail(row, itemRows);
}

export async function updateGuestQuotationEmail(
  db: DbExecutor,
  shopId: string,
  session: GuestSessionRecord,
  quotationId: string,
  email: string | null,
): Promise<GuestQuotationDetail | null> {
  if (session.shopId !== shopId) return null;
  const normalized = normalizeGuestEmail(email);

  const [existing] = await db
    .select()
    .from(quotationRequests)
    .where(
      and(
        eq(quotationRequests.id, quotationId),
        eq(quotationRequests.shopId, shopId),
        eq(quotationRequests.guestSessionId, session.id),
      ),
    )
    .limit(1);

  if (!existing) return null;

  const [updated] = await db
    .update(quotationRequests)
    .set({
      customerEmail: normalized,
      updatedAt: new Date(),
    })
    .where(and(eq(quotationRequests.id, existing.id), eq(quotationRequests.shopId, shopId)))
    .returning();

  const itemRows = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, existing.id))
    .orderBy(quotationItems.createdAt);

  return toGuestQuotationDetail(updated ?? existing, itemRows);
}
