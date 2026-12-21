import { z } from 'zod';
import { PaginationQuerySchema } from './common.js';
import {
  BrandAliasArraySchema,
  BrandResponseSchema,
  CategoryResponseSchema,
  CategoryStatusSchema,
  OptionalBarcodeSchema,
  OptionalCategoryImageUrlSchema,
  OptionalGtinSchema,
  OptionalMpnSchema,
  ProductRoleSchema,
  ProductStatusSchema,
  ProductUnitSchema,
  SlugSchema,
} from './catalogue.js';
import {
  ImageResponseSchema,
  RelationshipResponseSchema,
  VariantResponseSchema,
} from './catalogue-admin-relations.js';
import { PricingDiscountTypeSchema, PricingResultSchema } from './pricing.js';

export {
  PaginationQuerySchema,
  SuccessResponseSchema,
  type PaginationQuery,
  type SuccessResponse,
} from './common.js';
export * from './catalogue-admin-relations.js';

export const AdminBrandUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    slug: SlugSchema.optional(),
    aliases: BrandAliasArraySchema.optional(),
  })
  .strict();

export const BrandListResponseSchema = z
  .object({
    items: z.array(BrandResponseSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const AdminCategoryUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    slug: SlugSchema.optional(),
    parentId: z.string().uuid().nullable().optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: OptionalCategoryImageUrlSchema,
    displayOrder: z.number().int().min(0).max(10000).optional(),
    status: CategoryStatusSchema.optional(),
  })
  .strict();

export const CategoryListQuerySchema = PaginationQuerySchema.extend({
  parentId: z.string().uuid().nullable().optional(),
  status: z.enum(['active', 'archived', 'all']).optional(),
  scope: z.enum(['all', 'global', 'shop']).optional(),
  enabledOnly: z.coerce.boolean().optional(),
}).strict();

export const CategoryListResponseSchema = z
  .object({
    items: z.array(CategoryResponseSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const AdminProductUpdateSchema = z
  .object({
    brandId: z.string().uuid().nullable().optional(),
    categoryIds: z.array(z.string().uuid()).optional(),
    templateId: z.string().uuid().nullable().optional(),
    name: z.string().trim().min(1).max(255).optional(),
    slug: SlugSchema.optional(),
    productRole: ProductRoleSchema.optional(),
    model: z.string().trim().max(100).nullable().optional(),
    modelId: z.string().uuid().nullable().optional(),
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
    compatibleModelIds: z.array(z.string().uuid()).max(50).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    unit: ProductUnitSchema.optional(),
    unitId: z.string().uuid().nullable().optional(),
    specifications: z.record(z.string(), z.unknown()).optional(),
    specReviewRequired: z.boolean().optional(),
    status: ProductStatusSchema.optional(),
    mrpPaise: z.number().int().nonnegative().optional(),
    offerPricePaise: z.number().int().nonnegative().optional(),
    discountType: PricingDiscountTypeSchema.optional(),
    discountValue: z.number().int().nonnegative().optional(),
  })
  .strict();

export const ProductListQuerySchema = PaginationQuerySchema.extend({
  brandId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  status: ProductStatusSchema.optional(),
  productRole: ProductRoleSchema.optional(),
}).strict();

export const AdminProductListItemSchema = z
  .object({
    id: z.string().uuid(),
    brandId: z.string().uuid().nullable(),
    templateId: z.string().uuid().nullable().optional(),
    name: z.string(),
    slug: z.string(),
    productRole: ProductRoleSchema.optional(),
    model: z.string().nullable(),
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
    unit: z.string(),
    specReviewRequired: z.boolean().optional(),
    status: ProductStatusSchema,
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: PricingDiscountTypeSchema,
    discountValue: z.number().int().nonnegative(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const AdminProductListResponseSchema = z
  .object({
    items: z.array(AdminProductListItemSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const AdminProductDetailResponseSchema = z
  .object({
    id: z.string().uuid(),
    brandId: z.string().uuid().nullable(),
    templateId: z.string().uuid().nullable().optional(),
    name: z.string(),
    slug: z.string(),
    productRole: ProductRoleSchema.optional(),
    model: z.string().nullable(),
    modelId: z.string().uuid().nullable().optional(),
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
    compatibleModelIds: z.array(z.string().uuid()).optional(),
    description: z.string().nullable(),
    unit: z.string(),
    unitId: z.string().uuid().nullable().optional(),
    specifications: z.record(z.string(), z.unknown()),
    specReviewRequired: z.boolean().optional(),
    status: ProductStatusSchema,
    mrpPaise: z.number().int().nonnegative(),
    offerPricePaise: z.number().int().nonnegative(),
    discountType: PricingDiscountTypeSchema,
    discountValue: z.number().int().nonnegative(),
    brand: BrandResponseSchema.nullable(),
    categories: z.array(CategoryResponseSchema),
    variants: z.array(VariantResponseSchema),
    images: z.array(ImageResponseSchema),
    relationships: z.array(RelationshipResponseSchema),
    effectivePricing: PricingResultSchema,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export type AdminBrandUpdate = z.infer<typeof AdminBrandUpdateSchema>;
export type BrandListResponse = z.infer<typeof BrandListResponseSchema>;
export type AdminCategoryUpdate = z.infer<typeof AdminCategoryUpdateSchema>;
export type CategoryListQuery = z.infer<typeof CategoryListQuerySchema>;
export type CategoryListResponse = z.infer<typeof CategoryListResponseSchema>;
export type AdminProductUpdate = z.infer<typeof AdminProductUpdateSchema>;
export type ProductListQuery = z.infer<typeof ProductListQuerySchema>;
export type AdminProductListItem = z.infer<typeof AdminProductListItemSchema>;
export type AdminProductListResponse = z.infer<typeof AdminProductListResponseSchema>;
export type AdminProductDetailResponse = z.infer<typeof AdminProductDetailResponseSchema>;
