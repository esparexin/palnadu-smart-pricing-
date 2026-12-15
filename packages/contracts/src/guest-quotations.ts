import { z } from 'zod';
import { AdminQuotationDetailSchema, QuotationStatusSchema } from './quotations.js';

export const EmailDeliveryStatusSchema = z.enum(['not_applicable', 'pending', 'sent', 'failed']);
export type EmailDeliveryStatus = z.infer<typeof EmailDeliveryStatusSchema>;

export const GuestProfileDtoSchema = z
  .object({
    id: z.string().uuid(),
    customerName: z.string().nullable(),
    customerEmail: z.string().nullable(),
    customerPhone: z.string().nullable(),
    emailVerified: z.boolean(),
    emailVerifiedAt: z.string().datetime().nullable(),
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
    emailVerified: z.boolean(),
    emailDeliveryStatus: EmailDeliveryStatusSchema.default('not_applicable'),
    emailDeliveryError: z.string().nullable(),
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
    customerEmail: z.string().trim().email().toLowerCase(),
  })
  .strict();

export const GuestEmailVerificationRequestSchema = z
  .object({
    quotationId: z.string().uuid().optional(),
  })
  .strict();

export const GuestRecoveryRequestSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
  })
  .strict();

export const GuestTokenConsumeSchema = z
  .object({
    token: z.string().trim().min(16).max(256),
  })
  .strict();

export const GuestTokenConsumeResponseSchema = z
  .object({
    purpose: z.enum(['verify_email', 'recover_access', 'quotation_access']),
    email: z.string().email(),
    quotationId: z.string().uuid().nullable(),
    profile: GuestProfileDtoSchema,
  })
  .strict();

export const GuestEmailActionResponseSchema = z
  .object({
    accepted: z.literal(true),
    emailDeliveryStatus: EmailDeliveryStatusSchema,
    message: z.string(),
  })
  .strict();

export type GuestProfileDto = z.infer<typeof GuestProfileDtoSchema>;
export type GuestProfileUpdate = z.infer<typeof GuestProfileUpdateSchema>;
export type GuestQuotationLineItem = z.infer<typeof GuestQuotationLineItemSchema>;
export type GuestQuotationDetail = z.infer<typeof GuestQuotationDetailSchema>;
export type GuestQuotationListResponse = z.infer<typeof GuestQuotationListResponseSchema>;
export type GuestQuotationEmailUpdate = z.infer<typeof GuestQuotationEmailUpdateSchema>;
export type GuestEmailVerificationRequest = z.infer<typeof GuestEmailVerificationRequestSchema>;
export type GuestRecoveryRequest = z.infer<typeof GuestRecoveryRequestSchema>;
export type GuestTokenConsume = z.infer<typeof GuestTokenConsumeSchema>;
export type GuestTokenConsumeResponse = z.infer<typeof GuestTokenConsumeResponseSchema>;
export type GuestEmailActionResponse = z.infer<typeof GuestEmailActionResponseSchema>;
