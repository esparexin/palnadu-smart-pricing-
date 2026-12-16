import { expect, it, vi } from 'vitest';
import { DEFAULT_SHOP_ID } from './shops.schema.js';
import { listQuotations, updateQuotationStatus } from './quotations.js';
import type { DbExecutor } from './client.js';

it('rejects reversal of an issued quotation before writing', async () => {
  const update = vi.fn();
  const db = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => [{ status: 'issued' }],
        }),
      }),
    }),
    update,
  } as unknown as DbExecutor;
  await expect(updateQuotationStatus(db, DEFAULT_SHOP_ID, 'id', 'draft')).rejects.toMatchObject({
    code: 'INVALID_QUOTATION_TRANSITION',
    statusCode: 409,
  });
  expect(update).not.toHaveBeenCalled();
});

it('reports a conflict when another writer changes the status', async () => {
  const db = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => [{ status: 'submitted', companySnapshot: null }],
        }),
      }),
    }),
    update: () => ({ set: () => ({ where: () => ({ returning: () => [] }) }) }),
  } as unknown as DbExecutor;
  await expect(updateQuotationStatus(db, DEFAULT_SHOP_ID, 'id', 'draft')).rejects.toMatchObject({
    code: 'QUOTATION_CONFLICT',
    statusCode: 409,
  });
});

it('batch-loads quotation items in listQuotations without N+1 queries', async () => {
  const now = new Date();
  const q1 = {
    id: 'q-1',
    referenceNumber: 'ENQ-1',
    customerName: 'Buyer 1',
    customerEmail: null,
    customerPhone: null,
    customerNotes: null,
    status: 'submitted',
    deliveryStatus: 'not_applicable',
    deliveryProviderId: null,
    deliveryError: null,
    deliveryAttempts: 0,
    lastDeliveryAttemptAt: null,
    subtotalPaise: 1000,
    discountTotalPaise: 0,
    grandTotalPaise: 1000,
    companySnapshot: null,
    createdAt: now,
    updatedAt: now,
  };
  const q2 = { ...q1, id: 'q-2', referenceNumber: 'ENQ-2', customerName: 'Buyer 2' };
  const itemRow = {
    id: 'item-1',
    quotationId: 'q-2',
    productId: 'p-1',
    productName: 'Camera',
    productSlug: 'camera',
    variantId: null,
    variantModel: null,
    sku: null,
    unit: 'piece',
    quantity: 1,
    mrpPaise: 1000,
    offerPricePaise: 1000,
    discountType: 'none',
    discountValue: 0,
    discountAmountPaise: 0,
    finalUnitPricePaise: 1000,
    lineTotalPaise: 1000,
  };

  let selectCalls = 0;
  const db = {
    select: vi.fn((cols?: unknown) => {
      selectCalls++;
      return {
        from: () => ({
          where: () => {
            if (cols) return Promise.resolve([{ count: 2 }]);
            if (selectCalls <= 2) {
              return { limit: () => ({ offset: () => ({ orderBy: () => [q1, q2] }) }) };
            }
            return { orderBy: () => [itemRow] };
          },
        }),
      };
    }),
  } as unknown as DbExecutor;

  const result = await listQuotations(db, DEFAULT_SHOP_ID, { limit: 20, offset: 0 });
  expect(result.total).toBe(2);
  expect(result.items[0]?.items).toEqual([]);
  expect(result.items[1]?.items).toHaveLength(1);
  // 2 parallel initial queries (requests + count) + 1 batched items query = 3 total selects
  expect(selectCalls).toBe(3);
});
