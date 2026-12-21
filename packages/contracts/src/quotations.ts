import { z } from 'zod';
import { CustomerAddressSchema } from './customer-address.js';
import { PricingDiscountTypeSchema } from './pricing.js';
import { CompanyProfileSchema } from './company-settings.js';
import {
  QuotationItemPricingStatusSchema,
  QuotationLineItemTypeSchema,
  QuotationRevisionDtoSchema,
} from './quotations-revisions.js';

export * from './quotations-revisions.js';

export const QuotationStatusSchema = z.enum([
  'submitted',
  'draft',
  'issued',
  'delivered',
  'rejected',
]);

export const QuotationDeliveryStatusSchema = z.enum([
  'not_applicable',
  'pending',
  'sent',
  'delivered',
  'failed',
]);
export type QuotationDeliveryStatus = z.infer<typeof QuotationDeliveryStatusSchema>;

export const CatalogueEnquiryItemSchema = z
  .object({
    itemType: z.literal('catalogue').optional(),
    productId: z.string().uuid(),
    variantId: z.string().uuid().nullable().optional(),
    quantity: z.number().int().positive().default(1),
  })
  .strict();

export const UnlistedEnquiryItemSchema = z
  .object({
    itemType: z.literal('unlisted'),
    productName: z.string().trim().min(1).max(200),
    variantModel: z.string().trim().max(100).nullable().optional(),
    unit: z.string().trim().min(1).max(50).default('piece'),
    requestedSpecs: z.string().trim().max(500).nullable().optional(),
    quantity: z.number().int().positive().default(1),
  })
  .strict();

export const CustomerEnquiryItemSchema = z.union([
  CatalogueEnquiryItemSchema,
  UnlistedEnquiryItemSchema,
]);

export const CustomerEnquiryCreateSchema = z
  .object({
    customerName: z.string().trim().min(1).max(100),
    customerEmail: z.string().trim().email().nullable().optional(),
    customerPhone: z.string().trim().min(10).max(20).nullable().optional(),
    customerAddress: CustomerAddressSchema.nullable().optional(),
    customerNotes: z.string().trim().max(1000).nullable().optional(),
    items: z.array(CustomerEnquiryItemSchema).min(1).max(100),
    idempotencyKey: z.string().trim().max(128).nullable().optional(),
  })
  .strict();

export const CustomerEnquiryResponseSchema = z
  .object({
    id: z.string().uuid().optional(),
    referenceNumber: z.string(),
    status: z.enum(['submitted', 'issued']),
    deliveryStatus: QuotationDeliveryStatusSchema.default('not_applicable'),
    expectedResponseText: z.string().nullable().optional(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const QuotationLineItemDtoSchema = z
  .object({
    id: z.string().uuid(),
    productId: z.string().uuid().nullable(),
    itemType: QuotationLineItemTypeSchema.default('catalogue'),
    pricingStatus: QuotationItemPricingStatusSchema.default('quoted'),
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

export const AdminQuotationDetailSchema = z
  .object({
    id: z.string().uuid(),
    referenceNumber: z.string(),
    customerName: z.string(),
    customerEmail: z.string().nullable(),
    customerPhone: z.string().nullable(),
    customerAddress: CustomerAddressSchema.nullable().optional(),
    customerNotes: z.string().nullable(),
    status: QuotationStatusSchema,
    revisionNumber: z.number().int().nonnegative().default(0),
    expectedResponseText: z.string().nullable().optional(),
    deliveryStatus: QuotationDeliveryStatusSchema.default('not_applicable'),
    deliveryProviderId: z.string().nullable().optional(),
    deliveryError: z.string().nullable().optional(),
    deliveryAttempts: z.number().int().default(0),
    lastDeliveryAttemptAt: z.string().datetime().nullable().optional(),
    subtotalPaise: z.number().int().nonnegative(),
    discountTotalPaise: z.number().int().nonnegative(),
    grandTotalPaise: z.number().int().nonnegative(),
    items: z.array(QuotationLineItemDtoSchema),
    revisions: z.array(QuotationRevisionDtoSchema).optional(),
    companySnapshot: CompanyProfileSchema.nullable().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const AdminQuotationListQuerySchema = z
  .object({
    status: QuotationStatusSchema.optional(),
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export const AdminQuotationListResponseSchema = z
  .object({
    items: z.array(AdminQuotationDetailSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const AdminQuotationStatusUpdateSchema = z
  .object({
    status: QuotationStatusSchema,
  })
  .strict();

export const FrequentlyRequestedProductSchema = z
  .object({
    productId: z.string().uuid(),
    productName: z.string(),
    distinctRequestCount: z.number().int().nonnegative(),
    totalRequestedQuantity: z.number().int().nonnegative(),
  })
  .strict();

export const QuotationMetricsResponseSchema = z
  .object({
    totalRequestsReceived: z.number().int().nonnegative(),
    totalQuotationsGenerated: z.number().int().nonnegative(),
    totalQuotationValuePaise: z.number().int().nonnegative(),
    frequentlyRequestedProducts: z.array(FrequentlyRequestedProductSchema),
  })
  .strict();

export type QuotationStatus = z.infer<typeof QuotationStatusSchema>;
export type CustomerEnquiryItem = z.infer<typeof CustomerEnquiryItemSchema>;
export type CustomerEnquiryCreate = z.infer<typeof CustomerEnquiryCreateSchema>;
export type CustomerEnquiryResponse = z.infer<typeof CustomerEnquiryResponseSchema>;
export type QuotationLineItemDto = z.infer<typeof QuotationLineItemDtoSchema>;
export type AdminQuotationDetail = z.infer<typeof AdminQuotationDetailSchema>;
export type AdminQuotationListQuery = z.infer<typeof AdminQuotationListQuerySchema>;
export type AdminQuotationListResponse = z.infer<typeof AdminQuotationListResponseSchema>;
export type AdminQuotationStatusUpdate = z.infer<typeof AdminQuotationStatusUpdateSchema>;
export type FrequentlyRequestedProduct = z.infer<typeof FrequentlyRequestedProductSchema>;
export type QuotationMetricsResponse = z.infer<typeof QuotationMetricsResponseSchema>;

const quotationTransitions: Record<QuotationStatus, readonly QuotationStatus[]> = {
  submitted: ['draft', 'issued', 'rejected'],
  draft: ['issued', 'rejected'],
  issued: ['delivered'],
  delivered: [],
  rejected: [],
};

export function canTransitionQuotation(from: QuotationStatus, to: QuotationStatus): boolean {
  return from === to || quotationTransitions[from].includes(to);
}
