import { z } from 'zod';
import { AdminQuotationDetailSchema, QuotationStatusSchema } from './quotations.js';

export const GuestProfileDtoSchema = z
  .object({
    id: z.string().uuid(),
    customerName: z.string().nullable(),
    customerEmail: z.string().nullable(),
    customerPhone: z.string().nullable(),
    expiresAt: z.string().datetime(),
  })
  .strict();

export const GuestProfileUpdateSchema = z
  .object({
    customerName: z.string().trim().min(1).max(100).nullable().optional(),
    customerEmail: z.string().trim().email().toLowerCase().nullable().optional(),
    customerPhone: z.string().trim().min(10).max(20).nullable().optional(),
  })
  .strict();

export const GuestQuotationLineItemSchema = z
  .object({
    id: z.string().uuid(),
    productId: z.string().uuid(),
    productName: z.string(),
    productSlug: z.string(),
    variantId: z.string().uuid().nullable(),
    variantModel: z.string().nullable(),
    sku: z.string().nullable(),
    unit: z.string(),
    quantity: z.number().int().positive(),
  })
  .strict();

export const GuestQuotationDetailSchema = z
  .object({
    id: z.string().uuid(),
    referenceNumber: z.string(),
    customerName: z.string(),
    customerEmail: z.string().nullable(),
    customerPhone: z.string().nullable(),
    customerNotes: z.string().nullable(),
    status: QuotationStatusSchema,
    requestedItems: z.array(GuestQuotationLineItemSchema),
    issuedDocument: AdminQuotationDetailSchema.nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const GuestQuotationListResponseSchema = z
  .object({
    profile: GuestProfileDtoSchema.nullable(),
    quotations: z.array(GuestQuotationDetailSchema),
  })
  .strict();

export const GuestQuotationEmailUpdateSchema = z
  .object({
    customerEmail: z.string().trim().email().toLowerCase().nullable(),
  })
  .strict();

export type GuestProfileDto = z.infer<typeof GuestProfileDtoSchema>;
export type GuestProfileUpdate = z.infer<typeof GuestProfileUpdateSchema>;
export type GuestQuotationLineItem = z.infer<typeof GuestQuotationLineItemSchema>;
export type GuestQuotationDetail = z.infer<typeof GuestQuotationDetailSchema>;
export type GuestQuotationListResponse = z.infer<typeof GuestQuotationListResponseSchema>;
export type GuestQuotationEmailUpdate = z.infer<typeof GuestQuotationEmailUpdateSchema>;
