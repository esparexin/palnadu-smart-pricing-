import { and, asc, eq } from 'drizzle-orm';
import {
  calculatePricing,
  type AdminQuotationDetail,
  type AdminQuotationItemsResolve,
  type PricingDiscountType,
  type QuotationItemPricingStatus,
  type QuotationLineItemDto,
  type QuotationLineItemType,
  type QuotationRevisionDto,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { getCompanyProfile } from './company-settings.js';
import { sumQuotedTotals } from './quotation-calculation.js';
import { quotationItems, quotationRequests, quotationRevisions } from './schema.js';

export function serializeQuotationItem(
  item: typeof quotationItems.$inferSelect,
): QuotationLineItemDto {
  return {
    id: item.id,
    productId: item.productId,
    itemType: (item.itemType ?? 'catalogue') as QuotationLineItemType,
    pricingStatus: (item.pricingStatus ?? 'quoted') as QuotationItemPricingStatus,
    productName: item.productName,
    productSlug: item.productSlug,
    variantId: item.variantId,
    variantModel: item.variantModel,
    requestedSpecs: item.requestedSpecs ?? null,
    sku: item.sku,
    unit: item.unit,
    quantity: item.quantity,
    mrpPaise: item.mrpPaise,
    offerPricePaise: item.offerPricePaise,
    discountType: item.discountType as PricingDiscountType,
    discountValue: item.discountValue,
    discountAmountPaise: item.discountAmountPaise,
    finalUnitPricePaise: item.finalUnitPricePaise,
    lineTotalPaise: item.lineTotalPaise,
  };
}

export function serializeQuotationRevision(
  rev: typeof quotationRevisions.$inferSelect,
): QuotationRevisionDto {
  return {
    id: rev.id,
    revisionNumber: rev.revisionNumber,
    subtotalPaise: rev.subtotalPaise,
    discountTotalPaise: rev.discountTotalPaise,
    grandTotalPaise: rev.grandTotalPaise,
    itemsSnapshot: rev.itemsSnapshot as QuotationLineItemDto[],
    customerAddressSnapshot: rev.customerAddressSnapshot ?? null,
    createdAt: rev.createdAt.toISOString(),
  };
}

export async function recordQuotationRevision(
  tx: DbExecutor,
  quotation: typeof quotationRequests.$inferSelect,
  itemRows: (typeof quotationItems.$inferSelect)[],
) {
  if (quotation.revisionNumber <= 0) return;
  await tx
    .insert(quotationRevisions)
    .values({
      quotationId: quotation.id,
      shopId: quotation.shopId,
      revisionNumber: quotation.revisionNumber,
      subtotalPaise: quotation.subtotalPaise,
      discountTotalPaise: quotation.discountTotalPaise,
      grandTotalPaise: quotation.grandTotalPaise,
      itemsSnapshot: itemRows.map(serializeQuotationItem),
      companySnapshot: quotation.companySnapshot ?? null,
      customerAddressSnapshot: quotation.customerAddress ?? null,
    })
    .onConflictDoNothing();
}

export async function listQuotationRevisions(
  db: DbExecutor,
  shopId: string,
  quotationId: string,
): Promise<QuotationRevisionDto[]> {
  const rows = await db
    .select()
    .from(quotationRevisions)
    .where(
      and(eq(quotationRevisions.quotationId, quotationId), eq(quotationRevisions.shopId, shopId)),
    )
    .orderBy(asc(quotationRevisions.revisionNumber));
  return rows.map(serializeQuotationRevision);
}

function conflict(code: string, message: string, statusCode: 400 | 404 | 409) {
  return Object.assign(new Error(message), { code, statusCode });
}

export async function resolveQuotationItems(
  db: DbExecutor,
  shopId: string,
  quotationId: string,
  input: AdminQuotationItemsResolve,
  toDetail: (
    q: typeof quotationRequests.$inferSelect,
    items: (typeof quotationItems.$inferSelect)[],
    revs: QuotationRevisionDto[],
  ) => AdminQuotationDetail,
): Promise<AdminQuotationDetail | null> {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(quotationRequests)
      .where(and(eq(quotationRequests.id, quotationId), eq(quotationRequests.shopId, shopId)))
      .limit(1);
    if (!current) return null;
    if (current.status === 'rejected') {
      throw conflict('INVALID_QUOTATION_TRANSITION', 'Rejected quotation cannot be priced', 409);
    }

    const existingItems = await tx
      .select()
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, quotationId))
      .orderBy(quotationItems.createdAt);
    const itemMap = new Map(existingItems.map((i) => [i.id, i]));

    for (const patch of input.items) {
      const target = itemMap.get(patch.itemId);
      if (!target) {
        throw conflict('QUOTATION_ITEM_NOT_FOUND', `Item ${patch.itemId} not found`, 404);
      }
      if (target.pricingStatus !== 'price_awaited') {
        throw conflict(
          'QUOTED_PRICE_IMMUTABLE',
          'Previously quoted or excluded items cannot be overwritten',
          409,
        );
      }

      if (patch.action === 'not_available') {
        await tx
          .update(quotationItems)
          .set({
            pricingStatus: 'not_available',
            mrpPaise: 0,
            offerPricePaise: 0,
            discountType: 'none',
            discountValue: 0,
            discountAmountPaise: 0,
            finalUnitPricePaise: 0,
            lineTotalPaise: 0,
          })
          .where(eq(quotationItems.id, target.id));
        continue;
      }

      const offer = patch.offerPricePaise ?? 0;
      const mrp = patch.mrpPaise ?? offer;
      const calc = calculatePricing({
        mrpPaise: mrp,
        offerPricePaise: offer,
        discountType: patch.discountType ?? 'none',
        discountValue: patch.discountValue ?? 0,
        quantity: target.quantity,
      });
      if (calc.finalUnitPricePaise <= 0) {
        throw conflict('INVALID_PRICING', 'Confirmed price must be greater than zero', 400);
      }
      await tx
        .update(quotationItems)
        .set({
          pricingStatus: 'quoted',
          mrpPaise: calc.mrpPaise,
          offerPricePaise: calc.offerPricePaise,
          discountType: calc.discountType,
          discountValue: calc.discountValue,
          discountAmountPaise: calc.discountAmountPaise,
          finalUnitPricePaise: calc.finalUnitPricePaise,
          lineTotalPaise: calc.lineTotalPaise,
        })
        .where(eq(quotationItems.id, target.id));
    }

    const updatedItems = await tx
      .select()
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, quotationId))
      .orderBy(quotationItems.createdAt);
    const totals = sumQuotedTotals(updatedItems);
    const snapshot = current.companySnapshot ?? (await getCompanyProfile(tx, shopId));
    const nextRevision = current.revisionNumber + 1;
    const nextStatus = current.status === 'delivered' ? 'delivered' : 'issued';

    const [updatedQuotation] = await tx
      .update(quotationRequests)
      .set({
        ...totals,
        status: nextStatus,
        revisionNumber: nextRevision,
        expectedResponseText:
          input.expectedResponseText !== undefined
            ? input.expectedResponseText
            : current.expectedResponseText,
        companySnapshot: snapshot,
        updatedAt: new Date(),
      })
      .where(eq(quotationRequests.id, quotationId))
      .returning();

    await recordQuotationRevision(tx, updatedQuotation!, updatedItems);
    const revs = await listQuotationRevisions(tx, shopId, quotationId);
    return toDetail(updatedQuotation!, updatedItems, revs);
  });
}
