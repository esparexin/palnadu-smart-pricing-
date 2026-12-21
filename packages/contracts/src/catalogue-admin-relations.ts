import { z } from 'zod';
import {
  OptionalBarcodeSchema,
  OptionalGtinSchema,
  OptionalMpnSchema,
  ProductImageInputSchema,
  ProductRelationshipTypeSchema,
  ProductVariantInputSchema,
} from './catalogue.js';
import { PricingDiscountTypeSchema } from './pricing.js';

export const VariantResponseSchema = z
  .object({
    id: z.string().uuid(),
    productId: z.string().uuid(),
    sku: z.string().nullable(),
    model: z.string().nullable(),
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
    options: z.record(z.string(), z.unknown()),
    mrpPaise: z.number().int().nonnegative().nullable(),
    offerPricePaise: z.number().int().nonnegative().nullable(),
    discountType: PricingDiscountTypeSchema.nullable(),
    discountValue: z.number().int().nonnegative().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const AdminVariantCreateSchema = ProductVariantInputSchema;

export const AdminVariantUpdateSchema = z
  .object({
    sku: z.string().trim().min(1).max(100).nullable().optional(),
    model: z.string().trim().max(100).nullable().optional(),
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
    options: z.record(z.string(), z.unknown()).optional(),
    mrpPaise: z.number().int().nonnegative().nullable().optional(),
    offerPricePaise: z.number().int().nonnegative().nullable().optional(),
    discountType: PricingDiscountTypeSchema.nullable().optional(),
    discountValue: z.number().int().nonnegative().nullable().optional(),
  })
  .strict();

export const ImageResponseSchema = z
  .object({
    id: z.string().uuid(),
    productId: z.string().uuid(),
    variantId: z.string().uuid().nullable(),
    url: z.string().url(),
    altText: z.string(),
    sortOrder: z.number().int().nonnegative(),
    isPrimary: z.boolean(),
    rightsStatus: z.enum(['manual_upload', 'verified_commercial']),
    createdAt: z.string().datetime(),
  })
  .strict();

export const AdminImageCreateSchema = ProductImageInputSchema.extend({
  variantId: z.string().uuid().nullable().optional(),
}).strict();

export const AdminImageUpdateSchema = z
  .object({
    url: z.string().url().optional(),
    altText: z.string().trim().max(255).optional(),
    sortOrder: z.number().int().nonnegative().optional(),
    isPrimary: z.boolean().optional(),
    variantId: z.string().uuid().nullable().optional(),
    rightsStatus: z.enum(['manual_upload', 'verified_commercial']).optional(),
  })
  .strict();

export const RelationshipResponseSchema = z
  .object({
    id: z.string().uuid(),
    sourceProductId: z.string().uuid(),
    targetProductId: z.string().uuid(),
    relationshipType: ProductRelationshipTypeSchema,
    confirmedByAdmin: z.boolean(),
    notes: z.string().nullable(),
    createdAt: z.string().datetime(),
  })
  .strict();

export const AdminRelationshipCreateSchema = z
  .object({
    targetProductId: z.string().uuid(),
    relationshipType: ProductRelationshipTypeSchema,
    confirmedByAdmin: z.boolean().default(true),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export const AdminRelationshipUpdateSchema = z
  .object({
    relationshipType: ProductRelationshipTypeSchema.optional(),
    confirmedByAdmin: z.boolean().optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

export type VariantResponse = z.infer<typeof VariantResponseSchema>;
export type AdminVariantCreate = z.infer<typeof AdminVariantCreateSchema>;
export type AdminVariantUpdate = z.infer<typeof AdminVariantUpdateSchema>;
export type ImageResponse = z.infer<typeof ImageResponseSchema>;
export type AdminImageCreate = z.infer<typeof AdminImageCreateSchema>;
export type AdminImageUpdate = z.infer<typeof AdminImageUpdateSchema>;
export type RelationshipResponse = z.infer<typeof RelationshipResponseSchema>;
export type AdminRelationshipCreate = z.infer<typeof AdminRelationshipCreateSchema>;
export type AdminRelationshipUpdate = z.infer<typeof AdminRelationshipUpdateSchema>;
