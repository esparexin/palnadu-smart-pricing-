import { z } from 'zod';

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

export const BrandAliasArraySchema = z.array(z.string().trim().min(1).max(100)).max(50);

export const AdminBrandCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: SlugSchema,
    aliases: BrandAliasArraySchema.optional(),
  })
  .strict();

export const BrandResponseSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    aliases: BrandAliasArraySchema.optional(),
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

export const ShopEnabledCategoriesUpdateSchema = z
  .object({
    categoryIds: z
      .array(z.string().uuid())
      .max(200)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Duplicate category IDs are not allowed',
      }),
  })
  .strict();

export const ShopEnabledCategoriesResponseSchema = z
  .object({
    categoryIds: z.array(z.string().uuid()),
    categories: z.array(CategoryResponseSchema),
  })
  .strict();

export type MasterDataScope = z.infer<typeof MasterDataScopeSchema>;
export type MasterDataVisibility = z.infer<typeof MasterDataVisibilitySchema>;
export type AdminBrandCreate = z.infer<typeof AdminBrandCreateSchema>;
export type BrandResponse = z.infer<typeof BrandResponseSchema>;
export type AdminCategoryCreate = z.infer<typeof AdminCategoryCreateSchema>;
export type CategoryResponse = z.infer<typeof CategoryResponseSchema>;
export type ShopEnabledCategoriesUpdate = z.infer<typeof ShopEnabledCategoriesUpdateSchema>;
export type ShopEnabledCategoriesResponse = z.infer<typeof ShopEnabledCategoriesResponseSchema>;
