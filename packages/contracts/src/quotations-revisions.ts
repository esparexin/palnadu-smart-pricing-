import { z } from 'zod';
import { CustomerAddressSchema } from './customer-address.js';
import { PricingDiscountTypeSchema } from './pricing.js';

export const QuotationLineItemTypeSchema = z.enum(['catalogue', 'unlisted']);
export const QuotationItemPricingStatusSchema = z.enum([
  'quoted',
  'price_awaited',
  'not_available',
]);

export const QuotationRevisionItemSnapshotSchema = z
  .object({
    id: z.string().uuid(),
    productId: z.string().uuid().nullable(),
    itemType: QuotationLineItemTypeSchema,
    pricingStatus: QuotationItemPricingStatusSchema,
    productName: z.string(),
    productSlug: z.string(),
    variantId: z.string().uuid().nullable(),
    variantModel: z.string().nullable(),
    requestedSpecs: z.string().nullable().optional(),
    sku: z.string().nullable(),
    unit: z.string(),
    quantity: z.number().int().positive(),
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: PricingDiscountTypeSchema,
    discountValue: z.number().int().nonnegative(),
    discountAmountPaise: z.number().int().nonnegative(),
    finalUnitPricePaise: z.number().int().nonnegative(),
    lineTotalPaise: z.number().int().nonnegative(),
  })
  .strict();

export const QuotationRevisionDtoSchema = z
  .object({
    id: z.string().uuid(),
    revisionNumber: z.number().int().positive(),
    subtotalPaise: z.number().int().nonnegative(),
    discountTotalPaise: z.number().int().nonnegative(),
    grandTotalPaise: z.number().int().nonnegative(),
    itemsSnapshot: z.array(QuotationRevisionItemSnapshotSchema),
    customerAddressSnapshot: CustomerAddressSchema.nullable().optional(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const AdminQuotationItemResolveInputSchema = z
  .object({
    itemId: z.string().uuid(),
    action: z.enum(['quote', 'not_available']),
    mrpPaise: z.number().int().nonnegative().optional(),
    offerPricePaise: z.number().int().nonnegative().optional(),
    discountType: PricingDiscountTypeSchema.optional(),
    discountValue: z.number().int().nonnegative().optional(),
  })
  .strict();

export const AdminQuotationItemsResolveSchema = z
  .object({
    items: z.array(AdminQuotationItemResolveInputSchema).min(1).max(100),
    expectedResponseText: z.string().trim().max(120).nullable().optional(),
  })
  .strict();

export type QuotationLineItemType = z.infer<typeof QuotationLineItemTypeSchema>;
export type QuotationItemPricingStatus = z.infer<typeof QuotationItemPricingStatusSchema>;
export type QuotationRevisionDto = z.infer<typeof QuotationRevisionDtoSchema>;
export type AdminQuotationItemResolveInput = z.infer<typeof AdminQuotationItemResolveInputSchema>;
export type AdminQuotationItemsResolve = z.infer<typeof AdminQuotationItemsResolveSchema>;
