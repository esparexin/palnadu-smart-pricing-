import { z } from 'zod';
import { PricingDiscountTypeSchema } from './pricing.js';

export const ProductStatusSchema = z.enum(['draft', 'published', 'archived']);
export const MasterDataScopeSchema = z.enum(['global', 'shop']);
export const MasterDataVisibilitySchema = z.enum(['private', 'shared_pending', 'approved_global']);

export const SlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must contain only lowercase alphanumeric characters and single hyphens',
  });

/** Generates a URL-safe lowercase hyphenated slug matching SlugSchema. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Validates a slug against SlugSchema and returns the first error message or null. */
export function validateSlug(value: string): string | null {
  const result = SlugSchema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Invalid slug');
}

export const ProductUnitSchema = z.string().trim().min(1).max(50).default('piece');

export const AdminBrandCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: SlugSchema,
  })
  .strict();

export const BrandResponseSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    scope: MasterDataScopeSchema.optional(),
    visibility: MasterDataVisibilitySchema.optional(),
    canonicalId: z.string().uuid().nullable().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const AdminCategoryCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: SlugSchema,
    parentId: z.string().uuid().nullable().optional(),
  })
  .strict();

export const CategoryResponseSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    parentId: z.string().uuid().nullable(),
    scope: MasterDataScopeSchema.optional(),
    visibility: MasterDataVisibilitySchema.optional(),
    canonicalId: z.string().uuid().nullable().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const ProductVariantInputSchema = z
  .object({
    sku: z.string().trim().min(1).max(100).nullable().optional(),
    model: z.string().trim().max(100).nullable().optional(),
    options: z.record(z.string(), z.unknown()).default({}),
    mrpPaise: z.number().int().nonnegative().nullable().optional(),
    offerPricePaise: z.number().int().nonnegative().nullable().optional(),
    discountType: PricingDiscountTypeSchema.nullable().optional(),
    discountValue: z.number().int().nonnegative().nullable().optional(),
  })
  .strict();

export const PRODUCT_IMAGE_LIMITS = {
  MIN_FOR_PUBLISHED: 1,
  MAX_PER_PRODUCT: 8,
} as const;

export const ProductImageInputSchema = z
  .object({
    url: z.string().url(),
    altText: z.string().trim().max(255).default(''),
    sortOrder: z.number().int().nonnegative().default(0),
    isPrimary: z.boolean().default(false),
    rightsStatus: z.enum(['manual_upload', 'verified_commercial']).default('manual_upload'),
  })
  .strict();

export const ProductRelationshipTypeSchema = z.enum(['related', 'complementary', 'compatible']);

export const AdminProductCreateSchema = z
  .object({
    brandId: z.string().uuid().nullable().optional(),
    categoryIds: z.array(z.string().uuid()).default([]),
    templateId: z.string().uuid().nullable().optional(),
    name: z.string().trim().min(1).max(255),
    slug: SlugSchema,
    model: z.string().trim().max(100).nullable().optional(),
    modelId: z.string().uuid().nullable().optional(),
    compatibleModelIds: z.array(z.string().uuid()).max(50).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    unit: ProductUnitSchema,
    unitId: z.string().uuid().nullable().optional(),
    specifications: z.record(z.string(), z.unknown()).default({}),
    status: ProductStatusSchema.default('draft'),
    mrpPaise: z.number().int().nonnegative().default(0),
    offerPricePaise: z.number().int().nonnegative().default(0),
    discountType: PricingDiscountTypeSchema.default('none'),
    discountValue: z.number().int().nonnegative().default(0),
    variants: z.array(ProductVariantInputSchema).default([]),
    images: z
      .array(ProductImageInputSchema)
      .max(
        PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT,
        `Product cannot have more than ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
      )
      .default([]),
  })
  .strict()
  .refine((data) => data.mrpPaise === 0 || data.offerPricePaise <= data.mrpPaise, {
    message: 'Base offer price cannot exceed base MRP',
    path: ['offerPricePaise'],
  })
  .refine(
    (data) => {
      if (data.status === 'published') {
        return (
          data.images.length >= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED &&
          data.images.length <= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT
        );
      }
      return data.images.length <= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT;
    },
    {
      message: `Published products must have between ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} and ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
      path: ['images'],
    },
  );

const PublicRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
});

export const PublicProductDtoSchema = z
  .object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    model: z.string().nullable(),
    description: z.string().nullable(),
    unit: z.string(),
    specifications: z.record(z.string(), z.unknown()),
    brand: PublicRefSchema.nullable(),
    categories: z.array(PublicRefSchema),
    variants: z.array(
      z.object({
        id: z.string().uuid(),
        sku: z.string().nullable(),
        model: z.string().nullable(),
        options: z.record(z.string(), z.unknown()),
      }),
    ),
    images: z.array(
      z.object({
        url: z.string(),
        altText: z.string(),
        isPrimary: z.boolean(),
      }),
    ),
  })
  .strict();

export type ProductStatus = z.infer<typeof ProductStatusSchema>;
export type MasterDataScope = z.infer<typeof MasterDataScopeSchema>;
export type MasterDataVisibility = z.infer<typeof MasterDataVisibilitySchema>;
export type AdminBrandCreate = z.infer<typeof AdminBrandCreateSchema>;
export type BrandResponse = z.infer<typeof BrandResponseSchema>;
export type AdminCategoryCreate = z.infer<typeof AdminCategoryCreateSchema>;
export type CategoryResponse = z.infer<typeof CategoryResponseSchema>;
export type ProductVariantInput = z.infer<typeof ProductVariantInputSchema>;
export type ProductImageInput = z.infer<typeof ProductImageInputSchema>;
export type ProductRelationshipType = z.infer<typeof ProductRelationshipTypeSchema>;
export type AdminProductCreate = z.infer<typeof AdminProductCreateSchema>;
export type PublicProductDto = z.infer<typeof PublicProductDtoSchema>;

export const PublicProductListResponseSchema = z
  .object({
    items: z.array(PublicProductDtoSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const PublicProductSortSchema = z.enum(['newest', 'name_asc', 'name_desc']);
export type PublicProductSort = z.infer<typeof PublicProductSortSchema>;

export const PublicProductQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    q: z.string().trim().max(100).optional(),
    brandId: z.string().uuid().optional(),
    categoryId: z.string().uuid().optional(),
    brandSlug: SlugSchema.optional(),
    categorySlug: SlugSchema.optional(),
    specs: z.string().trim().max(500).optional(),
    sort: PublicProductSortSchema.optional(),
    shopSlug: SlugSchema.optional(),
  })
  .strict();

export const PublicRecommendationItemSchema = z
  .object({
    relationshipType: ProductRelationshipTypeSchema,
    product: PublicProductDtoSchema,
    notes: z.string().nullable().optional(),
  })
  .strict();

export const PublicRecommendationListResponseSchema = z.array(PublicRecommendationItemSchema);

export type PublicProductListResponse = z.infer<typeof PublicProductListResponseSchema>;
export type PublicProductQuery = z.infer<typeof PublicProductQuerySchema>;
export type PublicRecommendationItem = z.infer<typeof PublicRecommendationItemSchema>;
export type PublicRecommendationListResponse = z.infer<
  typeof PublicRecommendationListResponseSchema
>;
